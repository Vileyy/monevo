import { apiClient } from '@/services/api/client';
import { useAuthStore } from '@/store/auth.store';
import { useCategoryStore } from '@/store/category.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useWalletStore } from '@/store/wallet.store';
import {
  createMemoryStorage,
  loadSnapshot,
  saveSnapshot,
} from '@/lib/offline/cache';
import {
  enqueueTransaction,
  newClientId,
  replayQueue,
  toOfflineTransactionRow,
  type QueuedTransaction,
} from '@/lib/offline/queue';
import {
  flushOfflineQueue,
  getQueuedTransactions,
  hydrateOfflineQueue,
  resetOfflineQueue,
} from '@/lib/offline/sync';
import { useMemoryOfflineStorage } from '@/lib/offline/storage';

jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockedApi = apiClient as unknown as {
  get: jest.Mock;
  post: jest.Mock;
  patch: jest.Mock;
  delete: jest.Mock;
};

const payload = {
  amount: 50000,
  type: 'EXPENSE' as const,
  walletId: 'w1',
  categoryId: 'c1',
  note: 'Cà phê',
};

describe('offline queue', () => {
  it('generates distinct client ids', () => {
    expect(newClientId(1, 0.1)).not.toBe(newClientId(1, 0.2));
    expect(newClientId(1, 0.1)).toMatch(/^offline-/);
  });

  it('queues an item once', () => {
    const first = enqueueTransaction([], payload, { clientId: 'x1' });
    const second = enqueueTransaction(first, payload, { clientId: 'x1' });

    expect(first).toHaveLength(1);
    expect(second).toHaveLength(1);
    expect(first[0].status).toBe('pending');
  });

  it('sends the clientId on replay and clears synced rows', async () => {
    const queue = enqueueTransaction([], payload, { clientId: 'x1' });
    const create = jest.fn().mockResolvedValue({ id: 't1' });

    const result = await replayQueue(queue, { create });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'x1', amount: 50000 }),
    );
    expect(result.synced).toBe(1);
    expect(result.queue).toHaveLength(0);
    expect(result.steps[0].kind).toBe('synced');
  });

  it('keeps rows and stops on a network failure', async () => {
    const queue = enqueueTransaction(
      enqueueTransaction([], payload, { clientId: 'x1' }),
      payload,
      { clientId: 'x2' },
    );
    const create = jest.fn().mockRejectedValue({ code: 'ERR_NETWORK' });

    const result = await replayQueue(queue, { create });

    expect(create).toHaveBeenCalledTimes(1);
    expect(result.queue).toHaveLength(2);
    expect(result.queue[0]).toEqual(
      expect.objectContaining({ clientId: 'x1', attempts: 1 }),
    );
    expect(result.steps[0].kind).toBe('retry');
  });

  it('drops a row the server rejects (4xx wins)', async () => {
    const queue = enqueueTransaction([], payload, { clientId: 'x1' });
    const create = jest
      .fn()
      .mockRejectedValue({ response: { status: 400, data: {} } });
    const log = jest.fn();

    const result = await replayQueue(queue, { create, log });

    expect(result.queue).toHaveLength(0);
    expect(result.steps[0].kind).toBe('dropped');
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('[offline] dropped x1'),
    );
  });

  it('stops retrying after the attempt limit and keeps the row as failed', async () => {
    const queue = enqueueTransaction([], payload, { clientId: 'x1' });
    const create = jest.fn().mockRejectedValue(new Error('Network Error'));

    const result = await replayQueue(queue, { create }, { maxAttempts: 1 });

    expect(result.queue).toHaveLength(1);
    expect(result.queue[0].status).toBe('failed');
    expect(result.steps[0].kind).toBe('dropped');
  });

  it('skips rows that already gave up', async () => {
    const queue: QueuedTransaction[] = [
      {
        clientId: 'x1',
        payload,
        queuedAt: '2026-01-01T00:00:00.000Z',
        attempts: 5,
        status: 'failed',
      },
    ];
    const create = jest.fn();

    const result = await replayQueue(queue, { create });

    expect(create).not.toHaveBeenCalled();
    expect(result.queue).toHaveLength(1);
  });

  it('builds a pending row that the list can render', () => {
    const [item] = enqueueTransaction([], payload, { clientId: 'x1' });
    const row = toOfflineTransactionRow(item, {
      category: { id: 'c1', name: 'Coffee', icon: 'cafe' },
    });

    expect(row.id).toBe('offline:x1');
    expect(row.pending).toBe(true);
    expect(row.category?.name).toBe('Coffee');
  });
});

