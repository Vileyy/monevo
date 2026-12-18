import { apiClient } from '@/services/api/client';
import { useTransactionStore } from '@/store/transaction.store';

jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('@/store/auth.store', () => ({
  useAuthStore: {
    getState: jest.fn(() => ({ token: 'test-token' })),
  },
}));

const baseState = {
  transactions: [],
  isLoading: false,
  hasFetched: false,
  pageMeta: null,
  summary: null,
  isLoadingMore: false,
  lastPageQuery: null,
};

describe('transaction.store.attachReceipt', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useTransactionStore.setState({
      ...baseState,
      transactions: [
        {
          id: 't1',
          amount: 100,
          type: 'EXPENSE',
          note: null,
          date: '2026-12-18T00:00:00.000Z',
          walletId: 'w1',
          categoryId: 'c1',
          hasReceipt: false,
        },
      ],
    });
  });

  it('uploads multipart form data and marks the row as having a receipt', async () => {
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: { id: 't1', hasReceipt: true },
    });

    const result = await useTransactionStore.getState().attachReceipt('t1', {
      uri: 'file:///tmp/receipt.jpg',
      name: 'receipt.jpg',
      type: 'image/jpeg',
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/transactions/t1/receipt',
      expect.any(FormData),
      {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      },
    );
    expect(result).toEqual({ id: 't1', hasReceipt: true });
    expect(useTransactionStore.getState().transactions[0].hasReceipt).toBe(
      true,
    );
  });

  it('leaves the row untouched when the upload fails', async () => {
    (apiClient.post as jest.Mock).mockRejectedValue(new Error('network down'));

    await expect(
      useTransactionStore.getState().attachReceipt('t1', {
        uri: 'file:///tmp/receipt.jpg',
        name: 'receipt.jpg',
        type: 'image/jpeg',
      }),
    ).rejects.toThrow('network down');
    expect(useTransactionStore.getState().transactions[0].hasReceipt).toBe(
      false,
    );
  });
});
