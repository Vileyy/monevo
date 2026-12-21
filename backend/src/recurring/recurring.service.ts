import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { toMoneyNumber, type MoneyValue } from '../common/money';
import {
  API_ERROR_CODES,
  badRequestWithCode,
  notFoundWithCode,
} from '../common/api-error';
import { CreateRecurringRuleDto } from './dto/create-recurring-rule.dto';
import { UpdateRecurringRuleDto } from './dto/update-recurring-rule.dto';
import {
  nextOccurrenceAfter,
  normalizeRecurringFrequency,
  normalizeUtcDay,
  recurringClientId,
} from './schedule';

/** Cap per rule per sweep so a long outage cannot create unbounded rows. */
export const MAX_CATCH_UP_PER_RUN = 60;
/** Cap rules processed per sweep; the next sweep continues where this stopped. */
export const MAX_RULES_PER_RUN = 200;

const RULE_INCLUDE = {
  wallet: { select: { id: true, name: true, type: true } },
  category: { select: { id: true, name: true, icon: true } },
} as const;

interface DueRule {
  id: string;
  userId: string;
  walletId: string;
  categoryId: string;
  type: string;
  amount: MoneyValue;
  note: string | null;
  frequency: string;
  interval: number;
  startDate: Date;
  nextOccurrence: Date;
}

@Injectable()
export class RecurringService {
  private readonly logger = new Logger(RecurringService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateRecurringRuleDto) {
    const startDate = normalizeUtcDay(dto.startDate);
    if (!startDate) {
      throw new BadRequestException('startDate must be a valid date');
    }
    const nextOccurrence = dto.nextOccurrence
      ? normalizeUtcDay(dto.nextOccurrence)
      : startDate;
    if (!nextOccurrence) {
      throw new BadRequestException('nextOccurrence must be a valid date');
    }
    if (nextOccurrence < startDate) {
      throw new BadRequestException(
        'nextOccurrence cannot be before startDate',
      );
    }
    const frequency = normalizeRecurringFrequency(dto.frequency ?? 'MONTHLY');
    if (!frequency) {
      throw new BadRequestException('frequency is invalid');
    }

    await this.assertOwnedWallet(userId, dto.walletId);
    await this.assertOwnedCategoryForType(userId, dto.categoryId, dto.type);

    return this.prisma.recurringRule.create({
      data: {
        userId,
        walletId: dto.walletId,
        categoryId: dto.categoryId,
        type: dto.type,
        amount: dto.amount,
        note: dto.note?.trim() || null,
        frequency,
        interval: dto.interval ?? 1,
        startDate,
        nextOccurrence,
        isActive: dto.isActive ?? true,
        reminderLeadDays: dto.reminderLeadDays ?? 1,
      },
      include: RULE_INCLUDE,
    });
  }

  async findAll(userId: string) {
    return this.prisma.recurringRule.findMany({
      where: { userId },
      include: RULE_INCLUDE,
      orderBy: [{ isActive: 'desc' }, { nextOccurrence: 'asc' }],
    });
  }

