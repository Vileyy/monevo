import { formatCurrency } from '@/lib/format';
import { computeMonthlyFlows } from '@/features/wallets/utils/wallet-carousel';
import type { TranslationParams } from '@/i18n/types';
import type { Wallet } from '@/store/wallet.store';
import type { BudgetSummary } from '@/store/budget.store';
import type { ReminderItem } from '@/store/reminder.store';

export const ASSISTANT_QUESTIONS = [
  'balance',
  'spending',
  'budget',
  'bills',
] as const;

export type AssistantQuestionId = (typeof ASSISTANT_QUESTIONS)[number];

/** Server-computed monthly report question, answered with AI + a chart. */
export const ASSISTANT_REPORT_ID = 'report' as const;

export type AssistantChipId = AssistantQuestionId | typeof ASSISTANT_REPORT_ID;

export const ASSISTANT_QUESTION_KEYS: Record<AssistantQuestionId, string> = {
  balance: 'assistant.q.balance',
  spending: 'assistant.q.spending',
  budget: 'assistant.q.budget',
  bills: 'assistant.q.bills',
};

export const ASSISTANT_REPORT_KEY = 'assistant.q.report';

export interface AssistantSnapshot {
  wallets: Wallet[];
  transactions: {
    walletId: string;
    type: string;
    amount: number;
    date: string;
  }[];
  budgetSummary: BudgetSummary;
  budgetCount: number;
  reminders: ReminderItem[];
  hideBalance: boolean;
  now?: Date;
}

type Translate = (key: string, params?: TranslationParams) => string;

export function buildAssistantAnswer(
  id: AssistantQuestionId,
  snapshot: AssistantSnapshot,
  t: Translate,
): string {
  if (snapshot.hideBalance) {
    return t('assistant.answer.hidden');
  }

  switch (id) {
    case 'balance': {
      if (snapshot.wallets.length === 0) {
        return t('assistant.answer.balanceEmpty');
      }
      const total = snapshot.wallets.reduce(
        (sum, wallet) => sum + (Number(wallet.balance) || 0),
        0,
      );
      return t('assistant.answer.balance', {
        amount: formatCurrency(total),
        count: snapshot.wallets.length,
      });
    }
    case 'spending': {
      const { all } = computeMonthlyFlows(
        snapshot.transactions,
        snapshot.now ?? new Date(),
      );
      return t('assistant.answer.spending', {
        expense: formatCurrency(all.expense),
        income: formatCurrency(all.income),
      });
    }
    case 'budget': {
      if (
        snapshot.budgetCount === 0 ||
        snapshot.budgetSummary.totalBudget <= 0
      ) {
        return t('assistant.answer.budgetEmpty');
      }
      return t('assistant.answer.budget', {
        spent: formatCurrency(snapshot.budgetSummary.totalSpent),
        budget: formatCurrency(snapshot.budgetSummary.totalBudget),
        percent: Math.round(snapshot.budgetSummary.overallPercentage),
      });
    }
    case 'bills': {
      const unpaid = snapshot.reminders.filter(
        (reminder) => !reminder.isPaidThisMonth && reminder.status !== 'PAID',
      );
      if (unpaid.length === 0) {
        return t('assistant.answer.billsEmpty');
      }
      const next = [...unpaid].sort(
        (a, b) => a.daysUntilDue - b.daysUntilDue,
      )[0];
      return t('assistant.answer.bills', {
        count: unpaid.length,
        title: next.title,
        amount: formatCurrency(next.amount),
        day: next.dueDate,
      });
    }
  }
}