describe('offline cache', () => {
  it('round-trips a snapshot', async () => {
    const storage = createMemoryStorage();
    await saveSnapshot(storage, 'u1', 'wallets', [{ id: 'w1' }]);

    const snapshot = await loadSnapshot<{ id: string }>(
      storage,
      'u1',
      'wallets',
    );

    expect(snapshot?.items).toEqual([{ id: 'w1' }]);
    expect(snapshot?.savedAt).toBeTruthy();
  });

  it('ignores a corrupt file', async () => {
    const storage = createMemoryStorage();
    await storage.write('monevo-cache-u1-transactions.json', '{oops');

    await expect(
      loadSnapshot(storage, 'u1', 'transactions'),
    ).resolves.toBeNull();
  });

  it('returns null for another user', async () => {
    const storage = createMemoryStorage();
    await saveSnapshot(storage, 'u1', 'wallets', [{ id: 'w1' }]);

    await expect(loadSnapshot(storage, 'u2', 'wallets')).resolves.toBeNull();
  });
});

describe('transaction store offline behaviour', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetOfflineQueue();
    useMemoryOfflineStorage();
    useAuthStore.setState({ token: 'jwt', user: { id: 'u1', email: 'a@b.c' } });
    useWalletStore.setState({
      wallets: [
        {
          id: 'w1',
          name: 'Cash',
          balance: 100000,
          type: 'CASH',
          createdAt: '',
          updatedAt: '',
        },
      ],
      hasFetched: true,
    });
    useCategoryStore.setState({
      categories: [
        {
          id: 'c1',
          name: 'Coffee',
          type: 'EXPENSE',
          icon: 'cafe',
          isSystem: false,
          isArchived: false,
          createdAt: '',
          updatedAt: '',
        },
      ],
      hasFetched: true,
    });
    useTransactionStore.setState({
      transactions: [],
      isLoading: false,
      hasFetched: false,
      pageMeta: null,
      summary: null,
      isLoadingMore: false,
      lastPageQuery: null,
    });
  });

  it('queues a transaction and shows it as pending when offline', async () => {
    mockedApi.post.mockRejectedValue({ code: 'ERR_NETWORK' });

    const created = await useTransactionStore
      .getState()
      .createTransaction(payload);

    expect(created.pending).toBe(true);
    expect(useTransactionStore.getState().transactions[0].pending).toBe(true);
    expect(getQueuedTransactions()).toHaveLength(1);
  });

  it('rethrows a validation rejection instead of queueing it', async () => {
    mockedApi.post.mockRejectedValue({ response: { status: 400 } });

    await expect(
      useTransactionStore.getState().createTransaction(payload),
    ).rejects.toBeDefined();
    expect(getQueuedTransactions()).toHaveLength(0);
  });

  it('hydrates the last snapshot when the fetch fails offline', async () => {
    const storage = useMemoryOfflineStorage();
    await saveSnapshot(storage, 'u1', 'transactions', [
      {
        id: 't1',
        amount: 1,
        type: 'EXPENSE',
        walletId: 'w1',
        categoryId: 'c1',
      },
    ]);
    mockedApi.get.mockRejectedValue({ code: 'ERR_NETWORK' });

    await useTransactionStore.getState().fetchTransactions();

    expect(useTransactionStore.getState().transactions).toEqual([
      expect.objectContaining({ id: 't1' }),
    ]);
  });

  it('deletes a pending row locally without calling the API', async () => {
    mockedApi.post.mockRejectedValue({ code: 'ERR_NETWORK' });
    const created = await useTransactionStore
      .getState()
      .createTransaction(payload);

    await useTransactionStore.getState().deleteTransaction(created.id);

    expect(mockedApi.delete).not.toHaveBeenCalled();
    expect(useTransactionStore.getState().transactions).toHaveLength(0);
    expect(getQueuedTransactions()).toHaveLength(0);
  });

  it('flushes the queue and reuses the stored clientId', async () => {
    mockedApi.post.mockRejectedValueOnce({ code: 'ERR_NETWORK' });
    await useTransactionStore.getState().createTransaction(payload);

    mockedApi.post.mockResolvedValue({ data: { id: 't1' } });
    const synced = await flushOfflineQueue();

    expect(synced).toBe(1);
    expect(mockedApi.post).toHaveBeenLastCalledWith(
      '/transactions',
      expect.objectContaining({ clientId: expect.any(String) }),
    );
    expect(getQueuedTransactions()).toHaveLength(0);
  });

  it('persists the queue and hydrates it again', async () => {
    mockedApi.post.mockRejectedValue({ code: 'ERR_NETWORK' });
    await useTransactionStore.getState().createTransaction(payload);
    const queued = getQueuedTransactions();

    resetOfflineQueue();
    expect(getQueuedTransactions()).toHaveLength(0);

    await hydrateOfflineQueue();

    expect(getQueuedTransactions()).toEqual(queued);
  });
});
