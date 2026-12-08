import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { WalletModal } from '@/features/wallets/components/WalletModal';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

// The barrel pulls every UI component, including the phosphor icon set which
// ships untranspiled ESM. Load only what this screen uses.
jest.mock('@/components/ui', () => ({
  Button: jest.requireActual('@/components/ui/Button').Button,
  Input: jest.requireActual('@/components/ui/Input').Input,
  Modal: jest.requireActual('@/components/ui/Modal').Modal,
}));

const mockDeleteWallet = jest.fn().mockResolvedValue(undefined);

jest.mock('@/store/wallet.store', () => ({
  useWalletStore: () => ({
    createWallet: jest.fn(),
    updateWallet: jest.fn(),
    deleteWallet: mockDeleteWallet,
  }),
}));

jest.mock('@/store/settings.store', () => ({
  useSettingsStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      currency: 'VND',
      language: 'en',
      setLanguage: jest.fn(),
    }),
}));

const wallet = {
  id: 'wallet-1',
  name: 'Cash',
  type: 'CASH' as const,
  balance: 250000,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const rendered: ReactTestRenderer[] = [];

afterEach(() => {
  act(() => {
    rendered.forEach((tree) => tree.unmount());
  });
  rendered.length = 0;
});

function render() {
  const onClose = jest.fn();
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(
      React.createElement(WalletModal, {
        visible: true,
        walletToEdit: wallet,
        onClose,
      }),
    );
  });
  rendered.push(tree);
  return { tree, onClose };
}

function findButton(tree: ReactTestRenderer, title: string) {
  return tree.root
    .findAllByType(Button)
    .find((node) => node.props.title === title);
}

function confirmDialog(tree: ReactTestRenderer) {
  return tree.root.findAllByType(ConfirmDialog)[0];
}

describe('WalletModal delete confirmation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('asks for confirmation instead of deleting straight away', () => {
    const { tree } = render();

    act(() => {
      findButton(tree, 'Delete Wallet')?.props.onPress();
    });

    const dialog = confirmDialog(tree);
    expect(dialog).toBeDefined();
    expect(dialog.props).toMatchObject({
      title: 'Delete Wallet',
      confirmLabel: 'Delete',
      cancelLabel: 'Cancel',
      destructive: true,
    });
    expect(dialog.props.message).toContain('Cash');
    expect(mockDeleteWallet).not.toHaveBeenCalled();
  });

  it('does not delete when the confirmation is cancelled', () => {
    const { tree, onClose } = render();

    act(() => {
      findButton(tree, 'Delete Wallet')?.props.onPress();
    });
    act(() => {
      confirmDialog(tree).props.onCancel();
    });

    expect(confirmDialog(tree)).toBeUndefined();
    expect(mockDeleteWallet).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('deletes the wallet and closes the sheet once confirmed', async () => {
    const { tree, onClose } = render();

    act(() => {
      findButton(tree, 'Delete Wallet')?.props.onPress();
    });

    await act(async () => {
      confirmDialog(tree).props.onConfirm();
    });

    expect(mockDeleteWallet).toHaveBeenCalledWith('wallet-1');
    expect(confirmDialog(tree)).toBeUndefined();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
