import React from 'react';
import { StyleSheet } from 'react-native';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import HomeScreen from '@/app/(tabs)/index';
import { formatDateLabel } from '@/lib/date-label';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('@/components/FloatingTabBar', () => ({
  useTabBarSpace: () => 0,
}));

jest.mock('@/hooks/use-display-currency', () => ({
  useDisplayCurrency: () => undefined,
}));

jest.mock('@/lib/haptics', () => ({
  hapticFeedback: { light: jest.fn() },
}));

jest.mock('@/components/ui', () => ({
  EmptyState: 'EmptyState',
  TransactionSkeletonList: 'TransactionSkeletonList',
  WalletSkeletonCard: 'WalletSkeletonCard',
}));

jest.mock('@/features/wallets/components/WalletCarousel', () => ({
  WalletCarousel: 'WalletCarousel',
}));

jest.mock('@/features/wallets/components/WalletQuickActions', () => ({
  WalletQuickActions: 'WalletQuickActions',
}));

jest.mock('@/features/reminders/components/ReminderSection', () => ({
  ReminderSection: 'ReminderSection',
}));

jest.mock('@/features/transactions/components/TransactionItem', () => ({
  TransactionItem: 'TransactionItem',
}));

jest.mock('@/features/transactions/components/TransactionDetailModal', () => ({
  TransactionDetailModal: 'TransactionDetailModal',
}));

jest.mock('@/features/transactions/components/QuickTransactionModal', () => ({
  QuickTransactionModal: 'QuickTransactionModal',
}));

jest.mock('@/store/wallet.store', () => ({
  useWalletStore: () => ({
    wallets: [],
    isLoading: false,
    hasFetched: true,
    fetchWallets: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock('@/store/transaction.store', () => ({
  useTransactionStore: () => ({
    transactions: [],
    isLoading: false,
    hasFetched: true,
    fetchTransactions: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock('@/store/reminder.store', () => ({
  useReminderStore: () => ({
    reminders: [],
    fetchReminders: jest.fn().mockResolvedValue(undefined),
  }),
}));

const textNode = 'Text' as unknown as React.ElementType;

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
});

function render() {
  act(() => {
    tree = create(<HomeScreen />);
  });
  return tree as ReactTestRenderer;
}

function texts(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType(textNode)
    .flatMap((node) => node.props.children)
    .filter((value): value is string => typeof value === 'string');
}

/** Closest ancestor laid out as a row, i.e. the header line the text sits on. */
function nearestRow(node: { parent: unknown }): unknown {
  let current = node.parent as {
    parent: unknown;
    type: unknown;
    props: { style?: unknown };
  } | null;

  while (current) {
    const style = StyleSheet.flatten(current.props?.style as never) as
      { flexDirection?: string } | undefined;
    if (style?.flexDirection === 'row') return current;
    current = current.parent as typeof current;
  }

  return null;
}

describe('Home accounts header', () => {
  it('puts the date on the header line next to the section title', () => {
    const rendered = render();
    const today = formatDateLabel(new Date(), 'en-US');

    const dateRow = nearestRow(
      rendered.root
        .findAllByType(textNode)
        .find((node) => node.props.children === today)!,
    );
    const titleRow = nearestRow(
      rendered.root
        .findAllByType(textNode)
        .find((node) => node.props.children === 'Accounts')!,
    );

    expect(dateRow).not.toBeNull();
    expect(dateRow).toBe(titleRow);
  });

  it('does not stack the date on its own line above the title', () => {
    const rendered = render();
    const today = formatDateLabel(new Date(), 'en-US');

    const ownLineRow = rendered.root
      .findAllByType(textNode)
      .find((node) => node.props.children === today);
    const parentStyle = StyleSheet.flatten(
      ownLineRow?.parent?.props?.style as never,
    ) as { flexDirection?: string } | undefined;

    expect(parentStyle?.flexDirection).toBe('row');
  });

  it('keeps the title and the date visible', () => {
    const rendered = render();

    expect(texts(rendered)).toEqual(
      expect.arrayContaining([
        'Accounts',
        formatDateLabel(new Date(), 'en-US'),
      ]),
    );
  });
});
