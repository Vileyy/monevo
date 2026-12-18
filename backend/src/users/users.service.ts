import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClerkClient } from '@clerk/backend';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import {
  API_ERROR_CODES,
  conflictWithCode,
  notFoundWithCode,
} from '../common/api-error';
import { UpdateUserDto } from './dto/update-user.dto';
import { guestRetentionCutoff } from './guest-retention';
import { removeUserReceipts } from '../transactions/receipt-storage';
import {
  GUEST_DISPLAY_NAME,
  STARTER_CATEGORIES,
  STARTER_WALLETS,
  starterFinanceData,
  starterLocaleFromHeader,
  type StarterLocale,
} from './starter-data';

/** Guests are marked by their email domain, so no schema change is needed. */
export const GUEST_EMAIL_DOMAIN = 'guest.monevo.app';

// Re-exported so existing imports (`./users.service`) keep working.
export {
  GUEST_DISPLAY_NAME,
  STARTER_CATEGORIES,
  STARTER_WALLETS,
  starterFinanceData,
  starterLocaleFromHeader,
  type StarterLocale,
};

function isClerkPlaceholderEmail(email: string | null | undefined): boolean {
  return Boolean(email?.endsWith('@clerk.user'));
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'P2002'
  );
}

const ACCOUNT_EXISTS_MESSAGE =
  'An account with this email already exists. Sign in with the method you used to create it.';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async create(data: { email: string; name?: string; passwordHash: string }) {
    return this.prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        password: data.passwordHash,
      },
    });
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async findByClerkId(clerkId: string) {
    return this.prisma.user.findUnique({
      where: { clerkId },
    });
  }

  /**
   * Removes guest accounts past their retention window. Finance rows go with
   * them through the onDelete: Cascade relations.
   */
  async deleteExpiredGuests(
    olderThanDays: number,
    now: Date = new Date(),
  ): Promise<number> {
    const cutoff = guestRetentionCutoff(now, olderThanDays);
    const where = {
      email: { endsWith: `@${GUEST_EMAIL_DOMAIN}` },
      createdAt: { lt: cutoff },
    };
    const expired = await this.prisma.user.findMany({
      where,
      select: { id: true },
    });

    const { count } = await this.prisma.user.deleteMany({ where });
    await Promise.all(
      expired.map((guest) =>
        removeUserReceipts(guest.id).catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : String(error);
          this.logger.warn(
            `Failed to remove receipts for guest ${guest.id}: ${message}`,
          );
        }),
      ),
    );

    return count;
  }

  async createGuest(locale: StarterLocale = 'en') {
    const user = await this.prisma.user.create({
      data: {
        email: `guest-${randomUUID()}@${GUEST_EMAIL_DOMAIN}`,
        name: GUEST_DISPLAY_NAME[locale],
        ...starterFinanceData(locale),
      },
    });

    const { password, ...result } = user;
    void password;
    return result;
  }

  async findOrCreateByClerk(
    clerkId: string,
    email?: string,
    name?: string,
    locale: StarterLocale = 'en',
  ) {
    let user = await this.prisma.user.findUnique({
      where: { clerkId },
    });

    if (
      user &&
      email &&
      user.email !== email &&
      isClerkPlaceholderEmail(user.email)
    ) {
      try {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: { email },
        });
      } catch {
        // The address may already belong to another row; keep the stored one.
      }
    }

    if (!user && email) {
      // Never attach a Clerk identity to an existing row just because the
      // emails match. Without a verified-email check that would let an
      // attacker pre-register a victim's address and keep password access.
      const existing = await this.prisma.user.findUnique({
        where: { email },
      });
      if (existing) {
        throw conflictWithCode(
          API_ERROR_CODES.EMAIL_ALREADY_EXISTS,
          ACCOUNT_EXISTS_MESSAGE,
        );
      }
    }

    if (!user) {
      try {
        user = await this.prisma.user.create({
          data: {
            clerkId,
            email: email || `${clerkId}@clerk.user`,
            name: name || 'Monevo Member',
            ...starterFinanceData(locale),
          },
        });
      } catch (error: unknown) {
        if (isUniqueConstraintError(error)) {
          throw conflictWithCode(
            API_ERROR_CODES.EMAIL_ALREADY_EXISTS,
            ACCOUNT_EXISTS_MESSAGE,
          );
        }
        throw error;
      }
    }

    const { password, ...result } = user;
    void password;
    return result;
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw notFoundWithCode(API_ERROR_CODES.USER_NOT_FOUND, 'User not found');
    }

    return user;
  }

  async deleteAccount(userId: string) {
    const user = await this.findById(userId);
    if (!user) {
      throw notFoundWithCode(API_ERROR_CODES.USER_NOT_FOUND, 'User not found');
    }

    // Delete the identity first: if this succeeds but the DB delete fails,
    // the worst case is an orphaned row (retryable). The reverse order would
    // leave a live Clerk identity that can recreate the account on next login.
    await this.deleteClerkIdentity(user.clerkId);

    // Every finance table uses onDelete: Cascade, so deleting the user
    // removes wallets, categories, transactions, budgets and reminders.
    await this.prisma.user.delete({ where: { id: userId } });

    // Receipt photos live on disk outside Postgres; remove them with the account.
    await removeUserReceipts(userId).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Failed to remove receipts for user ${userId}: ${message}`,
      );
    });

    return { deleted: true };
  }

  private async deleteClerkIdentity(clerkId: string | null): Promise<void> {
    if (!clerkId) return;

    const secretKey =
      this.configService.get<string>('CLERK_SECRET_KEY') ||
      process.env.CLERK_SECRET_KEY;

    if (!secretKey) {
      this.logger.warn(
        `CLERK_SECRET_KEY is not set; local data deleted but Clerk identity ${clerkId} remains.`,
      );
      return;
    }

    try {
      const clerk = createClerkClient({ secretKey });
      await clerk.users.deleteUser(clerkId);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Failed to delete Clerk identity ${clerkId}: ${message}`,
      );
    }
  }

  async updateProfile(userId: string, updateUserDto: UpdateUserDto) {
    const user = await this.findById(userId);
    if (!user) {
      throw notFoundWithCode(API_ERROR_CODES.USER_NOT_FOUND, 'User not found');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(updateUserDto.name !== undefined && { name: updateUserDto.name }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