  async findOne(userId: string, id: string) {
    const rule = await this.prisma.recurringRule.findUnique({
      where: { id },
      include: RULE_INCLUDE,
    });
    if (!rule || rule.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.RECURRING_RULE_NOT_FOUND,
        `Recurring rule with ID "${id}" not found`,
      );
    }
    return rule;
  }

  async update(userId: string, id: string, dto: UpdateRecurringRuleDto) {
    const current = await this.findOne(userId, id);

    const finalType = dto.type ?? current.type;
    const finalWalletId = dto.walletId ?? current.walletId;
    const finalCategoryId = dto.categoryId ?? current.categoryId;

    if (dto.walletId !== undefined) {
      await this.assertOwnedWallet(userId, finalWalletId);
    }
    if (dto.categoryId !== undefined || dto.type !== undefined) {
      await this.assertOwnedCategoryForType(userId, finalCategoryId, finalType);
    }
    if (dto.frequency !== undefined) {
      if (!normalizeRecurringFrequency(dto.frequency)) {
        throw new BadRequestException('frequency is invalid');
      }
    }

    let startDate = current.startDate;
    let nextOccurrence = current.nextOccurrence;
    if (dto.startDate !== undefined) {
      const parsed = normalizeUtcDay(dto.startDate);
      if (!parsed) {
        throw new BadRequestException('startDate must be a valid date');
      }
      startDate = parsed;
      // A new start date restarts the schedule unless an explicit next date is sent.
      nextOccurrence = parsed;
    }
    if (dto.nextOccurrence !== undefined) {
      const parsed = normalizeUtcDay(dto.nextOccurrence);
      if (!parsed) {
        throw new BadRequestException('nextOccurrence must be a valid date');
      }
      nextOccurrence = parsed;
    }
    if (nextOccurrence < startDate) {
      throw new BadRequestException(
        'nextOccurrence cannot be before startDate',
      );
    }

    return this.prisma.recurringRule.update({
      where: { id },
      data: {
        ...(dto.walletId !== undefined && { walletId: finalWalletId }),
        ...(dto.categoryId !== undefined && { categoryId: finalCategoryId }),
        ...(dto.type !== undefined && { type: finalType }),
        ...(dto.amount !== undefined && { amount: dto.amount }),
        ...(dto.note !== undefined && { note: dto.note.trim() || null }),
        ...(dto.frequency !== undefined && { frequency: dto.frequency }),
        ...(dto.interval !== undefined && { interval: dto.interval }),
        startDate,
        nextOccurrence,
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        ...(dto.reminderLeadDays !== undefined && {
          reminderLeadDays: dto.reminderLeadDays,
        }),
      },
      include: RULE_INCLUDE,
    });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    return this.prisma.recurringRule.delete({ where: { id } });
  }

  /**
   * Generates every due occurrence up to `now` (bounded catch-up). Each
   * occurrence advances nextOccurrence with an optimistic compare-and-set and
   * writes its Transaction, wallet change and RecurringOccurrence in one
   * database transaction, so retries or concurrent sweeps cannot duplicate.
   */
  async processDue(now: Date = new Date()): Promise<number> {
    const rules = await this.prisma.recurringRule.findMany({
      where: { isActive: true, nextOccurrence: { lte: now } },
      orderBy: { nextOccurrence: 'asc' },
      take: MAX_RULES_PER_RUN,
    });

    let generated = 0;
    for (const rule of rules as DueRule[]) {
      try {
        generated += await this.generateForRule(rule, now);
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(`Recurring rule ${rule.id} failed: ${message}`);
      }
    }
    return generated;
  }

  private async generateForRule(rule: DueRule, now: Date): Promise<number> {
    let current = new Date(rule.nextOccurrence);
    let generated = 0;

    for (let count = 0; count < MAX_CATCH_UP_PER_RUN; count += 1) {
      if (current > now) break;
      const next = nextOccurrenceAfter(
        rule.startDate,
        rule.frequency,
        rule.interval,
        current,
      );
      if (!next || next <= current) break;

      const occurrenceDate = new Date(current);
      const outcome = await this.prisma.$transaction(async (tx) => {
        const moved = await tx.recurringRule.updateMany({
          where: {
            id: rule.id,
            isActive: true,
            nextOccurrence: occurrenceDate,
          },
          data: { nextOccurrence: next },
        });
        if (moved.count === 0) return 'stale' as const;

        const clientId = recurringClientId(rule.id, occurrenceDate);
        let transaction = await tx.transaction.findUnique({
          where: { userId_clientId: { userId: rule.userId, clientId } },
        });
        if (!transaction) {
          transaction = await tx.transaction.create({
            data: {
              userId: rule.userId,
              walletId: rule.walletId,
              categoryId: rule.categoryId,
              amount: toMoneyNumber(rule.amount),
              type: rule.type,
              note: rule.note ?? null,
              date: occurrenceDate,
              clientId,
            },
          });
          const delta =
            rule.type === 'INCOME'
              ? toMoneyNumber(rule.amount)
              : -toMoneyNumber(rule.amount);
          await tx.wallet.update({
            where: { id: rule.walletId },
            data: { balance: { increment: delta } },
          });
        }

        await tx.recurringOccurrence.upsert({
          where: {
            ruleId_occurrenceDate: {
              ruleId: rule.id,
              occurrenceDate,
            },
          },
          create: {
            ruleId: rule.id,
            occurrenceDate,
            transactionId: transaction.id,
          },
          update: { transactionId: transaction.id },
        });

        return 'generated' as const;
      });

      if (outcome === 'stale') break;
      generated += 1;
      current = next;
    }

    return generated;
  }

  private async assertOwnedWallet(userId: string, walletId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet || wallet.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.WALLET_NOT_FOUND,
        `Wallet with ID "${walletId}" not found`,
      );
    }
  }

  private async assertOwnedCategoryForType(
    userId: string,
    categoryId: string,
    type: string,
  ) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category || category.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.CATEGORY_NOT_FOUND,
        `Category with ID "${categoryId}" not found`,
      );
    }
    if (category.type !== type) {
      throw badRequestWithCode(
        API_ERROR_CODES.CATEGORY_TYPE_MISMATCH,
        `Recurring type (${type}) does not match category type (${category.type})`,
      );
    }
  }
}
