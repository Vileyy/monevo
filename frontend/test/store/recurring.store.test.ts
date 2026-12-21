jest.mock('@/services/api/client', () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('@/lib/notifications', () => ({
  syncRecurringNotifications: jest.fn().mockResolvedValue(undefined),
}));

import { apiClient } from '@/services/api/client';
import { syncRecurringNotifications } from '@/lib/notifications';
import { useAuthStore } from '@/store/auth.store';
import { useRecurringStore } from '@/store/recurring.store';
import { useSettingsStore } from '@/store/settings.store';
import type { RecurringRule } from '@/types/api';

const getMock = apiClient.get as jest.Mock;
const postMock = apiClient.post as jest.Mock;
const patchMock = apiClient.patch as jest.Mock;
const deleteMock = apiClient.delete as jest.Mock;
const syncMock = syncRecurringNotifications as jest.Mock;

const rule = (overrides: Partial<RecurringRule> = {}): RecurringRule => ({
  id: 'r1',
  walletId: 'w1',
  categoryId: 'c1',
  type: 'EXPENSE',
  amount: 100000,
  note: 'Rent',
  frequency: 'MONTHLY',
  interval: 1,
  startDate: '2026-12-01T00:00:00.000Z',
  nextOccurrence: '2027-01-01T00:00:00.000Z',
  isActive: true,
  reminderLeadDays: 1,
  wallet: { id: 'w1', name: 'Cash', type: 'CASH' },
  category: { id: 'c1', name: 'Housing', icon: 'home' },
  ...overrides,
});

describe('recurring.store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ token: 'token-1' });
    useSettingsStore.setState({ language: 'en' });
    useRecurringStore.getState().reset();
  });

  it('loads rules sorted with active ones first and syncs notifications', async () => {
    const paused = rule({
      id: 'r2',
      isActive: false,
      nextOccurrence: '2026-12-15T00:00:00.000Z',
    });
    const active = rule({ id: 'r1' });
    getMock.mockResolvedValue({ data: [paused, active] });

    await useRecurringStore.getState().fetchRules();

    expect(getMock).toHaveBeenCalledWith('/recurring');
    const state = useRecurringStore.getState();
    expect(state.rules.map((item) => item.id)).toEqual(['r1', 'r2']);
    expect(state.hasFetched).toBe(true);
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(syncMock).toHaveBeenCalledWith([paused, active]);
  });

  it('surfaces an error when loading fails', async () => {
    getMock.mockRejectedValue(new Error('boom'));
    await useRecurringStore.getState().fetchRules();
    const state = useRecurringStore.getState();
    expect(state.rules).toEqual([]);
    expect(state.hasFetched).toBe(true);
    expect(state.error).toBe('Failed to load recurring transactions');
  });

  it('creates, updates and deletes rules while keeping notifications in sync', async () => {
    const created = rule({ id: 'r1' });
    postMock.mockResolvedValue({ data: created });
    await useRecurringStore.getState().createRule({
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      amount: 100000,
      startDate: '2026-12-01T00:00:00.000Z',
    });
    expect(postMock).toHaveBeenCalledWith('/recurring', {
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      amount: 100000,
      startDate: '2026-12-01T00:00:00.000Z',
    });
    expect(useRecurringStore.getState().rules).toEqual([created]);

    const paused = { ...created, isActive: false };
    patchMock.mockResolvedValue({ data: paused });
    await useRecurringStore.getState().updateRule('r1', { isActive: false });
    expect(patchMock).toHaveBeenCalledWith('/recurring/r1', {
      isActive: false,
    });
    expect(useRecurringStore.getState().rules[0].isActive).toBe(false);

    deleteMock.mockResolvedValue({ data: { id: 'r1' } });
    await useRecurringStore.getState().deleteRule('r1');
    expect(deleteMock).toHaveBeenCalledWith('/recurring/r1');
    expect(useRecurringStore.getState().rules).toEqual([]);
    expect(syncMock).toHaveBeenCalledTimes(3);
  });

  it('skips the request when signed out and clears on reset', async () => {
    useAuthStore.setState({ token: null });
    await useRecurringStore.getState().fetchRules();
    expect(getMock).not.toHaveBeenCalled();

    useRecurringStore.setState({ rules: [rule()], hasFetched: true });
    useRecurringStore.getState().reset();
    expect(useRecurringStore.getState().rules).toEqual([]);
    expect(useRecurringStore.getState().hasFetched).toBe(false);
  });
});
