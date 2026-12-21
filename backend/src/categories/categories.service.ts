import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  API_ERROR_CODES,
  badRequestWithCode,
  notFoundWithCode,
} from '../common/api-error';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

export interface DeleteCategoryResult {
  deleted: true;
  reassignedTransactions: number;
  reassignedBudgets: number;
  /** Budgets dropped because the target category already had that month. */
  droppedBudgets: number;
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createCategoryDto: CreateCategoryDto) {
    return this.prisma.category.create({
      data: {
        ...createCategoryDto,
        userId,
      },
    });
  }

  async findAll(userId: string, includeArchived = false) {
    return this.prisma.category.findMany({
      where: { userId, ...(includeArchived ? {} : { isArchived: false }) },
      orderBy: [{ isArchived: 'asc' }, { name: 'asc' }],
    });
  }

  async findOne(userId: string, categoryId: string) {
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category || category.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.CATEGORY_NOT_FOUND,
        `Category with ID "${categoryId}" not found`,
      );
    }

    return category;
  }

  async update(
    userId: string,
    categoryId: string,
    updateCategoryDto: UpdateCategoryDto,
  ) {
    const category = await this.findOne(userId, categoryId);

    const touchesContent =
      updateCategoryDto.name !== undefined ||
      updateCategoryDto.type !== undefined ||
      updateCategoryDto.icon !== undefined;

    if (category.isSystem && touchesContent) {
      throw badRequestWithCode(
        API_ERROR_CODES.SYSTEM_CATEGORY_LOCKED,
        'System categories cannot be renamed or re-iconed; archive them instead.',
      );
    }

    return this.prisma.category.update({
      where: { id: categoryId },
      data: updateCategoryDto,
    });
  }

  /**
   * Deletes a category, never its history. A category still used by
   * transactions or budgets requires `reassignTo`; without it the API answers
   * 409 with the counts so the app can ask which category should take them.
   */
  async remove(
    userId: string,
    categoryId: string,
    reassignTo?: string,
  ): Promise<DeleteCategoryResult> {
    const category = await this.findOne(userId, categoryId);

    if (category.isSystem) {
      throw badRequestWithCode(
        API_ERROR_CODES.SYSTEM_CATEGORY_LOCKED,
        'System categories cannot be deleted; archive them instead.',
      );
    }

    const [transactionCount, budgetCount, recurringRuleCount] =
      await Promise.all([
        this.prisma.transaction.count({ where: { userId, categoryId } }),
        this.prisma.budget.count({ where: { userId, categoryId } }),
        this.prisma.recurringRule.count({ where: { userId, categoryId } }),
      ]);

    if (
      transactionCount === 0 &&
      budgetCount === 0 &&
      recurringRuleCount === 0
    ) {
      await this.prisma.category.delete({ where: { id: categoryId } });
      return {
        deleted: true,
        reassignedTransactions: 0,
        reassignedBudgets: 0,
        droppedBudgets: 0,
      };
    }

    if (!reassignTo) {
      throw new ConflictException({
        code: API_ERROR_CODES.CATEGORY_IN_USE,
        message: `Category has ${transactionCount} transaction(s), ${budgetCount} budget(s) and ${recurringRuleCount} recurring rule(s); choose a category to move them to.`,
        transactionCount,
        budgetCount,
        recurringRuleCount,
      });
    }

    if (reassignTo === categoryId) {
      throw badRequestWithCode(
        API_ERROR_CODES.CATEGORY_REASSIGN_INVALID,
        'Cannot move transactions to the category being deleted.',
      );
    }

    const target = await this.findOne(userId, reassignTo);

    if (target.isArchived) {
      throw badRequestWithCode(
        API_ERROR_CODES.CATEGORY_ARCHIVED,
        'Cannot move transactions to an archived category.',
      );
    }

    if (target.type !== category.type) {
      throw badRequestWithCode(
        API_ERROR_CODES.CATEGORY_TYPE_MISMATCH,
        'Categories must share the same type to receive transactions.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const moved = await tx.transaction.updateMany({
        where: { userId, categoryId },
        data: { categoryId: reassignTo },
      });

      await tx.recurringRule.updateMany({
        where: { userId, categoryId },
        data: { categoryId: reassignTo },
      });

      const [sourceBudgets, targetBudgets] = await Promise.all([
        tx.budget.findMany({
          where: { userId, categoryId },
          select: { id: true, month: true, year: true },
        }),
        tx.budget.findMany({
          where: { userId, categoryId: reassignTo },
          select: { month: true, year: true },
        }),
      ]);

      const taken = new Set(
        targetBudgets.map((budget) => `${budget.year}-${budget.month}`),
      );
      const movable = sourceBudgets
        .filter((budget) => !taken.has(`${budget.year}-${budget.month}`))
        .map((budget) => budget.id);
      const conflicting = sourceBudgets
        .filter((budget) => taken.has(`${budget.year}-${budget.month}`))
        .map((budget) => budget.id);

      if (movable.length > 0) {
        await tx.budget.updateMany({
          where: { id: { in: movable } },
          data: { categoryId: reassignTo },
        });
      }
      // The target already budgets that month; keeping both would violate the
      // (user, category, month, year) unique constraint.
      if (conflicting.length > 0) {
        await tx.budget.deleteMany({ where: { id: { in: conflicting } } });
      }

      await tx.category.delete({ where: { id: categoryId } });

      return {
        deleted: true as const,
        reassignedTransactions: moved.count,
        reassignedBudgets: movable.length,
        droppedBudgets: conflicting.length,
      };
    });
  }
}
