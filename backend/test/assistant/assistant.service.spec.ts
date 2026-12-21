import { BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { AssistantService } from '../../src/assistant/assistant.service';
import { PrismaService } from '../../src/prisma/prisma.service';

function configWith(values: Record<string, string | undefined>) {
  return {
    provide: ConfigService,
    useValue: {
      get: jest.fn((key: string) => values[key]),
    },
  };
}

const ROWS = [
  {
    amount: { toString: () => '400000' },
    type: 'EXPENSE',
    date: new Date('2026-11-05T12:00:00.000Z'),
    categoryId: 'c-food',
    category: { name: 'Food', icon: 'utensils' },
  },
  {
    amount: { toString: () => '5000000' },
    type: 'INCOME',
    date: new Date('2026-12-02T12:00:00.000Z'),
    categoryId: 'c-salary',
    category: { name: 'Salary', icon: 'wallet' },
  },
  {
    amount: { toString: () => '500000' },
    type: 'EXPENSE',
    date: new Date('2026-12-05T12:00:00.000Z'),
    categoryId: 'c-food',
    category: { name: 'Food', icon: 'utensils' },
  },
];

function aiResponse(content: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve({ choices: [{ message: { content } }] }),
  } as Response;
}

describe('AssistantService', () => {
  let service: AssistantService;
  let findMany: jest.Mock;
  let configValues: Record<string, string | undefined>;

  async function createService() {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssistantService,
        {
          provide: PrismaService,
          useValue: { transaction: { findMany } },
        },
        configWith(configValues),
      ],
    }).compile();
    service = module.get<AssistantService>(AssistantService);
  }

  beforeEach(async () => {
    findMany = jest.fn().mockResolvedValue(ROWS);
    configValues = {};
    await createService();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('scopes the query to the signed-in user and the report window', async () => {
    const result = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });

    expect(findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        date: {
          gte: new Date('2026-11-01T00:00:00.000Z'),
          lt: new Date('2027-01-01T00:00:00.000Z'),
        },
      },
      select: {
        amount: true,
        type: true,
        date: true,
        categoryId: true,
        category: { select: { name: true, icon: true } },
      },
    });
    expect(result.totalIncome).toBe(5_000_000);
    expect(result.totalExpense).toBe(500_000);
    expect(result.expenseChange).toBe(100_000);
    expect(result.expenseChangePercent).toBe(25);
    expect(result.aiGenerated).toBe(false);
    expect(result.answer).toBe(result.summary);
  });

  it('defaults to the current UTC month and rejects a malformed month', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-21T10:00:00.000Z'));
    try {
      await service.getMonthlyReport('user-1', { locale: 'en' });
      expect(findMany).toHaveBeenCalledWith({
        where: {
          userId: 'user-1',
          date: {
            gte: new Date('2026-11-01T00:00:00.000Z'),
            lt: new Date('2027-01-01T00:00:00.000Z'),
          },
        },
        select: {
          amount: true,
          type: true,
          date: true,
          categoryId: true,
          category: { select: { name: true, icon: true } },
        },
      });
    } finally {
      jest.useRealTimers();
    }

    findMany.mockClear();
    await expect(
      service.getMonthlyReport('user-1', { month: '2026-13', locale: 'en' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('returns a localized deterministic summary when AI is not configured', async () => {
    const vi = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'vi',
    });
    expect(vi.aiGenerated).toBe(false);
    expect(vi.answer).toContain('Tháng 12/2026 bạn thu 5.000.000 ₫');
    expect(vi.answer).toContain('Chi tiêu tăng 100.000 ₫ (25%)');

    const en = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
      currency: 'USD',
      rate: 0.00004,
    });
    expect(en.totalIncome).toBe(5_000_000);
    expect(en.answer).toContain('$200.00');
    expect(en.answer).toContain('Spending is up $4.00 (25%)');
  });

  it('uses AI phrasing with provider/model/key from env on success', async () => {
    configValues = {
      AI_API_KEY: 'secret-key-123',
      AI_BASE_URL: 'https://ai.example.test/v1/',
      AI_MODEL: 'custom-model',
    };
    await createService();
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        aiResponse(
          'In December you received 5.000.000 ₫ and spent 500.000 ₫, up from 400.000 ₫ last month. Most went to Food (500.000 ₫).',
        ),
      );

    const result = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });

    expect(result.aiGenerated).toBe(true);
    expect(result.answer).toContain('In December you received');
    expect(result.summary).toContain('In 12/2026 you received');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://ai.example.test/v1/chat/completions');
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: 'Bearer secret-key-123',
    });
    const body = JSON.parse(
      typeof init.body === 'string' ? init.body : '{}',
    ) as {
      model: string;
      messages: { role: string; content: string }[];
    };
    expect(body.model).toBe('custom-model');
    expect(body.messages[1].content).toContain('totalExpense');
    expect(body.messages[1].content).toContain('Food');
  });

  it('falls back to the summary on provider error without leaking the key', async () => {
    configValues = { AI_API_KEY: 'secret-key-123' };
    await createService();
    const warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse(null, false, 502));

    const result = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });

    expect(result.aiGenerated).toBe(false);
    expect(result.answer).toBe(result.summary);
    const logged = warnSpy.mock.calls.map((call) => String(call[0])).join(' ');
    expect(logged).toContain('http_502');
    expect(logged).not.toContain('secret-key-123');
  });

  it('falls back on timeout and network failures', async () => {
    configValues = { AI_API_KEY: 'secret-key-123' };
    await createService();

    const timeout = new Error('aborted');
    timeout.name = 'TimeoutError';
    jest.spyOn(global, 'fetch').mockRejectedValue(timeout);
    const timedOut = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });
    expect(timedOut.aiGenerated).toBe(false);
    expect(timedOut.answer).toBe(timedOut.summary);

    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('socket closed'));
    const offline = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });
    expect(offline.aiGenerated).toBe(false);
    expect(offline.answer).toBe(offline.summary);
  });

  it('rejects an AI phrasing that invents figures or has no usable content', async () => {
    configValues = { AI_API_KEY: 'secret-key-123' };
    await createService();

    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        aiResponse('This month you earned 999.999.999 ₫ and spent nothing.'),
      );
    const ungrounded = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });
    expect(ungrounded.aiGenerated).toBe(false);
    expect(ungrounded.answer).toBe(ungrounded.summary);

    jest.spyOn(global, 'fetch').mockResolvedValue(aiResponse('   '));
    const empty = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });
    expect(empty.aiGenerated).toBe(false);
    expect(empty.answer).toBe(empty.summary);

    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, json: () => 42 } as never);
    const badPayload = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });
    expect(badPayload.aiGenerated).toBe(false);
    expect(badPayload.answer).toBe(badPayload.summary);
  });

  it('handles an empty month without an AI provider', async () => {
    findMany.mockResolvedValue([]);
    const result = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'vi',
    });
    expect(result.isEmpty).toBe(true);
    expect(result.categories).toEqual([]);
    expect(result.answer).toContain('chưa có giao dịch nào');
  });

  it('validates AI config shape defensively', async () => {
    configValues = { AI_API_KEY: '  ', AI_BASE_URL: '   ' };
    await createService();
    const fetchMock = jest.spyOn(global, 'fetch');
    const result = await service.getMonthlyReport('user-1', {
      month: '2026-12',
      locale: 'en',
    });
    expect(result.aiGenerated).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
