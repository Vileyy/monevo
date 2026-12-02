import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import {
  assertBalanceAfterChange,
  assertSufficientBalance,
} from '../common/money';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionDto } from './dto/query-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createDto: CreateTransactionDto) {
    const { walletId, categoryId, amount, type, note, date } = createDto;

    // Verify wallet belongs to user
    const wallet = await this.prisma.wallet.findUnique({
      where: { id: walletId },
    });
    if (!wallet || wallet.userId !== userId) {
      throw new NotFoundException(`Wallet with ID "${walletId}" not found`);
    }

    // Verify category belongs to user
    const category = await this.prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!category || category.userId !== userId) {
      throw new NotFoundException(`Category with ID "${categoryId}" not found`);
    }

    // Validate category type matches transaction type
    if (category.type !== type) {
      throw new BadRequestException(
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

      return transaction;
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
        data,
        meta: { page, limit, total, totalPages, hasMore: page < totalPages },
      };
    }

    return this.prisma.transaction.findMany({
      where,
      orderBy,
      include: {
        wallet: { select: { id: true, name: true, type: true } },
        category: { select: { id: true, name: true, icon: true } },
      },
    });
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
      throw new NotFoundException(`Transaction with ID "${id}" not found`);
    }

    return transaction;
  }

  async update(userId: string, id: string, updateDto: UpdateTransactionDto) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // 1. Fetch current transaction and verify owner
      const currentTx = await tx.transaction.findUnique({ where: { id } });
      if (!currentTx || currentTx.userId !== userId) {
        throw new NotFoundException(`Transaction with ID "${id}" not found`);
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
        throw new NotFoundException(
          `Wallet with ID "${finalWalletId}" not found`,
        );
      }

      if (!targetCategory || targetCategory.userId !== userId) {
        throw new NotFoundException(
          `Category with ID "${finalCategoryId}" not found`,
        );
      }

      if (targetCategory.type !== finalType) {
        throw new BadRequestException(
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
      return tx.transaction.update({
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
    });
  }

  async remove(userId: string, id: string) {
    return this.prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      // 1. Fetch current transaction and verify owner
      const transaction = await tx.transaction.findUnique({ where: { id } });
      if (!transaction || transaction.userId !== userId) {
        throw new NotFoundException(`Transaction with ID "${id}" not found`);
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
      return tx.transaction.delete({
        where: { id },
      });
    });
  }
}
