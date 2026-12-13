import { create } from 'zustand';
import { apiClient } from '@/services/api/client';
import {
  BANK_SYNC_BUILD_ENABLED,
  resolveBankSyncAvailability,
} from '@/lib/bank-sync-gate';

interface BankSyncGateState {
  serverEnabled: boolean | null;
  isFetched: boolean;
  refresh: () => Promise<void>;
  reset: () => void;
}

/** Remote half of the bank-sync switch; fails closed when the API is unreachable. */
export const useBankSyncGateStore = create<BankSyncGateState>((set) => ({
  serverEnabled: null,
  isFetched: false,

  refresh: async () => {
    try {
      const response = await apiClient.get('/app/version', { timeout: 8000 });
      const payload = response.data as { bankSyncEnabled?: unknown } | null;
      set({
        serverEnabled: payload?.bankSyncEnabled === true,
        isFetched: true,
      });
    } catch {
      set({ serverEnabled: false, isFetched: true });
    }
  },

  reset: () => set({ serverEnabled: null, isFetched: false }),
}));

export function isBankSyncAvailable(
  serverEnabled: boolean | null | undefined,
): boolean {
  return resolveBankSyncAvailability({
    buildEnabled: BANK_SYNC_BUILD_ENABLED,
    serverEnabled: serverEnabled === true,
  });
}

export function useBankSyncAvailable(): boolean {
  return useBankSyncGateStore((state) =>
    isBankSyncAvailable(state.serverEnabled),
  );
}
