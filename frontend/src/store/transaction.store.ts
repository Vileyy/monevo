import { create } from 'zustand';
import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/auth.store';
import { useCategoryStore } from '@/store/category.store';
import { useWalletStore } from '@/store/wallet.store';
import { isRetryableFailure, pendingQueue } from '@/lib/offline/queue';
import {
  discardQueuedTransaction,
  enqueueOfflineTransaction,
  getQueuedTransactions,
} from '@/lib/offline/sync';
import { loadCachedList, saveCachedList } from '@/lib/offline/store-cache';
import type { ReceiptUploadFile } from '@/features/transactions/utils/receipt-image';
import type {
  CreateTransactionBody,
  Paginated,
  TransactionPageMeta,
  TransactionSummary,
  UpdateTransactionBody,
} from '@/types/api';

export type Transaction = {
  id: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE' | string;
  note: string | null;
  date: string;
  walletId: string;
  categoryId: string;
  wallet?: { id: string; name: string; type: string };
  category?: { id: string; name: string; icon: string | null };
  /** True while the row only exists in the offline queue. */
  pending?: boolean;
  /** Receipt image is stored server-side and fetched with the auth token. */
  hasReceipt?: boolean;
  /** Idempotency key of the queued row (also the server's dedupe key). */
  clientId?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TransactionQueryParams = {
  walletId?: string;
  categoryId?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  sortBy?: 'date' | 'amount';
  sortOrder?: 'asc' | 'desc';
};

export const TRANSACTION_PAGE_SIZE = 20;

type TransactionState = {
  transactions: Transaction[];
  isLoading: boolean;
  hasFetched: boolean;
  pageMeta: TransactionPageMeta | null;
  summary: TransactionSummary | null;
  isLoadingMore: boolean;
  lastPageQuery: TransactionQueryParams | null;
  reset: () => void;
  fetchTransactions: (query?: TransactionQueryParams) => Promise<void>;
  fetchTransactionsPage: (
    query?: TransactionQueryParams,
    options?: { append?: boolean },
  ) => Promise<void>;
  loadMoreTransactions: () => Promise<void>;
  fetchTransactionSummary: (query?: TransactionQueryParams) => Promise<void>;
  createTransaction: (payload: CreateTransactionBody) => Promise<Transaction>;
  updateTransaction: (
    id: string,
    payload: UpdateTransactionBody,
  ) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
  attachReceipt: (id: string, file: ReceiptUploadFile) => Promise<Transaction>;
};

let transactionsRequest: Promise<void> | null = null;

/** Optimistic rows for queued offline transactions, newest first. */
function pendingRows(): Transaction[] {
  const categories = useCategoryStore.getState().categories;
  const wallets = useWalletStore.getState().wallets;

  return pendingQueue(getQueuedTransactions()).map(
    (item) =>
      ({
        id: `offline:${item.clientId}`,
        amount: item.payload.amount,
        type: item.payload.type,
        note: item.payload.note ?? null,
        date: item.payload.date ?? item.queuedAt,
        walletId: item.payload.walletId,
        categoryId: item.payload.categoryId,
        wallet: wallets.find((wallet) => wallet.id === item.payload.walletId),
        category: categories.find(
          (category) => category.id === item.payload.categoryId,
        ),
        pending: true,
        clientId: item.clientId,
      }) as Transaction,
  );
}

/** Server rows never contain pending ones, so merging is just a prepend. */
function withPending(rows: Transaction[]): Transaction[] {
  return [...pendingRows(), ...rows.filter((row) => !row.pending)];
}

function looksOffline(error: unknown): boolean {
  return isRetryableFailure(error);
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  isLoading: false,
  hasFetched: false,
  pageMeta: null,
  summary: null,
  isLoadingMore: false,
  lastPageQuery: null,

  fetchTransactions: (query) => {
    const token = useAuthStore.getState().token;
    if (!token) return Promise.resolve();
    if (transactionsRequest) return transactionsRequest;

    transactionsRequest = (async () => {
      set({ isLoading: true });
      try {
        const response = await apiClient.get<Transaction[]>('/transactions', {
          params: query,
        });
        // Ignore a late response from a session that already signed out.
        if (useAuthStore.getState().token === token) {
          set({
            transactions: withPending(response.data),
            hasFetched: true,
          });
          void saveCachedList('transactions', response.data);
        }
      } catch (error: any) {
        if (error?.response?.status !== 401) {
          console.error('Failed to fetch transactions:', error);
        }
        // Cold start without a network: show the last known list.
        if (looksOffline(error) && get().transactions.length === 0) {
          const cached = await loadCachedList<Transaction>('transactions');
          if (cached) set({ transactions: cached });
        }
        set({
          transactions: withPending(get().transactions),
          hasFetched: true,
        });
      } finally {
        set({ isLoading: false });
        transactionsRequest = null;
      }
    })();

    return transactionsRequest;
  },

  fetchTransactionsPage: async (query = {}, { append = false } = {}) => {
    if (!useAuthStore.getState().token) return;

    set({ isLoading: !append, isLoadingMore: append });
    try {
      const page = append ? (get().pageMeta?.page ?? 1) + 1 : 1;
      const response = await apiClient.get<Paginated<Transaction>>(
        '/transactions',
        { params: { ...query, page, limit: TRANSACTION_PAGE_SIZE } },
      );
      const { data, meta } = response.data;
      if (!append) void saveCachedList('transactions', data);
      set({
        transactions: append
          ? [...get().transactions, ...data]
          : withPending(data),
        pageMeta: meta,
        lastPageQuery: query,
        hasFetched: true,
      });
    } catch (error: any) {
      if (error?.response?.status !== 401) {
        console.error('Failed to fetch transactions page:', error);
      }
      if (!append) set({ hasFetched: true });
    } finally {
      set({ isLoading: false, isLoadingMore: false });
    }
  },

  loadMoreTransactions: async () => {
    const { pageMeta, isLoading, isLoadingMore, lastPageQuery } = get();
    if (!pageMeta?.hasMore || isLoading || isLoadingMore) return;
    await get().fetchTransactionsPage(lastPageQuery ?? {}, { append: true });
  },

  fetchTransactionSummary: async (query = {}) => {
    if (!useAuthStore.getState().token) return;

    try {
      const response = await apiClient.get<TransactionSummary>(
        '/transactions/summary',
        { params: query },
      );
      set({ summary: response.data });
    } catch (error: any) {
      if (error?.response?.status !== 401) {
        console.error('Failed to fetch transaction summary:', error);
      }
    }
  },

  createTransaction: async (payload) => {
    try {
      const response = await apiClient.post<Transaction>(
        '/transactions',
        payload,
      );
      set({
        transactions: [
          response.data,
          ...get().transactions.filter((row) => !row.pending),
          ...pendingRows(),
        ],
      });
      return response.data;
    } catch (error) {
      // Only a network failure means "offline": a 4xx is a real rejection.
      if (!looksOffline(error)) throw error;

      const queued = await enqueueOfflineTransaction(payload);
      const optimistic: Transaction = {
        id: `offline:${queued.clientId}`,
        amount: payload.amount,
        type: payload.type,
        note: payload.note ?? null,
        date: payload.date ?? queued.queuedAt,
        walletId: payload.walletId,
        categoryId: payload.categoryId,
        wallet: useWalletStore
          .getState()
          .wallets.find((wallet) => wallet.id === payload.walletId),
        category: useCategoryStore
          .getState()
          .categories.find((category) => category.id === payload.categoryId),
        pending: true,
        clientId: queued.clientId,
      };
      set({ transactions: [optimistic, ...get().transactions] });
      return optimistic;
    }
  },

  updateTransaction: async (id, payload) => {
    const response = await apiClient.patch<Transaction>(
      `/transactions/${id}`,
      payload,
    );
    set({
      transactions: get().transactions.map((t) =>
        t.id === id ? response.data : t,
      ),
    });
    return response.data;
  },

  deleteTransaction: async (id) => {
    // A row that never reached the API is removed from the queue instead.
    if (id.startsWith('offline:')) {
      await discardQueuedTransaction(id.slice('offline:'.length));
      set({
        transactions: get().transactions.filter((t) => t.id !== id),
      });
      return;
    }

    await apiClient.delete(`/transactions/${id}`);
    set({
      transactions: get().transactions.filter((t) => t.id !== id),
    });
  },

  attachReceipt: async (id, file) => {
    const form = new FormData();
    form.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);
    const response = await apiClient.post<Transaction>(
      `/transactions/${id}/receipt`,
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        // A phone photo on mobile data can outlast the default 10s budget.
        timeout: 60000,
      },
    );
    set({
      transactions: get().transactions.map((t) =>
        t.id === id ? response.data : t,
      ),
    });
    return response.data;
  },

  // Drop cached rows and paging state so the next sign-in starts clean.
  reset: () => {
    transactionsRequest = null;
    set({
      transactions: [],
      isLoading: false,
      hasFetched: false,
      pageMeta: null,
      summary: null,
      isLoadingMore: false,
      lastPageQuery: null,
    });
  },
}));
