import { create } from 'zustand';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/auth.store';
import { t } from '@/i18n/core';
import { apiErrorMessage } from '@/lib/api-error';
import { syncRecurringNotifications } from '@/lib/notifications';
import type {
  CreateRecurringRuleBody,
  RecurringRule,
  UpdateRecurringRuleBody,
} from '@/types/api';

type RecurringState = {
  rules: RecurringRule[];
  isLoading: boolean;
  hasFetched: boolean;
  error: string | null;
  fetchRules: () => Promise<void>;
  createRule: (data: CreateRecurringRuleBody) => Promise<RecurringRule>;
  updateRule: (
    id: string,
    data: UpdateRecurringRuleBody,
  ) => Promise<RecurringRule>;
  deleteRule: (id: string) => Promise<void>;
  reset: () => void;
};

let rulesRequest: Promise<void> | null = null;

function sortRules(rules: RecurringRule[]): RecurringRule[] {
  return [...rules].sort(
    (a, b) =>
      Number(b.isActive) - Number(a.isActive) ||
      new Date(a.nextOccurrence).getTime() -
        new Date(b.nextOccurrence).getTime(),
  );
}

export const useRecurringStore = create<RecurringState>((set, get) => ({
  rules: [],
  isLoading: false,
  hasFetched: false,
  error: null,

  fetchRules: () => {
    const token = useAuthStore.getState().token;
    if (!token) return Promise.resolve();
    if (rulesRequest) return rulesRequest;

    rulesRequest = (async () => {
      set({ isLoading: true, error: null });
      try {
        const response = await apiClient.get<RecurringRule[]>('/recurring');
        if (useAuthStore.getState().token !== token) return;
        set({
          rules: sortRules(response.data),
          hasFetched: true,
          error: null,
        });
        void syncRecurringNotifications(response.data);
      } catch (error: unknown) {
        if (useAuthStore.getState().token === token) {
          console.error('Failed to fetch recurring rules:', error);
          set({
            hasFetched: true,
            error: apiErrorMessage(error, t('recurring.loadError')),
          });
        }
      } finally {
        set({ isLoading: false });
        rulesRequest = null;
      }
    })();

    return rulesRequest;
  },

  createRule: async (data) => {
    const response = await apiClient.post<RecurringRule>('/recurring', data);
    const rules = sortRules([...get().rules, response.data]);
    set({ rules });
    void syncRecurringNotifications(rules);
    return response.data;
  },

  updateRule: async (id, data) => {
    const response = await apiClient.patch<RecurringRule>(
      `/recurring/${id}`,
      data,
    );
    const rules = sortRules(
      get().rules.map((rule) => (rule.id === id ? response.data : rule)),
    );
    set({ rules });
    void syncRecurringNotifications(rules);
    return response.data;
  },

  deleteRule: async (id) => {
    await apiClient.delete(`/recurring/${id}`);
    const rules = get().rules.filter((rule) => rule.id !== id);
    set({ rules });
    void syncRecurringNotifications(rules);
  },

  reset: () => {
    rulesRequest = null;
    set({ rules: [], isLoading: false, hasFetched: false, error: null });
  },
}));
