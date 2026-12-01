import { useBankSyncStore } from '@/store/bank-sync.store';
import { useBudgetStore } from '@/store/budget.store';
import { useCategoryStore } from '@/store/category.store';
import { useReminderStore } from '@/store/reminder.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';

/**
 * Clears account-scoped caches when a session ends.
 *
 * The auth store only forgets the token, so without this the next person to
 * sign in on the same device sees the previous account's wallets, transactions
 * and reminders until each screen finishes refetching. Guest sign-in makes
 * switching accounts common, so the leak is easy to hit on shared test phones.
 */
export function resetSessionStores(): void {
  useWalletStore.getState().reset();
  useTransactionStore.getState().reset();
  useCategoryStore.getState().reset();
  useBudgetStore.getState().reset();
  useReminderStore.getState().reset();
  useBankSyncStore.getState().reset();
}
