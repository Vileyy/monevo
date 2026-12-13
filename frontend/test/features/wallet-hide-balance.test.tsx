import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { WalletCard } from '@/features/wallets/components/WalletCard';
import { WalletRowCard } from '@/features/wallets/components/WalletRowCard';
import { formatCurrency } from '@/lib/format';
import {
  HIDDEN_AMOUNT_MASK,
  HIDDEN_BALANCE_MASK,
  a11yBalanceValue,
  displayAmount,
  displayBalance,
} from '@/lib/balance-visibility';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/lib/format', () => ({
  formatCurrency: (value: number) => `${value} ₫`,
}));

let hidden = false;

jest.mock('@/store/settings.store', () => ({
  useSettingsStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({ hideBalance: hidden }),
}));

jest.mock('@/hooks/use-display-currency', () => ({
  useDisplayCurrency: () => undefined,
}));

jest.mock('@/lib/categories', () => ({
  getWalletMeta: () => ({ label: 'Cash', color: '#10B981' }),
}));

jest.mock('@/components/ui', () => ({
  WalletIcon: 'WalletIcon',
}));

const wallet = {
  id: 'wallet-1',
  name: 'Cash',
  type: 'CASH' as const,
  balance: 115_444_333,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const rendered: ReactTestRenderer[] = [];

afterEach(() => {
  act(() => {
    rendered.forEach((tree) => tree.unmount());
  });
  rendered.length = 0;
  hidden = false;
});

function host(name: string): React.ElementType {
  return name as unknown as React.ElementType;
}

function texts(tree: ReactTestRenderer): string[] {
  return tree.root
    .findAllByType(host('Text'))
    .flatMap((node) => node.props.children)
    .filter((value): value is string => typeof value === 'string');
}

function labels(tree: ReactTestRenderer): string[] {
  return tree.root
    .findAll((node) => typeof node.props.accessibilityLabel === 'string')
    .map((node) => node.props.accessibilityLabel as string);
}

describe('balance visibility helpers', () => {
  it('masks only when asked to', () => {
    expect(displayBalance(true, 1000)).toBe(HIDDEN_BALANCE_MASK);
    expect(displayAmount(true, 1000)).toBe(HIDDEN_AMOUNT_MASK);
    expect(displayBalance(false, 1000)).toBe('1000 ₫');
    expect(displayAmount(false, 1000)).toBe(formatCurrency(1000));
  });

  it('never leaks the amount through an accessibility label', () => {
    expect(a11yBalanceValue(true, 1234, 'hidden')).toBe('hidden');
    expect(a11yBalanceValue(false, 1234, 'hidden')).toBe('1234 ₫');
  });
});

describe('WalletCard hide balance', () => {
  it('shows the mask when hide balance is on', () => {
    hidden = true;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<WalletCard wallet={wallet} />);
    });
    rendered.push(tree);

    const all = texts(tree);
    expect(all).toContain(HIDDEN_BALANCE_MASK);
    expect(all.join(' ')).not.toContain('115444333');
    expect(labels(tree).join(' ')).not.toContain('115444333');
  });

  it('shows the amount when hide balance is off', () => {
    hidden = false;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<WalletCard wallet={wallet} />);
    });
    rendered.push(tree);

    expect(texts(tree)).toContain('115444333 ₫');
  });
});

describe('WalletRowCard hide balance', () => {
  it('masks the row the tester saw leaking', () => {
    hidden = true;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<WalletRowCard wallet={wallet} />);
    });
    rendered.push(tree);

    const all = texts(tree);
    expect(all).toContain(HIDDEN_BALANCE_MASK);
    expect(all.join(' ')).not.toContain('115444333');
    expect(labels(tree).join(' ')).not.toContain('115444333');
  });

  it('restores the exact amount when hidden is off', () => {
    hidden = false;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(<WalletRowCard wallet={wallet} />);
    });
    rendered.push(tree);

    expect(texts(tree)).toContain('115444333 ₫');
  });
});
