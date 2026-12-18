import { Injectable } from '@nestjs/common';
import { Readable } from 'stream';
import { Prisma } from '../../generated/prisma/client';
import {
  assertBalanceAfterChange,
  assertSufficientBalance,
} from '../common/money';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionDto } from './dto/query-transaction.dto';
import { ExportTransactionsDto } from './dto/export-transactions.dto';
import {
  createCsvRowFormatter,
  csvMoneyFormat,
  TRANSACTION_CSV_BOM,
  TRANSACTION_CSV_HEADER,
} from './transaction-csv';
import {
  API_ERROR_CODES,
  badRequestWithCode,
  notFoundWithCode,
} from '../common/api-error';
import {
  detectReceiptImage,
  isValidReceiptKey,
  MAX_RECEIPT_BYTES,
  openReceiptImage,
  receiptMimeType,
  removeReceiptImage,
  saveReceiptImage,
} from './receipt-storage';

export interface ReceiptUpload {
  buffer: Buffer;
  size: number;
}

/** Rows fetched per round-trip while streaming the export. */
export const TRANSACTION_EXPORT_BATCH_SIZE = 500;

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createDto: CreateTransactionDto) {
    const { walletId, categoryId, amount, type, note, date, clientId } =
      createDto;

    // A replay of an offline row must return the row created the first time.
    if (clientId) {
      const existing = await this.prisma.transaction.findUnique({
        where: { userId_clientId: { userId, clientId } },
        include: {
          wallet: { select: { id: true, name: true, type: true } },
          category: { select: { id: true, name: true, icon: true } },
        },
      });
      if (existing) return this.publicTransaction(existing);
    }

    // Verify wallet belongs to user
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet || wallet.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.WALLET_NOT_FOUND,
        `Wallet with ID "${walletId}" not found`,
      );
    }

    // Verify category belongs to user
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category || category.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.CATEGORY_NOT_FOUND,
        `Category with ID "${categoryId}" not found`,
      );
    }

    // Validate category type matches transaction type
    if (category.type !== type) {
      throw badRequestWithCode(
        API_ERROR_CODES.CATEGORY_TYPE_MISMATCH,
        `Transaction type (${type}) does not match category type (${category.type})`,
      );
    }

    if (type === 'EXPENSE' && !createDto.skipBalanceCheck) {
      assertSufficientBalance({
        balance: wallet.balance,
        walletType: wallet.type,
        amount,
      });
    }

    const transactionDate = date ? new Date(date) : new Date();

    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // 1. Create Transaction
      const transaction = await tx.transaction.create({
        data: {
          amount,
          type,
          note,
          date: transactionDate,
          walletId,
          categoryId,
          userId,
          clientId,
        },
      });

      // 2. Adjust Wallet Balance
      const balanceChange = type === 'INCOME' ? amount : -amount;
      await tx.wallet.update({
        where: { id: walletId },
        data: {
          balance: {
            increment: balanceChange,
          },
        },
      });

      return this.publicTransaction(transaction);
    });
  }

  async findAll(userId: string, queryDto: QueryTransactionDto) {
    const where = this.buildWhere(userId, queryDto);
    const orderBy = this.buildOrderBy(queryDto);

    if (queryDto.page !== undefined || queryDto.limit !== undefined) {
      const page = queryDto.page ?? 1;
      const limit = queryDto.limit ?? 20;
      const [data, total] = await Promise.all([
        this.prisma.transaction.findMany({
          where,
          orderBy,
          skip: (page - 1) * limit,
          take: limit,
          include: {
            wallet: { select: { id: true, name: true, type: true } },
            category: { select: { id: true, name: true, icon: true } },
          },
        }),
        this.prisma.transaction.count({ where }),
      ]);
      const totalPages = Math.ceil(total / limit);
      return {
        data: data.map((row) => this.publicTransaction(row)),
        meta: { page, limit, total, totalPages, hasMore: page < totalPages },
      };
    }

    const rows = await this.prisma.transaction.findMany({
      where,
      orderBy,
      include: {
        wallet: { select: { id: true, name: true, type: true } },
        category: { select: { id: true, name: true, icon: true } },
      },
    });
    return rows.map((row) => this.publicTransaction(row));
  }

  async getSummary(userId: string, queryDto: QueryTransactionDto) {
    const where = this.buildWhere(userId, queryDto);

    const [income, expense] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: { ...where, type: 'INCOME' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.transaction.aggregate({
        where: { ...where, type: 'EXPENSE' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    return {
      totalIncome: income._sum.amount ?? 0,
      totalExpense: expense._sum.amount ?? 0,
      count: income._count._all + expense._count._all,
    };
  }

  /**
   * Streams the user's transactions as CSV so a large history never sits in
   * memory at once. Same filters as the list endpoint; amounts are converted
   * from the stored VND into the caller's display currency.
   */
  async *exportCsv(
    userId: string,
    queryDto: ExportTransactionsDto,
  ): AsyncGenerator<string> {
    const where = this.buildWhere(userId, queryDto);
    const toCsvRow = createCsvRowFormatter({
      money: csvMoneyFormat(queryDto.currency, queryDto.rate),
      timeZone: queryDto.timeZone,
    });

    yield `${TRANSACTION_CSV_BOM}${TRANSACTION_CSV_HEADER}\n`;

    let cursor: string | undefined;
    for (;;) {
      const batch = await this.prisma.transaction.findMany({
        where,
        // Deterministic order shared by the cursor, so no row repeats or skips.
        orderBy: [{ date: 'asc' }, { id: 'asc' }],
        take: TRANSACTION_EXPORT_BATCH_SIZE,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: {
          id: true,
          amount: true,
          type: true,
          note: true,
          date: true,
          wallet: { select: { name: true } },
          category: { select: { name: true } },
        },
      });

      if (batch.length === 0) return;
      yield batch.map((row) => `${toCsvRow(row)}\n`).join('');

      if (batch.length < TRANSACTION_EXPORT_BATCH_SIZE) return;
      cursor = batch[batch.length - 1].id;
    }
  }

  /** Readable wrapper the controller hands to `StreamableFile`. */
  exportCsvStream(userId: string, queryDto: ExportTransactionsDto): Readable {
    return Readable.from(this.exportCsv(userId, queryDto));
  }

  private buildWhere(
    userId: string,
    queryDto: QueryTransactionDto,
  ): Prisma.TransactionWhereInput {
    const { walletId, categoryId, type, startDate, endDate, search } = queryDto;
    const where: Prisma.TransactionWhereInput = { userId };

    if (walletId) where.walletId = walletId;
    if (categoryId) where.categoryId = categoryId;
    if (type) where.type = type;
    if (search) where.note = { contains: search, mode: 'insensitive' };
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    return where;
  }

  private buildOrderBy(
    queryDto: QueryTransactionDto,
  ): Prisma.TransactionOrderByWithRelationInput {
    const order = queryDto.sortOrder ?? 'desc';
    if (queryDto.sortBy === 'amount') {
      return { amount: order };
    }
    return { date: order };
  }

  async findOne(userId: string, id: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      include: {
        wallet: true,
        category: true,
      },
    });

    if (!transaction || transaction.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.TRANSACTION_NOT_FOUND,
        `Transaction with ID "${id}" not found`,
      );
    }

    return this.publicTransaction(transaction);
  }

  async attachReceipt(userId: string, id: string, file?: ReceiptUpload) {
    if (!file?.buffer?.length) {
      throw badRequestWithCode(
        API_ERROR_CODES.RECEIPT_INVALID,
        'Receipt image is required',
      );
    }
    if (
      file.size > MAX_RECEIPT_BYTES ||
      file.buffer.length > MAX_RECEIPT_BYTES
    ) {
      throw badRequestWithCode(
        API_ERROR_CODES.RECEIPT_INVALID,
        'Receipt image must be 5 MB or smaller',
      );
    }
    const imageType = detectReceiptImage(file.buffer);
    if (!imageType) {
      throw badRequestWithCode(
        API_ERROR_CODES.RECEIPT_INVALID,
        'Receipt must be a JPEG, PNG or WebP image',
      );
    }

    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
    });
    if (!transaction || transaction.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.TRANSACTION_NOT_FOUND,
        `Transaction with ID "${id}" not found`,
      );
    }

    const newKey = await saveReceiptImage(userId, file.buffer, imageType);
    const updated = await this.prisma.transaction
      .update({ where: { id }, data: { receiptKey: newKey } })
      .catch(async (error: unknown) => {
        await removeReceiptImage(newKey).catch(() => undefined);
        throw error;
      });

    // Replacing keeps at most one image per transaction.
    if (transaction.receiptKey && transaction.receiptKey !== newKey) {
      await removeReceiptImage(transaction.receiptKey).catch(() => undefined);
    }
    return this.publicTransaction(updated);
  }

  async getReceipt(userId: string, id: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      select: { userId: true, receiptKey: true },
    });
    if (!transaction || transaction.userId !== userId) {
      throw notFoundWithCode(
        API_ERROR_CODES.TRANSACTION_NOT_FOUND,
        `Transaction with ID "${id}" not found`,
      );
    }
    const key = transaction.receiptKey;
    if (!key || !isValidReceiptKey(key)) {
      throw notFoundWithCode(
        API_ERROR_CODES.RECEIPT_NOT_FOUND,
        `Transaction with ID "${id}" has no receipt image`,
      );
    }

    try {
      return {
        stream: await openReceiptImage(key),
        mime: receiptMimeType(key),
      };
    } catch {
      throw notFoundWithCode(
        API_ERROR_CODES.RECEIPT_NOT_FOUND,
        `Transaction with ID "${id}" has no receipt image`,
      );
    }
  }

  async update(userId: string, id: string, updateDto: UpdateTransactionDto) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // 1. Fetch current transaction and verify owner
      const currentTx = await tx.transaction.findUnique({ where: { id } });
      if (!currentTx || currentTx.userId !== userId) {
        throw notFoundWithCode(
          API_ERROR_CODES.TRANSACTION_NOT_FOUND,
          `Transaction with ID "${id}" not found`,
        );
      }

      const finalWalletId = updateDto.walletId || currentTx.walletId;
      const finalCategoryId = updateDto.categoryId || currentTx.categoryId;
      const finalType = updateDto.type || currentTx.type;
      const finalAmount =
        updateDto.amount !== undefined
          ? updateDto.amount
          : Number(currentTx.amount);

      const [targetWallet, targetCategory] = await Promise.all([
        tx.wallet.findUnique({ where: { id: finalWalletId } }),
        tx.category.findUnique({ where: { id: finalCategoryId } }),
      ]);

      if (!targetWallet || targetWallet.userId !== userId) {
        throw notFoundWithCode(
          API_ERROR_CODES.WALLET_NOT_FOUND,
          `Wallet with ID "${finalWalletId}" not found`,
        );
      }

      if (!targetCategory || targetCategory.userId !== userId) {
        throw notFoundWithCode(
          API_ERROR_CODES.CATEGORY_NOT_FOUND,
          `Category with ID "${finalCategoryId}" not found`,
        );
      }

      if (targetCategory.type !== finalType) {
        throw badRequestWithCode(
          API_ERROR_CODES.CATEGORY_TYPE_MISMATCH,
          `Transaction type (${finalType}) does not match category type (${targetCategory.type})`,
        );
      }

      // 1b. Never let an edit push a wallet below zero.
      const oldRevertChange =
        currentTx.type === 'INCOME'
          ? -Number(currentTx.amount)
          : Number(currentTx.amount);
      const newApplyChange =
        finalType === 'INCOME' ? finalAmount : -finalAmount;
      const sameWallet = currentTx.walletId === finalWalletId;
      assertBalanceAfterChange({
        currentBalance: targetWallet.balance,
        walletType: targetWallet.type,
        change: sameWallet ? oldRevertChange + newApplyChange : newApplyChange,
      });

      // 2. Revert current transaction's balance impact on the old wallet
      await tx.wallet.update({
        where: { id: currentTx.walletId },
        data: { balance: { increment: oldRevertChange } },
      });

      // 3. Apply new transaction's balance impact on the target wallet
      await tx.wallet.update({
        where: { id: finalWalletId },
        data: { balance: { increment: newApplyChange } },
      });

      // 4. Save updated transaction
      const updated = await tx.transaction.update({
        where: { id },
        data: {
          amount: finalAmount,
          type: finalType,
          note: updateDto.note !== undefined ? updateDto.note : currentTx.note,
          date: updateDto.date ? new Date(updateDto.date) : currentTx.date,
          walletId: finalWalletId,
          categoryId: finalCategoryId,
        },
      });
      return this.publicTransaction(updated);
    });
  }

  async remove(userId: string, id: string) {
    const { deleted, receiptKey } = await this.prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        // 1. Fetch current transaction and verify owner
        const transaction = await tx.transaction.findUnique({ where: { id } });
        if (!transaction || transaction.userId !== userId) {
          throw notFoundWithCode(
            API_ERROR_CODES.TRANSACTION_NOT_FOUND,
            `Transaction with ID "${id}" not found`,
          );
        }

        // 2. Revert wallet balance
        const balanceChange =
          transaction.type === 'INCOME'
            ? -Number(transaction.amount)
            : Number(transaction.amount);
        await tx.wallet.update({
          where: { id: transaction.walletId },
          data: {
            balance: {
              increment: balanceChange,
            },
          },
        });

        // 3. Delete Transaction
        const deleted = await tx.transaction.delete({
          where: { id },
        });
        return { deleted, receiptKey: transaction.receiptKey };
      },
    );

    if (receiptKey) {
      await removeReceiptImage(receiptKey).catch(() => undefined);
    }
    return this.publicTransaction(deleted);
  }

  /**
   * Never returns the storage key to clients: they only need to know whether a
   * receipt exists and fetch it through the authenticated endpoint.
   */
  private publicTransaction<T extends { receiptKey?: string | null }>(
    transaction: T,
  ) {
    if (!('receiptKey' in transaction)) return transaction;
    const { receiptKey, ...rest } = transaction;
    return { ...rest, hasReceipt: Boolean(receiptKey) };
  }
}
