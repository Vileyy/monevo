/* eslint-disable @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return, @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { TransactionsService } from '../../src/transactions/transactions.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let prismaService: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: PrismaService,
          useValue: {
            transaction: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
              aggregate: jest.fn(),
            },
            wallet: {
              findUnique: jest.fn(),
              update: jest.fn(),
            },
            category: {
              findUnique: jest.fn(),
            },
            $transaction: jest.fn((cb) =>
              cb({
                transaction: {
                  create: jest.fn().mockResolvedValue({
                    id: 't1',
                    amount: 100,
                    type: 'INCOME',
                  }),
                  findUnique: jest.fn().mockResolvedValue({
                    id: 't1',
                    amount: 100,
                    type: 'INCOME',
                    walletId: 'w1',
                    userId: 'u1',
                  }),
                  update: jest.fn(),
                  delete: jest.fn(),
                },
                wallet: {
                  findUnique: jest.fn(),
                  update: jest.fn(),
                },
                category: {
                  findUnique: jest.fn(),
                },
              }),
            ),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a paginated envelope when page/limit are provided', async () => {
      const findMany = jest
        .spyOn(prismaService.transaction, 'findMany')
        .mockResolvedValue([{ id: 't1' }] as any);
      const count = jest
        .spyOn(prismaService.transaction, 'count')
        .mockResolvedValue(55);

      const result = await service.findAll('u1', {
        page: 2,
        limit: 20,
      });

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'u1' },
          skip: 20,
          take: 20,
          orderBy: { date: 'desc' },
        }),
      );
      expect(count).toHaveBeenCalledWith({ where: { userId: 'u1' } });
      expect(result).toEqual({
        data: [{ id: 't1' }],
        meta: { page: 2, limit: 20, total: 55, totalPages: 3, hasMore: true },
      });
    });

    it('should return a plain array when page/limit are not provided', async () => {
      jest
        .spyOn(prismaService.transaction, 'findMany')
        .mockResolvedValue([{ id: 't1' }] as any);
      const countSpy = jest.spyOn(prismaService.transaction, 'count');

      const result = await service.findAll('u1', {});

      expect(countSpy).not.toHaveBeenCalled();
      expect(result).toEqual([{ id: 't1' }]);
    });

    it('should apply search, filters and sorting to the where clause', async () => {
      const findMany = jest
        .spyOn(prismaService.transaction, 'findMany')
        .mockResolvedValue([]);

      await service.findAll('u1', {
        search: 'coffee',
        type: 'EXPENSE',
        walletId: 'w1',
        sortBy: 'amount',
        sortOrder: 'asc',
      } as any);

      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'u1',
            walletId: 'w1',
            type: 'EXPENSE',
            note: { contains: 'coffee', mode: 'insensitive' },
          },
          orderBy: { amount: 'asc' },
        }),
      );
    });
  });

  describe('getSummary', () => {
    it('should aggregate income and expense totals with the same filters', async () => {
      const aggregate = jest
        .spyOn(prismaService.transaction, 'aggregate')
        .mockImplementation(((args: { where: { type: string } }) => {
          if (args.where.type === 'INCOME') {
            return Promise.resolve({
              _sum: { amount: 500 },
              _count: { _all: 2 },
            });
          }
          return Promise.resolve({
            _sum: { amount: 200 },
            _count: { _all: 3 },
          });
        }) as any);

      const result = await service.getSummary('u1', {
        type: 'EXPENSE',
      });

      expect(aggregate).toHaveBeenCalledTimes(2);
      expect(aggregate).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'u1', type: 'INCOME' } }),
      );
      expect(result).toEqual({
        totalIncome: 500,
        totalExpense: 200,
        count: 5,
      });
    });

    it('should default missing sums to zero', async () => {
      jest.spyOn(prismaService.transaction, 'aggregate').mockResolvedValue({
        _sum: { amount: null },
        _count: { _all: 0 },
      } as any);

      const result = await service.getSummary('u1', {});

      expect(result).toEqual({
        totalIncome: 0,
        totalExpense: 0,
        count: 0,
      });
    });
  });

  describe('exportCsv', () => {
    it('streams a UTF-8 BOM header and the scoped rows', async () => {
      const findMany = jest
        .spyOn(prismaService.transaction, 'findMany')
        .mockResolvedValue([
          {
            id: 't1',
            amount: '45000',
            type: 'EXPENSE',
            note: 'Phở sáng',
            date: new Date('2026-12-01T03:00:00.000Z'),
            wallet: { name: 'Cash' },
            category: { name: 'Food' },
          },
        ] as any);

      const chunks: string[] = [];
      for await (const chunk of service.exportCsv('u1', {
        type: 'EXPENSE',
        startDate: '2026-12-01T00:00:00.000Z',
        endDate: '2026-12-31T23:59:59.999Z',
        currency: 'vnd',
      })) {
        chunks.push(chunk);
      }
      const csv = chunks.join('');

      expect(findMany).toHaveBeenCalledTimes(1);
      expect(findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            userId: 'u1',
            type: 'EXPENSE',
            date: {
              gte: new Date('2026-12-01T00:00:00.000Z'),
              lte: new Date('2026-12-31T23:59:59.999Z'),
            },
          },
          orderBy: [{ date: 'asc' }, { id: 'asc' }],
          take: 500,
        }),
      );
      expect(csv).toBe(
        '\uFEFFDate,Type,Amount,Currency,Wallet,Category,Note\n' +
          '2026-12-01,EXPENSE,45000,VND,Cash,Food,Phở sáng\n',
      );
    });

    it('converts to the requested currency with the supplied rate', async () => {
      jest.spyOn(prismaService.transaction, 'findMany').mockResolvedValue([
        {
          id: 't1',
          amount: '1000000',
          type: 'INCOME',
          note: null,
          date: new Date('2026-11-30T17:30:00.000Z'),
          wallet: { name: 'Bank' },
          category: { name: 'Salary' },
        },
      ] as any);

      const chunks: string[] = [];
      for await (const chunk of service.exportCsv('u1', {
        currency: 'USD',
        rate: 0.0000391,
        timeZone: 'Asia/Ho_Chi_Minh',
      })) {
        chunks.push(chunk);
      }

      // 17:30Z is already Dec 1 in Ho Chi Minh City.
      expect(chunks.join('')).toContain(
        '2026-12-01,INCOME,39.10,USD,Bank,Salary,\n',
      );
    });

    it('defaults to VND and only emits the header when there is no data', async () => {
      jest.spyOn(prismaService.transaction, 'findMany').mockResolvedValue([]);

      const chunks: string[] = [];
      for await (const chunk of service.exportCsv('u1', {})) {
        chunks.push(chunk);
      }

      expect(chunks.join('')).toBe(
        '\uFEFFDate,Type,Amount,Currency,Wallet,Category,Note\n',
      );
    });

    it('pages with a cursor and stops on a short batch', async () => {
      const fullBatch = Array.from({ length: 500 }, (_, index) => ({
        id: `t${index}`,
        amount: 1000,
        type: 'EXPENSE',
        note: null,
        date: new Date('2026-12-01T00:00:00.000Z'),
        wallet: { name: 'Cash' },
        category: { name: 'Food' },
      }));
      const findMany = jest
        .spyOn(prismaService.transaction, 'findMany')
        .mockResolvedValueOnce(fullBatch as any)
        .mockResolvedValueOnce([fullBatch[0]] as any);

      const chunks: string[] = [];
      for await (const chunk of service.exportCsv('u1', {})) {
        chunks.push(chunk);
      }
      const csv = chunks.join('');

      expect(findMany).toHaveBeenCalledTimes(2);
      expect(findMany.mock.calls[0][0]).not.toHaveProperty('cursor');
      expect(findMany).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ cursor: { id: 't499' }, skip: 1 }),
      );
      // header + 500 rows from batch one + 1 row from batch two
      expect(csv.trimEnd().split('\n')).toHaveLength(502);
    });
  });

  describe('create', () => {
    it('returns the existing row when an offline replay repeats clientId', async () => {
      const existing = { id: 't-existing', clientId: 'offline-1' };
      jest
        .spyOn(prismaService.transaction, 'findUnique')
        .mockResolvedValue(existing as any);

      const result = await service.create('u1', {
        amount: 100,
        type: 'EXPENSE',
        walletId: 'w1',
        categoryId: 'c1',
        clientId: 'offline-1',
      });

      expect(result).toEqual(existing);
      expect(
        prismaService.transaction.findUnique as unknown as jest.Mock,
      ).toHaveBeenCalledWith({
        where: { userId_clientId: { userId: 'u1', clientId: 'offline-1' } },
        include: {
          wallet: { select: { id: true, name: true, type: true } },
          category: { select: { id: true, name: true, icon: true } },
        },
      });
      expect(
        prismaService.wallet.findUnique as unknown as jest.Mock,
      ).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if wallet is not found', async () => {
      const dto = {
        amount: 100,
        type: 'INCOME',
        walletId: 'w1',
        categoryId: 'c1',
      };
      jest.spyOn(prismaService.wallet, 'findUnique').mockResolvedValue(null);

      await expect(service.create('u1', dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException if types mismatch', async () => {
      const dto = {
        amount: 100,
        type: 'INCOME',
        walletId: 'w1',
        categoryId: 'c1',
      };
      jest
        .spyOn(prismaService.wallet, 'findUnique')
        .mockResolvedValue({ id: 'w1', userId: 'u1' } as any);
      jest
        .spyOn(prismaService.category, 'findUnique')
        .mockResolvedValue({ id: 'c1', type: 'EXPENSE', userId: 'u1' } as any);

      await expect(service.create('u1', dto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject an expense larger than the wallet balance', async () => {
      const dto = {
        amount: 20000000,
        type: 'EXPENSE',
        walletId: 'w1',
        categoryId: 'c1',
      };
      jest.spyOn(prismaService.wallet, 'findUnique').mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        balance: '8000000',
        type: 'CASH',
      } as any);
      jest
        .spyOn(prismaService.category, 'findUnique')
        .mockResolvedValue({ id: 'c1', type: 'EXPENSE', userId: 'u1' } as any);

      await expect(service.create('u1', dto)).rejects.toThrow(
        'Insufficient wallet balance',
      );
    });

    it('should allow a credit card wallet to go negative', async () => {
      const dto = {
        amount: 20000000,
        type: 'EXPENSE',
        walletId: 'w1',
        categoryId: 'c1',
      };
      jest.spyOn(prismaService.wallet, 'findUnique').mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        balance: '8000000',
        type: 'CREDIT_CARD',
      } as any);
      jest
        .spyOn(prismaService.category, 'findUnique')
        .mockResolvedValue({ id: 'c1', type: 'EXPENSE', userId: 'u1' } as any);

      await expect(service.create('u1', dto)).resolves.toBeDefined();
    });

    it('should allow an expense that spends the balance exactly', async () => {
      const dto = {
        amount: 8000000,
        type: 'EXPENSE',
        walletId: 'w1',
        categoryId: 'c1',
      };
      jest.spyOn(prismaService.wallet, 'findUnique').mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        balance: '8000000',
        type: 'CASH',
      } as any);
      jest
        .spyOn(prismaService.category, 'findUnique')
        .mockResolvedValue({ id: 'c1', type: 'EXPENSE', userId: 'u1' } as any);

      await expect(service.create('u1', dto)).resolves.toBeDefined();
    });

    it('should skip the balance guard for bank imports', async () => {
      const dto = {
        amount: 20000000,
        type: 'EXPENSE',
        walletId: 'w1',
        categoryId: 'c1',
        skipBalanceCheck: true,
      };
      jest.spyOn(prismaService.wallet, 'findUnique').mockResolvedValue({
        id: 'w1',
        userId: 'u1',
        balance: '8000000',
        type: 'CASH',
      } as any);
      jest
        .spyOn(prismaService.category, 'findUnique')
        .mockResolvedValue({ id: 'c1', type: 'EXPENSE', userId: 'u1' } as any);

      await expect(service.create('u1', dto)).resolves.toBeDefined();
    });
  });

  describe('update', () => {
    it('should reject changing type when the current category type no longer matches', async () => {
      const tx = {
        transaction: {
          findUnique: jest.fn().mockResolvedValue({
            id: 't1',
            amount: '100',
            type: 'INCOME',
            walletId: 'w1',
            categoryId: 'c1',
            userId: 'u1',
            note: null,
            date: new Date(),
          }),
          update: jest.fn(),
        },
        wallet: {
          findUnique: jest.fn().mockResolvedValue({ id: 'w1', userId: 'u1' }),
          update: jest.fn(),
        },
        category: {
          findUnique: jest
            .fn()
            .mockResolvedValue({ id: 'c1', userId: 'u1', type: 'INCOME' }),
        },
      };

      jest
        .spyOn(prismaService, '$transaction')
        .mockImplementation((callback: any) => callback(tx));

      await expect(
        service.update('u1', 't1', { type: 'EXPENSE' } as any),
      ).rejects.toThrow(BadRequestException);
      expect(tx.wallet.update).not.toHaveBeenCalled();
    });

    it('should reject an edit that would push the wallet below zero', async () => {
      const tx = {
        transaction: {
          findUnique: jest.fn().mockResolvedValue({
            id: 't1',
            amount: '100',
            type: 'EXPENSE',
            walletId: 'w1',
            categoryId: 'c1',
            userId: 'u1',
            note: null,
            date: new Date(),
          }),
          update: jest.fn(),
        },
        wallet: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'w1',
            userId: 'u1',
            balance: '500',
            type: 'CASH',
          }),
          update: jest.fn(),
        },
        category: {
          findUnique: jest
            .fn()
            .mockResolvedValue({ id: 'c1', userId: 'u1', type: 'EXPENSE' }),
        },
      };

      jest
        .spyOn(prismaService, '$transaction')
        .mockImplementation((callback: any) => callback(tx));

      await expect(
        service.update('u1', 't1', { amount: 2000 } as any),
      ).rejects.toThrow('Insufficient wallet balance');
      expect(tx.wallet.update).not.toHaveBeenCalled();
    });

    it('should keep legacy negative wallets editable', async () => {
      const tx = {
        transaction: {
          findUnique: jest.fn().mockResolvedValue({
            id: 't1',
            amount: '100',
            type: 'EXPENSE',
            walletId: 'w1',
            categoryId: 'c1',
            userId: 'u1',
            note: null,
            date: new Date(),
          }),
          update: jest.fn().mockResolvedValue({ id: 't1' }),
        },
        wallet: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'w1',
            userId: 'u1',
            balance: '-500',
            type: 'CASH',
          }),
          update: jest.fn(),
        },
        category: {
          findUnique: jest
            .fn()
            .mockResolvedValue({ id: 'c1', userId: 'u1', type: 'EXPENSE' }),
        },
      };

      jest
        .spyOn(prismaService, '$transaction')
        .mockImplementation((callback: any) => callback(tx));

      await expect(
        service.update('u1', 't1', { amount: 2000 } as any),
      ).resolves.toEqual({ id: 't1' });
    });
  });
});
