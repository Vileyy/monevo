import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/components/ui', () => ({
  Modal: 'Modal',
  Button: 'Button',
  Input: 'Input',
  CurrencyInput: 'CurrencyInput',
  SegmentedControl: 'SegmentedControl',
  CategoryIcon: 'CategoryIcon',
  WalletIcon: 'WalletIcon',
}));

jest.mock('@/lib/format', () => ({
  parseVndInput: (text: string) => Number(text),
  formatAmountInput: (amount: number) => String(amount),
}));

jest.mock('@/lib/wallet-balance', () => ({
  amountLimitMessage: () => null,
}));

jest.mock('@/lib/haptics', () => ({
  hapticFeedback: {
    selection: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/store/recurring.store', () => ({
  useRecurringStore: jest.fn(),
}));

jest.mock('@/store/wallet.store', () => ({
  useWalletStore: jest.fn(),
}));

jest.mock('@/store/category.store', () => ({
  useCategoryStore: jest.fn(),
}));

import { RecurringRuleModal } from '@/features/recurring/components/RecurringRuleModal';
import { useRecurringStore } from '@/store/recurring.store';
import { useWalletStore } from '@/store/wallet.store';
import { useCategoryStore } from '@/store/category.store';
import { useSettingsStore } from '@/store/settings.store';
import type { RecurringRule } from '@/types/api';

const createRule = jest.fn();
const updateRule = jest.fn();

const rule: RecurringRule = {
  id: 'r1',
  walletId: 'w1',
  categoryId: 'c1',
  type: 'EXPENSE',
  amount: 250000,
  note: 'Rent',
  frequency: 'MONTHLY',
  interval: 1,
  startDate: '2026-12-01T00:00:00.000Z',
  nextOccurrence: '2027-01-01T00:00:00.000Z',
  isActive: true,
  reminderLeadDays: 1,
  wallet: { id: 'w1', name: 'Cash', type: 'CASH' },
  category: { id: 'c1', name: 'Housing', icon: 'home' },
};

let tree: ReactTestRenderer | null = null;

beforeEach(() => {
  jest.clearAllMocks();
  useSettingsStore.setState({ language: 'en' });
  createRule.mockResolvedValue(rule);
  updateRule.mockResolvedValue(rule);
  (useRecurringStore as unknown as jest.Mock).mockReturnValue({
    createRule,
    updateRule,
  });
  (useWalletStore as unknown as jest.Mock).mockReturnValue({
    wallets: [{ id: 'w1', name: 'Cash', type: 'CASH', balance: 100 }],
    fetchWallets: jest.fn().mockResolvedValue(undefined),
  });
  (useCategoryStore as unknown as jest.Mock).mockReturnValue({
    categories: [
      {
        id: 'c1',
        name: 'Housing',
        type: 'EXPENSE',
        icon: 'home',
        isArchived: false,
      },
      {
        id: 'c2',
        name: 'Salary',
        type: 'INCOME',
        icon: 'cash',
        isArchived: false,
      },
    ],
    fetchCategories: jest.fn().mockResolvedValue(undefined),
  });
});

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
});

function render(editing: RecurringRule | null = null) {
  const onClose = jest.fn();
  act(() => {
    tree = create(
      <RecurringRuleModal visible rule={editing} onClose={onClose} />,
    );
  });
  return { rendered: tree as ReactTestRenderer, onClose };
}

function byType(rendered: ReactTestRenderer, type: string) {
  return rendered.root.findByType(type as unknown as React.ElementType);
}

function saveButton(rendered: ReactTestRenderer, editing = false) {
  const title = editing ? 'Save changes' : 'Save recurring transaction';
  return rendered.root
    .findAllByType('Button' as unknown as React.ElementType)
    .find((node) => node.props.title === title);
}

