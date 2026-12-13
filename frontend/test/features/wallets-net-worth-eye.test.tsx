import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import WalletsScreen from '@/app/(tabs)/wallets';
import {
  HIDDEN_AMOUNT_MASK,
  HIDDEN_BALANCE_MASK,
} from '@/lib/balance-visibility';
import { useSettingsStore } from '@/store/settings.store';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/hooks/use-display-currency', () => ({
  useDisplayCurrency: () => undefined,
}));

jest.mock('@/components/FloatingTabBar', () => ({
  useTabBarSpace: () => 0,
}));

jest.mock('@/store/wallet.store', () => ({
  useWalletStore: () => ({
    wallets: [
      { id: 'w1', name: 'Cash', type: 'CASH', balance: 6_168_000 },
      { id: 'w2', name: 'Bank', type: 'BANK', balance: 0 },
    ],
    isLoading: false,
    fetchWallets: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock('@/features/wallets/components/WalletModal', () => ({
  WalletModal: 'WalletModal',
}));

jest.mock('@/features/wallets/components/WalletRowCard', () => ({
  WalletRowCard: 'WalletRowCard',
}));

jest.mock('@/components/ui', () => ({
  Button: 'Button',
  EmptyState: 'EmptyState',
  Header: 'Header',
  SegmentedControl: 'SegmentedControl',
  WalletSkeletonCard: 'WalletSkeletonCard',
}));

const state = () => useSettingsStore.getState();

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  state().setHideBalance(false);
});

function render() {
  act(() => {
    tree = create(<WalletsScreen />);
  });
  return tree as ReactTestRenderer;
}

function texts(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType('Text' as unknown as React.ElementType)
    .flatMap((node) => node.props.children)
    .filter((value): value is string => typeof value === 'string');
}

function eyeButton(rendered: ReactTestRenderer) {
  const button = rendered.root.find(
    (node) =>
      node.props.accessibilityRole === 'button' &&
      node.props.accessibilityLabel === 'Toggle balance visibility',
  );
  return button;
}

describe('Wallets net worth card eye toggle', () => {
  it('shows the net worth amounts by default', () => {
    const rendered = render();

    const all = texts(rendered).join(' ');
    expect(all).toContain('6.168.000');
    expect(all).not.toContain(HIDDEN_BALANCE_MASK);
  });

  it('hides every number on the card when the eye is tapped', () => {
    const rendered = render();

    act(() => {
      eyeButton(rendered).props.onPress();
    });

    expect(state().hideBalance).toBe(true);
    const all = texts(rendered).join(' ');
    expect(all).toContain(HIDDEN_BALANCE_MASK);
    expect(all).toContain(HIDDEN_AMOUNT_MASK);
    expect(all).not.toContain('6.168.000');
  });

  it('brings the numbers back on a second tap', () => {
    const rendered = render();

    act(() => {
      eyeButton(rendered).props.onPress();
    });
    act(() => {
      eyeButton(rendered).props.onPress();
    });

    expect(state().hideBalance).toBe(false);
    expect(texts(rendered).join(' ')).toContain('6.168.000');
  });

  it('keeps accessibility labels free of the hidden amount', () => {
    const rendered = render();

    act(() => {
      eyeButton(rendered).props.onPress();
    });

    const labels = rendered.root
      .findAll((node) => typeof node.props.accessibilityLabel === 'string')
      .map((node) => node.props.accessibilityLabel as string)
      .join(' ');

    expect(labels).not.toContain('6.168.000');
    expect(labels).toContain('hidden');
  });
});
