import { useBankSyncStore } from '@/store/bank-sync.store';
import { useBankSyncGateStore } from '@/store/bank-sync-gate.store';
import { useBudgetStore } from '@/store/budget.store';
import { useCategoryStore } from '@/store/category.store';
import { useReminderStore } from '@/store/reminder.store';
import { useRecurringStore } from '@/store/recurring.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';
import { resetOfflineQueue } from '@/lib/offline/sync';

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
  useRecurringStore.getState().reset();
  useBankSyncStore.getState().reset();
  useBankSyncGateStore.getState().reset();
  // Only the in-memory queue: the per-user file stays so the same account can
  // resume its pending rows after signing back in.
  resetOfflineQueue();
}