describe('RecurringRuleModal', () => {
  it('saves a new rule with the selected type, frequency and date', async () => {
    const { rendered, onClose } = render();

    act(() => {
      byType(rendered, 'CurrencyInput').props.onChangeText('100000');
      byType(rendered, 'SegmentedControl').props.onChange('INCOME');
    });
    act(() => {
      rendered.root
        .find(
          (node) =>
            node.props.accessibilityLabel === 'Weekly' &&
            typeof node.props.onPress === 'function',
        )
        .props.onPress();
      rendered.root
        .find(
          (node) =>
            node.props.accessibilityLabel === 'Increase Repeat' &&
            typeof node.props.onPress === 'function',
        )
        .props.onPress();
      rendered.root
        .find(
          (node) =>
            node.props.accessibilityLabel === 'Increase Reminder' &&
            typeof node.props.onPress === 'function',
        )
        .props.onPress();
    });

    const inputs = rendered.root.findAllByType(
      'Input' as unknown as React.ElementType,
    );
    const startInput = inputs.find((node) => node.props.label === 'Start date');
    act(() => {
      startInput?.props.onChangeText('2026-12-25');
    });

    await act(async () => {
      await saveButton(rendered)?.props.onPress();
    });

    expect(createRule).toHaveBeenCalledWith({
      walletId: 'w1',
      categoryId: 'c2',
      type: 'INCOME',
      amount: 100000,
      note: undefined,
      frequency: 'WEEKLY',
      interval: 2,
      startDate: '2026-12-25T00:00:00.000Z',
      reminderLeadDays: 2,
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('keeps the existing schedule when editing only amount and frequency', async () => {
    const { rendered } = render(rule);

    act(() => {
      byType(rendered, 'CurrencyInput').props.onChangeText('300000');
      rendered.root
        .find(
          (node) =>
            node.props.accessibilityLabel === 'Weekly' &&
            typeof node.props.onPress === 'function',
        )
        .props.onPress();
    });

    await act(async () => {
      await saveButton(rendered, true)?.props.onPress();
    });

    const payload = updateRule.mock.calls[0][1];
    expect(updateRule).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({
        amount: 300000,
        frequency: 'WEEKLY',
        note: 'Rent',
      }),
    );
    expect(payload.startDate).toBeUndefined();
    expect(payload.nextOccurrence).toBeUndefined();
  });

  it('restarts the schedule when the start date changes', async () => {
    const { rendered } = render(rule);
    const inputs = rendered.root.findAllByType(
      'Input' as unknown as React.ElementType,
    );
    const startInput = inputs.find((node) => node.props.label === 'Start date');

    act(() => {
      startInput?.props.onChangeText('2027-01-15');
    });
    await act(async () => {
      await saveButton(rendered, true)?.props.onPress();
    });

    expect(updateRule).toHaveBeenCalledWith(
      'r1',
      expect.objectContaining({
        startDate: '2027-01-15T00:00:00.000Z',
        nextOccurrence: '2027-01-15T00:00:00.000Z',
      }),
    );
  });

  it('shows inline validation errors instead of submitting bad input', async () => {
    const { rendered, onClose } = render();

    await act(async () => {
      await saveButton(rendered)?.props.onPress();
    });

    expect(createRule).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(byType(rendered, 'CurrencyInput').props.error).toBe(
      'Enter an amount greater than 0.',
    );

    act(() => {
      byType(rendered, 'CurrencyInput').props.onChangeText('100000');
      const inputs = rendered.root.findAllByType(
        'Input' as unknown as React.ElementType,
      );
      inputs
        .find((node) => node.props.label === 'Start date')
        ?.props.onChangeText('2026-02-30');
    });
    await act(async () => {
      await saveButton(rendered)?.props.onPress();
    });

    expect(createRule).not.toHaveBeenCalled();
    const inputs = rendered.root.findAllByType(
      'Input' as unknown as React.ElementType,
    );
    expect(
      inputs.find((node) => node.props.label === 'Start date')?.props.error,
    ).toBe('Enter a valid date in YYYY-MM-DD format.');
  });
});
