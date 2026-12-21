/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument */
import { BadRequestException, NotFoundException } from '@nestjs/common';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  MAX_CATCH_UP_PER_RUN,
  RecurringService,
} from '../../src/recurring/recurring.service';

function utc(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function makeCrudPrisma() {
  return {
    recurringRule: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    wallet: { findUnique: jest.fn(), update: jest.fn() },
    category: { findUnique: jest.fn() },
    transaction: { findUnique: jest.fn(), create: jest.fn() },
    recurringOccurrence: { upsert: jest.fn() },
    $transaction: jest.fn(),
  };
}

type RuleSeed = {
  id: string;
  userId?: string;
  walletId?: string;
  categoryId?: string;
  type?: string;
  amount?: number;
  note?: string | null;
  frequency?: string;
  interval?: number;
  startDate: Date;
  nextOccurrence: Date;
  isActive?: boolean;
};

function makeFakePrisma(seed: {
  rules: RuleSeed[];
  wallets: { id: string; balance: number }[];
  transactions?: {
    id: string;
    userId: string;
    clientId: string;
    amount: number;
    type: string;
    date: Date;
    walletId: string;
  }[];
}) {
  const rules = seed.rules.map((rule) => ({
    userId: 'u1',
    walletId: 'w1',
    categoryId: 'c1',
    type: 'EXPENSE',
    amount: 100000,
    note: null,
    frequency: 'MONTHLY',
    interval: 1,
    isActive: true,
    reminderLeadDays: 1,
    ...rule,
  }));
  const transactions = (seed.transactions ?? []).map((tx) => ({ ...tx }));
  const occurrences: {
    ruleId: string;
    occurrenceDate: Date;
    transactionId: string;
  }[] = [];
  const wallets = new Map(
    seed.wallets.map((wallet) => [wallet.id, { ...wallet }]),
  );
  let sequence = transactions.length;

  const api: Record<string, any> = {
    recurringRule: {
      findMany: jest.fn(({ where }: { where: any }) =>
        Promise.resolve(
          rules
            .filter(
              (rule) =>
                rule.isActive === where.isActive &&
                rule.nextOccurrence.getTime() <=
                  where.nextOccurrence.lte.getTime(),
            )
            .sort(
              (a, b) => a.nextOccurrence.getTime() - b.nextOccurrence.getTime(),
            )
            .map((rule) => ({ ...rule })),
        ),
      ),
      updateMany: jest.fn(
        ({ where, data }: { where: any; data: { nextOccurrence: Date } }) => {
          const rule = rules.find((item) => item.id === where.id);
          if (
            !rule ||
            rule.isActive !== where.isActive ||
            rule.nextOccurrence.getTime() !== where.nextOccurrence.getTime()
          ) {
            return Promise.resolve({ count: 0 });
          }
          rule.nextOccurrence = data.nextOccurrence;
          return Promise.resolve({ count: 1 });
        },
      ),
    },
    transaction: {
      findUnique: jest.fn(({ where }: { where: any }) => {
        const key = where.userId_clientId;
        const found = transactions.find(
          (tx) => tx.userId === key.userId && tx.clientId === key.clientId,
        );
        return Promise.resolve(found ? { ...found } : null);
      }),
      create: jest.fn(({ data }: { data: any }) => {
        if (
          transactions.some(
            (tx) => tx.userId === data.userId && tx.clientId === data.clientId,
          )
        ) {
          return Promise.reject(new Error('unique violation'));
        }
        const created = { id: `tx-${++sequence}`, ...data };
        transactions.push(created);
        return Promise.resolve({ ...created });
      }),
    },
    wallet: {
      update: jest.fn(({ where, data }: { where: any; data: any }) => {
        const wallet = wallets.get(where.id);
        if (!wallet) return Promise.reject(new Error('wallet missing'));
        wallet.balance += data.balance.increment;
        return Promise.resolve({ ...wallet });
      }),
    },
    recurringOccurrence: {
      upsert: jest.fn(({ where, create, update }: any) => {
        const key = where.ruleId_occurrenceDate;
        const existing = occurrences.find(
          (row) =>
            row.ruleId === key.ruleId &&
            row.occurrenceDate.getTime() === key.occurrenceDate.getTime(),
        );
        if (existing) {
          Object.assign(existing, update);
          return Promise.resolve({ ...existing });
        }
        const row = { ...create };
        occurrences.push(row);
        return Promise.resolve({ ...row });
      }),
    },
  };
  api.$transaction = jest.fn((callback: (tx: typeof api) => unknown) =>
    Promise.resolve(callback(api)),
  );

  return {
    prisma: api,
    state: { rules, transactions, occurrences, wallets },
  };
}

describe('RecurringService CRUD', () => {
  let prisma: ReturnType<typeof makeCrudPrisma>;
  let service: RecurringService;

  beforeEach(() => {
    prisma = makeCrudPrisma();
    service = new RecurringService(prisma as unknown as PrismaService);
    prisma.wallet.findUnique.mockResolvedValue({ id: 'w1', userId: 'u1' });
    prisma.category.findUnique.mockResolvedValue({
      id: 'c1',
      userId: 'u1',
      type: 'EXPENSE',
    });
  });

  it('creates a normalized rule with defaults and ownership checks', async () => {
    prisma.recurringRule.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: 'r1', ...data }),
    );

    await service.create('u1', {
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      amount: 500000,
      note: '  Rent  ',
      startDate: '2026-01-31T10:00:00.000Z',
    });

    expect(prisma.recurringRule.create).toHaveBeenCalledWith({
      data: {
        userId: 'u1',
        walletId: 'w1',
        categoryId: 'c1',
        type: 'EXPENSE',
        amount: 500000,
        note: 'Rent',
        frequency: 'MONTHLY',
        interval: 1,
        startDate: utc('2026-01-31'),
        nextOccurrence: utc('2026-01-31'),
        isActive: true,
        reminderLeadDays: 1,
      },
      include: {
        wallet: { select: { id: true, name: true, type: true } },
        category: { select: { id: true, name: true, icon: true } },
      },
    });
  });

  it('rejects malformed dates and a next occurrence before the start date', async () => {
    const base = {
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      amount: 100000,
      startDate: '2026-12-25',
    };
    await expect(
      service.create('u1', { ...base, startDate: 'nope' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create('u1', { ...base, nextOccurrence: '2026-12-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.create('u1', { ...base, nextOccurrence: 'nope' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.recurringRule.create).not.toHaveBeenCalled();
  });

  it('validates wallet and category ownership plus category type', async () => {
    const base = {
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      amount: 100000,
      startDate: '2026-12-25',
    };

    prisma.wallet.findUnique.mockResolvedValueOnce({
      id: 'w1',
      userId: 'other',
    });
    await expect(service.create('u1', base)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    prisma.category.findUnique.mockResolvedValueOnce({
      id: 'c1',
      userId: 'other',
      type: 'EXPENSE',
    });
    await expect(service.create('u1', base)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    prisma.category.findUnique.mockResolvedValueOnce({
      id: 'c1',
      userId: 'u1',
      type: 'INCOME',
    });
    await expect(service.create('u1', base)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.recurringRule.create).not.toHaveBeenCalled();
  });

  it('lists and reads only the signed-in user rules', async () => {
    prisma.recurringRule.findMany.mockResolvedValue([{ id: 'r1' }]);
    await service.findAll('u1');
    expect(prisma.recurringRule.findMany).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      include: {
        wallet: { select: { id: true, name: true, type: true } },
        category: { select: { id: true, name: true, icon: true } },
      },
      orderBy: [{ isActive: 'desc' }, { nextOccurrence: 'asc' }],
    });

    prisma.recurringRule.findUnique.mockResolvedValue({
      id: 'r1',
      userId: 'other',
    });
    await expect(service.findOne('u1', 'r1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('updates pause state and validates changed relations and dates', async () => {
    const current = {
      id: 'r1',
      userId: 'u1',
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      startDate: utc('2026-12-25'),
      nextOccurrence: utc('2026-12-25'),
    };
    prisma.recurringRule.findUnique.mockResolvedValue(current);
    prisma.recurringRule.update.mockImplementation(({ data }) =>
      Promise.resolve({ ...current, ...data }),
    );

    await service.update('u1', 'r1', { isActive: false });
    expect(prisma.recurringRule.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'r1' },
        data: expect.objectContaining({
          isActive: false,
          startDate: current.startDate,
          nextOccurrence: current.nextOccurrence,
        }),
      }),
    );

    await service.update('u1', 'r1', { startDate: '2027-01-31' });
    expect(prisma.recurringRule.update).toHaveBeenLastCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          startDate: utc('2027-01-31'),
          nextOccurrence: utc('2027-01-31'),
        }),
      }),
    );

    await expect(
      service.update('u1', 'r1', { nextOccurrence: '2026-01-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.category.findUnique.mockResolvedValueOnce({
      id: 'c1',
      userId: 'u1',
      type: 'INCOME',
    });
    await expect(
      service.update('u1', 'r1', { type: 'EXPENSE', categoryId: 'c1' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deletes an owned rule and rejects another user rule', async () => {
    prisma.recurringRule.findUnique.mockResolvedValue({
      id: 'r1',
      userId: 'u1',
    });
    prisma.recurringRule.delete.mockResolvedValue({ id: 'r1' });

    await service.remove('u1', 'r1');
    expect(prisma.recurringRule.delete).toHaveBeenCalledWith({
      where: { id: 'r1' },
    });

    prisma.recurringRule.findUnique.mockResolvedValue({
      id: 'r2',
      userId: 'other',
    });
    await expect(service.remove('u1', 'r2')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('RecurringService.processDue', () => {
  it('generates month-end and leap-year occurrences once and keeps balance consistent', async () => {
    const fake = makeFakePrisma({
      rules: [
        {
          id: 'rule-1',
          startDate: utc('2024-01-31'),
          nextOccurrence: utc('2024-01-31'),
        },
      ],
      wallets: [{ id: 'w1', balance: 1_000_000 }],
    });
    const service = new RecurringService(
      fake.prisma as unknown as PrismaService,
    );

    const now = new Date('2024-03-31T12:00:00.000Z');
    const generated = await service.processDue(now);

    expect(generated).toBe(3);
    expect(fake.state.transactions.map((tx) => tx.date)).toEqual([
      utc('2024-01-31'),
      utc('2024-02-29'),
      utc('2024-03-31'),
    ]);
    expect(fake.state.transactions.map((tx) => tx.clientId)).toEqual([
      'recurring:rule-1:2024-01-31',
      'recurring:rule-1:2024-02-29',
      'recurring:rule-1:2024-03-31',
    ]);
    expect(fake.state.occurrences).toHaveLength(3);
    expect(fake.state.rules[0].nextOccurrence).toEqual(utc('2024-04-30'));
    expect(fake.state.wallets.get('w1')?.balance).toBe(700_000);

    // Re-running the job must not duplicate anything.
    const replayed = await service.processDue(now);
    expect(replayed).toBe(0);
    expect(fake.state.transactions).toHaveLength(3);
    expect(fake.state.occurrences).toHaveLength(3);
    expect(fake.state.wallets.get('w1')?.balance).toBe(700_000);
  });

  it('credits income occurrences and never generates for paused rules', async () => {
    const fake = makeFakePrisma({
      rules: [
        {
          id: 'rule-income',
          type: 'INCOME',
          amount: 2_000_000,
          frequency: 'DAILY',
          startDate: utc('2026-12-01'),
          nextOccurrence: utc('2026-12-01'),
        },
        {
          id: 'rule-paused',
          frequency: 'DAILY',
          startDate: utc('2026-01-01'),
          nextOccurrence: utc('2026-01-01'),
          isActive: false,
        },
      ],
      wallets: [{ id: 'w1', balance: 500 }],
    });
    const service = new RecurringService(
      fake.prisma as unknown as PrismaService,
    );

    const generated = await service.processDue(
      new Date('2026-12-01T09:00:00.000Z'),
    );

    expect(generated).toBe(1);
    expect(fake.state.transactions).toHaveLength(1);
    expect(fake.state.transactions[0]).toMatchObject({
      type: 'INCOME',
      amount: 2_000_000,
    });
    expect(fake.state.wallets.get('w1')?.balance).toBe(2_000_500);
    expect(fake.state.occurrences).toHaveLength(1);
    expect(
      fake.state.occurrences.some((row) => row.ruleId === 'rule-paused'),
    ).toBe(false);
  });

  it('bounds catch-up per run and leaves the rest for the next sweep', async () => {
    const fake = makeFakePrisma({
      rules: [
        {
          id: 'rule-daily',
          frequency: 'DAILY',
          startDate: utc('2026-01-01'),
          nextOccurrence: utc('2026-01-01'),
        },
      ],
      wallets: [{ id: 'w1', balance: 10_000_000 }],
    });
    const service = new RecurringService(
      fake.prisma as unknown as PrismaService,
    );
    const now = new Date('2026-12-31T00:00:00.000Z');

    const first = await service.processDue(now);
    expect(first).toBe(MAX_CATCH_UP_PER_RUN);
    expect(fake.state.transactions).toHaveLength(MAX_CATCH_UP_PER_RUN);
    expect(fake.state.rules[0].nextOccurrence).toEqual(utc('2026-03-02'));

    const second = await service.processDue(now);
    expect(second).toBe(MAX_CATCH_UP_PER_RUN);
    expect(fake.state.transactions).toHaveLength(MAX_CATCH_UP_PER_RUN * 2);
    expect(fake.state.wallets.get('w1')?.balance).toBe(
      10_000_000 - 100_000 * MAX_CATCH_UP_PER_RUN * 2,
    );
  });

  it('stops when another sweep already advanced the rule', async () => {
    const fake = makeFakePrisma({
      rules: [
        {
          id: 'rule-1',
          startDate: utc('2026-12-01'),
          nextOccurrence: utc('2026-12-01'),
        },
      ],
      wallets: [{ id: 'w1', balance: 500_000 }],
    });
    fake.prisma.recurringRule.updateMany.mockResolvedValueOnce({ count: 0 });
    const service = new RecurringService(
      fake.prisma as unknown as PrismaService,
    );

    const generated = await service.processDue(
      new Date('2026-12-01T12:00:00.000Z'),
    );

    expect(generated).toBe(0);
    expect(fake.state.transactions).toHaveLength(0);
    expect(fake.state.wallets.get('w1')?.balance).toBe(500_000);
  });

  it('reuses an existing deterministic clientId transaction without double-charging', async () => {
    const fake = makeFakePrisma({
      rules: [
        {
          id: 'rule-1',
          startDate: utc('2026-12-01'),
          nextOccurrence: utc('2026-12-01'),
        },
      ],
      wallets: [{ id: 'w1', balance: 500_000 }],
      transactions: [
        {
          id: 'tx-existing',
          userId: 'u1',
          clientId: 'recurring:rule-1:2026-12-01',
          amount: 100_000,
          type: 'EXPENSE',
          date: utc('2026-12-01'),
          walletId: 'w1',
        },
      ],
    });
    const service = new RecurringService(
      fake.prisma as unknown as PrismaService,
    );

    const generated = await service.processDue(
      new Date('2026-12-01T12:00:00.000Z'),
    );

    expect(generated).toBe(1);
    expect(fake.state.transactions).toHaveLength(1);
    expect(fake.state.wallets.get('w1')?.balance).toBe(500_000);
    expect(fake.state.occurrences[0].transactionId).toBe('tx-existing');
    expect(fake.state.rules[0].nextOccurrence).toEqual(utc('2027-01-01'));
  });

  it('logs a failing rule and still processes the next one', async () => {
    const fake = makeFakePrisma({
      rules: [
        {
          id: 'rule-bad',
          walletId: 'missing-wallet',
          startDate: utc('2026-12-01'),
          nextOccurrence: utc('2026-12-01'),
        },
        {
          id: 'rule-good',
          startDate: utc('2026-12-01'),
          nextOccurrence: utc('2026-12-01'),
        },
      ],
      wallets: [{ id: 'w1', balance: 500_000 }],
    });
    fake.prisma.transaction.create.mockRejectedValueOnce(
      new Error('db write failed'),
    );
    const service = new RecurringService(
      fake.prisma as unknown as PrismaService,
    );

    await expect(
      service.processDue(new Date('2026-12-01T12:00:00.000Z')),
    ).resolves.toBe(1);
    expect(fake.state.transactions).toHaveLength(1);
  });
});
