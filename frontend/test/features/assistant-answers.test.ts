import {
  ASSISTANT_QUESTIONS,
  ASSISTANT_QUESTION_KEYS,
  buildAssistantAnswer,
  type AssistantSnapshot,
} from '@/features/assistant/answers';
import { translate } from '@/i18n/core';

jest.mock('@/lib/format', () => ({
  formatCurrency: (value: number) => `${value}₫`,
}));

const t = (key: string, params?: Record<string, string | number>) =>
  translate('vi', key, params);

const base: AssistantSnapshot = {
  wallets: [],
  transactions: [],
  budgetSummary: {
    totalBudget: 0,
    totalSpent: 0,
    totalRemaining: 0,
    overallPercentage: 0,
  },
  budgetCount: 0,
  reminders: [],
  hideBalance: false,
  now: new Date(2026, 11, 15, 12),
};

describe('assistant preset questions', () => {
  it('has a translation key for every preset question', () => {
    for (const id of ASSISTANT_QUESTIONS) {
      expect(translate('vi', ASSISTANT_QUESTION_KEYS[id])).not.toBe(
        ASSISTANT_QUESTION_KEYS[id],
      );
      expect(translate('en', ASSISTANT_QUESTION_KEYS[id])).not.toBe(
        ASSISTANT_QUESTION_KEYS[id],
      );
    }
  });

  it('answers total balance from wallets', () => {
    const answer = buildAssistantAnswer(
      'balance',
      {
        ...base,
        wallets: [
          {
            id: 'w1',
            name: 'Tiền mặt',
            balance: 100000,
            type: 'CASH',
            createdAt: '',
            updatedAt: '',
          },
          {
            id: 'w2',
            name: 'Ngân hàng',
            balance: 250000,
            type: 'BANK',
            createdAt: '',
            updatedAt: '',
          },
        ],
      },
      t,
    );

    expect(answer).toContain('350000₫');
    expect(answer).toContain('2 ví');
  });

  it('explains when there are no wallets', () => {
    expect(buildAssistantAnswer('balance', base, t)).toBe(
      'Bạn chưa có ví nào trong Monevo.',
    );
  });

  it('hides every numeric answer while balances are hidden', () => {
    const snapshot: AssistantSnapshot = {
      ...base,
      hideBalance: true,
      wallets: [
        {
          id: 'w1',
          name: 'Tiền mặt',
          balance: 100000,
          type: 'CASH',
          createdAt: '',
          updatedAt: '',
        },
      ],
    };

    for (const id of ASSISTANT_QUESTIONS) {
      const answer = buildAssistantAnswer(id, snapshot, t);
      expect(answer).not.toContain('100000₫');
      expect(answer).toBe(
        'Bạn đang bật ẩn số dư nên mình không đọc số liệu ở đây. Tắt ẩn số dư để xem nhé.',
      );
    }
  });

  it('answers this month spending and ignores other months', () => {
    const answer = buildAssistantAnswer(
      'spending',
      {
        ...base,
        transactions: [
          {
            walletId: 'w1',
            type: 'EXPENSE',
            amount: 120000,
            date: new Date(2026, 11, 10, 12).toISOString(),
          },
          {
            walletId: 'w1',
            type: 'INCOME',
            amount: 500000,
            date: new Date(2026, 11, 5, 12).toISOString(),
          },
          {
            walletId: 'w1',
            type: 'EXPENSE',
            amount: 999000,
            date: new Date(2026, 10, 20, 12).toISOString(),
          },
        ],
      },
      t,
    );

    expect(answer).toContain('120000₫');
    expect(answer).toContain('500000₫');
    expect(answer).not.toContain('999000₫');
  });

  it('answers budget usage from the budget summary', () => {
    const answer = buildAssistantAnswer(
      'budget',
      {
        ...base,
        budgetCount: 2,
        budgetSummary: {
          totalBudget: 1000000,
          totalSpent: 250000,
          totalRemaining: 750000,
          overallPercentage: 25,
        },
      },
      t,
    );

    expect(answer).toContain('250000₫');
    expect(answer).toContain('1000000₫');
    expect(answer).toContain('(25%)');
  });

  it('explains when no budget is set', () => {
    expect(buildAssistantAnswer('budget', base, t)).toBe(
      'Bạn chưa đặt ngân sách cho tháng này.',
    );
  });

  it('answers the nearest unpaid bill', () => {
    const answer = buildAssistantAnswer(
      'bills',
      {
        ...base,
        reminders: [
          {
            id: 'r1',
            title: 'Tiền điện',
            amount: 500000,
            dueDate: 20,
            frequency: 'MONTHLY',
            isPaidThisMonth: false,
            daysUntilDue: 2,
            status: 'DUE_SOON',
          },
          {
            id: 'r2',
            title: 'Internet',
            amount: 200000,
            dueDate: 25,
            frequency: 'MONTHLY',
            isPaidThisMonth: false,
            daysUntilDue: 5,
            status: 'UPCOMING',
          },
          {
            id: 'r3',
            title: 'Nước',
            amount: 100000,
            dueDate: 1,
            frequency: 'MONTHLY',
            isPaidThisMonth: true,
            daysUntilDue: 0,
            status: 'PAID',
          },
        ],
      },
      t,
    );

    expect(answer).toContain('2 hóa đơn');
    expect(answer).toContain('Tiền điện');
    expect(answer).toContain('500000₫');
    expect(answer).toContain('ngày 20');
  });

  it('explains when there are no unpaid bills', () => {
    expect(buildAssistantAnswer('bills', base, t)).toBe(
      'Bạn không có hóa đơn nào chưa thanh toán.',
    );
  });
});
