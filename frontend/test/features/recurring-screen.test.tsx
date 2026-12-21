import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// The UI barrel pulls the phosphor icon set, which ships untranspiled ESM.
jest.mock('@/components/ui', () => ({
  Header: 'Header',
  EmptyState: 'EmptyState',
  Button: 'Button',
}));

jest.mock('@/features/recurring/components/RecurringRuleCard', () => ({
  RecurringRuleCard: 'RecurringRuleCard',
}));

jest.mock('@/features/recurring/components/RecurringRuleModal', () => ({
  RecurringRuleModal: 'RecurringRuleModal',
}));

jest.mock('@/hooks/use-confirm', () => ({
  useConfirm: () => ({ confirm: jest.fn(), confirmDialog: null }),
}));

jest.mock('@/lib/haptics', () => ({
  hapticFeedback: {
    light: jest.fn(),
    selection: jest.fn(),
    warning: jest.fn(),
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/lib/api-error', () => ({
  apiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

jest.mock('@/store/recurring.store', () => ({
  useRecurringStore: jest.fn(),
}));

import RecurringScreen from '@/app/recurring';
import { useRecurringStore } from '@/store/recurring.store';
import { useSettingsStore } from '@/store/settings.store';
import type { RecurringRule } from '@/types/api';

const useRecurringStoreMock = useRecurringStore as unknown as jest.Mock;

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
  nextOccurrence: '2026-12-25T00:00:00.000Z',
  isActive: true,
  reminderLeadDays: 1,
  wallet: { id: 'w1', name: 'Cash', type: 'CASH' },
  category: { id: 'c1', name: 'Housing', icon: 'home' },
  ...overrides,
});

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  useSettingsStore.setState({ language: 'en' });
});

function state(overrides: Record<string, unknown> = {}) {
  return {
    rules: [],
    isLoading: false,
    hasFetched: true,
    error: null,
    fetchRules: jest.fn().mockResolvedValue(undefined),
    updateRule: jest.fn().mockResolvedValue(rule()),
    deleteRule: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function render(overrides: Record<string, unknown> = {}) {
  const store = state(overrides);
  useRecurringStoreMock.mockReturnValue(store);
  act(() => {
    tree = create(<RecurringScreen />);
  });
  return { rendered: tree as ReactTestRenderer, store };
}

function texts(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType('Text' as unknown as React.ElementType)
    .flatMap((node) => node.props.children)
    .flat(Infinity)
    .filter((value): value is string => typeof value === 'string');
}

describe('RecurringScreen states', () => {
  it('shows a loading state on first open and fetches rules', () => {
    useSettingsStore.getState().setLanguage('en');
    const { rendered, store } = render({
      hasFetched: false,
      isLoading: true,
    });

    expect(store.fetchRules).toHaveBeenCalled();
    expect(texts(rendered)).toContain('Loading recurring transactions…');
    expect(
      rendered.root.findAllByType('EmptyState' as unknown as React.ElementType),
    ).toEqual([]);
  });

  it('shows a retryable error state when loading fails', () => {
    useSettingsStore.getState().setLanguage('en');
    const { rendered, store } = render({
      error: 'Failed to load recurring transactions',
    });

    const empty = rendered.root.findByType(
      'EmptyState' as unknown as React.ElementType,
    );
    expect(empty.props.title).toBe('Could not load recurring transactions');
    expect(empty.props.description).toBe(
      'Failed to load recurring transactions',
    );
    expect(empty.props.actionTitle).toBe('Try again');
    act(() => {
      empty.props.onAction();
    });
    expect(store.fetchRules).toHaveBeenCalledTimes(2);
  });

  it('shows an empty state whose action opens the create form', () => {
    useSettingsStore.getState().setLanguage('en');
    const { rendered } = render();

    const empty = rendered.root.findByType(
      'EmptyState' as unknown as React.ElementType,
    );
    expect(empty.props.title).toBe('No recurring transactions yet');
    expect(empty.props.actionTitle).toBe('Add recurring transaction');

    act(() => {
      empty.props.onAction();
    });
    const modal = rendered.root.findByType(
      'RecurringRuleModal' as unknown as React.ElementType,
    );
    expect(modal.props.visible).toBe(true);
    expect(modal.props.rule).toBeNull();
  });

  it('lists active and paused rules and surfaces refresh errors', () => {
    useSettingsStore.getState().setLanguage('en');
    const active = rule({ id: 'r1' });
    const paused = rule({ id: 'r2', isActive: false, note: 'Gym' });
    const { rendered } = render({
      rules: [active, paused],
      error: 'refresh failed',
    });

    const copy = texts(rendered);
    expect(copy).toContain('Active');
    expect(copy).toContain('Paused');
    expect(copy).toContain('Could not refresh. Pull down to try again.');
    const cards = rendered.root.findAllByType(
      'RecurringRuleCard' as unknown as React.ElementType,
    );
    expect(cards.map((card) => card.props.rule.id)).toEqual(['r1', 'r2']);
    expect(cards[0].props.busy).toBe(false);
  });

  it('toggles a rule through the store', async () => {
    useSettingsStore.getState().setLanguage('en');
    const active = rule({ id: 'r1' });
    const { rendered, store } = render({ rules: [active] });
    const card = rendered.root.findByType(
      'RecurringRuleCard' as unknown as React.ElementType,
    );

    await act(async () => {
      await card.props.onToggle(active);
    });

    expect(store.updateRule).toHaveBeenCalledWith('r1', { isActive: false });
  });
});
