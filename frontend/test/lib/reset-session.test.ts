import { resetSessionStores } from '@/lib/reset-session';
import { useBankSyncStore } from '@/store/bank-sync.store';
import { useBudgetStore } from '@/store/budget.store';
import { useCategoryStore } from '@/store/category.store';
import { useReminderStore } from '@/store/reminder.store';
import { useRecurringStore } from '@/store/recurring.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';

jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('resetSessionStores', () => {
  it('clears every account-scoped cache when a session ends', () => {
    const wallet = {
      id: 'w1',
      name: 'Cash',
      balance: 100,
      type: 'CASH',
      createdAt: '',
      updatedAt: '',
    };
    const category = {
      id: 'c1',
      name: 'Food',
      type: 'EXPENSE',
      icon: null,
      isSystem: false,
      isArchived: false,
      createdAt: '',
      updatedAt: '',
    };

    useWalletStore.setState({ wallets: [wallet], hasFetched: true });
    useCategoryStore.setState({ categories: [category], hasFetched: true });
    useTransactionStore.setState({
      transactions: [
        {
          id: 't1',
          amount: 10,
          type: 'EXPENSE',
          note: 'Lunch',
          date: '2026-12-01',
          walletId: 'w1',
          categoryId: 'c1',
          createdAt: '',
          updatedAt: '',
        } as never,
      ],
      hasFetched: true,
    });
    useReminderStore.setState({
      reminders: [{ id: 'r1' } as never],
    });
    useRecurringStore.setState({
      rules: [{ id: 'rec1' } as never],
      hasFetched: true,
    });
    useBudgetStore.setState({
      budgets: [{ id: 'b1' } as never],
      summary: {
        totalBudget: 50,
        totalSpent: 10,
        totalRemaining: 40,
        overallPercentage: 20,
      },
    });
    useBankSyncStore.setState({
      pendingTransactions: [{ id: 'p1' } as never],
    });

    resetSessionStores();

    expect(useWalletStore.getState().wallets).toEqual([]);
    expect(useWalletStore.getState().hasFetched).toBe(false);
    expect(useCategoryStore.getState().categories).toEqual([]);
    expect(useTransactionStore.getState().transactions).toEqual([]);
    expect(useTransactionStore.getState().pageMeta).toBeNull();
    expect(useReminderStore.getState().reminders).toEqual([]);
    expect(useRecurringStore.getState().rules).toEqual([]);
    expect(useRecurringStore.getState().hasFetched).toBe(false);
    expect(useBudgetStore.getState().budgets).toEqual([]);
    expect(useBudgetStore.getState().summary.totalBudget).toBe(0);
    expect(useBankSyncStore.getState().pendingTransactions).toEqual([]);
  });
});
