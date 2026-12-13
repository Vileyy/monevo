import { useBankSyncStore } from '@/store/bank-sync.store';
import { saveStorage } from '@/lib/persistent-storage';

jest.mock('@/lib/persistent-storage', () => ({
  getStorage: jest.fn().mockResolvedValue(null),
  saveStorage: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn().mockResolvedValue('id'),
  setNotificationHandler: jest.fn(),
}));

jest.mock('@/lib/haptics', () => ({
  hapticFeedback: {
    warning: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
    light: jest.fn(),
  },
}));

jest.mock('@/store/wallet.store', () => ({
  useWalletStore: {
    getState: () => ({
      wallets: [],
      fetchWallets: jest.fn(),
      createWallet: jest.fn(),
    }),
  },
}));

jest.mock('@/store/category.store', () => ({
  useCategoryStore: {
    getState: () => ({
      categories: [],
      fetchCategories: jest.fn(),
      createCategory: jest.fn(),
    }),
  },
}));

jest.mock('@/store/transaction.store', () => ({
  useTransactionStore: {
    getState: () => ({
      createTransaction: jest.fn(),
      fetchTransactions: jest.fn(),
    }),
  },
}));

describe('bank sync consent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useBankSyncStore.setState({
      isEnabled: true,
      hasConsent: false,
      autoSave: true,
      pendingTransactions: [
        {
          id: 'p1',
          bankCode: 'MB',
          bankName: 'MB Bank',
          amount: 1000,
          type: 'EXPENSE',
          note: 'test',
          rawText: 'test',
          suggestedCategoryName: 'Ăn uống',
          targetWalletId: 'w1',
          targetCategoryId: 'c1',
          timestamp: '2026-12-13T00:00:00.000Z',
          createdAt: '2026-12-13T00:00:00.000Z',
        },
      ],
      isHydrated: true,
    });
  });

  it('refuses to enable syncing before consent is recorded', () => {
    useBankSyncStore.getState().setEnabled(true);

    expect(useBankSyncStore.getState().isEnabled).toBe(true); // unchanged seed
    expect(useBankSyncStore.getState().hasConsent).toBe(false);
    expect(saveStorage).not.toHaveBeenCalledWith(
      'monevo_bank_sync_enabled',
      'true',
    );
  });

  it('records consent and persists it', () => {
    useBankSyncStore.getState().acceptConsent();

    expect(useBankSyncStore.getState().hasConsent).toBe(true);
    expect(saveStorage).toHaveBeenCalledWith(
      'monevo_bank_sync_consent',
      'true',
    );
  });

  it('stops syncing without consent', async () => {
    useBankSyncStore.setState({ isEnabled: true, hasConsent: false });

    const result = await useBankSyncStore.getState().processNotification({
      title: 'MB Bank',
      text: 'TK 123 -1000 VND',
      packageName: 'com.mbmobile',
      timestamp: Date.now(),
    });

    expect(result).toBeNull();
  });

  it('withdrawing consent disables syncing and clears pending items', () => {
    useBankSyncStore.setState({ hasConsent: true, isEnabled: true });

    useBankSyncStore.getState().withdrawConsent();

    const state = useBankSyncStore.getState();
    expect(state.hasConsent).toBe(false);
    expect(state.isEnabled).toBe(false);
    expect(state.pendingTransactions).toEqual([]);
    expect(saveStorage).toHaveBeenCalledWith(
      'monevo_bank_sync_consent',
      'false',
    );
    expect(saveStorage).toHaveBeenCalledWith('monevo_bank_sync_pending', '[]');
  });

  it('restores consent from storage', async () => {
    const { getStorage } = jest.requireMock('@/lib/persistent-storage') as {
      getStorage: jest.Mock;
    };
    getStorage.mockImplementation((key: string) =>
      Promise.resolve(key === 'monevo_bank_sync_consent' ? 'true' : null),
    );

    await useBankSyncStore.getState().restoreBankSyncSettings();

    expect(useBankSyncStore.getState().hasConsent).toBe(true);
  });
});
