import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import {
  useConfirm,
  ConfirmOptions,
  DEFAULT_CONFIRM_TIMEOUT_MS,
} from '@/hooks/use-confirm';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

interface HarnessProps {
  options: Partial<ConfirmOptions> & { onConfirm: () => void | Promise<void> };
}

function Harness({ options }: HarnessProps) {
  const { confirm, confirmDialog } = useConfirm();

  return React.createElement(
    React.Fragment,
    null,
    React.createElement(Button, {
      title: 'Open',
      onPress: () =>
        confirm({
          title: 'Delete Wallet',
          message: 'Transactions in this wallet are removed too.',
          ...options,
        }),
    }),
    confirmDialog,
  );
}

const rendered: ReactTestRenderer[] = [];

afterEach(() => {
  act(() => {
    rendered.forEach((tree) => tree.unmount());
  });
  rendered.length = 0;
});

function renderHarness(props: HarnessProps) {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(React.createElement(Harness, props));
  });
  rendered.push(tree);
  return tree;
}

function open(tree: ReactTestRenderer) {
  const trigger = tree.root
    .findAllByType(Button)
    .find((node) => node.props.title === 'Open');
  act(() => {
    trigger?.props.onPress();
  });
}

function dialog(tree: ReactTestRenderer) {
  return tree.root.findAllByType(ConfirmDialog)[0];
}

describe('useConfirm', () => {
  it('opens a dialog with default translated labels', () => {
    const tree = renderHarness({ options: { onConfirm: jest.fn() } });

    expect(dialog(tree)).toBeUndefined();
    open(tree);

    expect(dialog(tree)).toBeDefined();
    expect(dialog(tree).props).toMatchObject({
      title: 'Delete Wallet',
      confirmLabel: 'Confirm',
      cancelLabel: 'Cancel',
      visible: true,
    });
  });

  it('keeps the dialog open with a spinner while the action runs', async () => {
    let resolveAction!: () => void;
    const onConfirm = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );
    const tree = renderHarness({ options: { onConfirm, destructive: true } });

    open(tree);
    const instance = dialog(tree);
    expect(instance.props.destructive).toBe(true);
    expect(instance.props.loading).toBe(false);

    act(() => {
      instance.props.onConfirm();
    });

    expect(dialog(tree).props.loading).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveAction();
    });

    expect(dialog(tree)).toBeUndefined();
  });

  it('cannot double-submit a pending action', () => {
    const onConfirm = jest.fn(() => new Promise<void>(() => {}));
    const tree = renderHarness({ options: { onConfirm } });

    open(tree);
    const instance = dialog(tree);

    act(() => {
      instance.props.onConfirm();
      instance.props.onConfirm();
    });

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('closes without calling the action when cancelled', () => {
    const onConfirm = jest.fn();
    const tree = renderHarness({
      options: { onConfirm },
    });

    open(tree);
    act(() => {
      dialog(tree).props.onCancel();
    });

    expect(dialog(tree)).toBeUndefined();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('reports action failures and still closes', async () => {
    const error = new Error('network');
    const onError = jest.fn();
    const onConfirm = jest.fn(() => Promise.reject(error));
    const tree = renderHarness({ options: { onConfirm, onError } });

    open(tree);

    await act(async () => {
      dialog(tree).props.onConfirm();
    });

    expect(onError).toHaveBeenCalledWith(error);
    expect(dialog(tree)).toBeUndefined();
  });

  describe('safety timeout', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('keeps the dialog dismissible after the timeout while the action hangs', () => {
      jest.useFakeTimers();
      const onConfirm = jest.fn(() => new Promise<void>(() => {}));
      const tree = renderHarness({ options: { onConfirm } });

      open(tree);
      act(() => {
        dialog(tree).props.onConfirm();
      });

      expect(dialog(tree).props.loading).toBe(true);
      expect(dialog(tree).props.dismissible).toBe(false);

      act(() => {
        jest.advanceTimersByTime(DEFAULT_CONFIRM_TIMEOUT_MS);
      });

      expect(dialog(tree).props.loading).toBe(true);
      expect(dialog(tree).props.dismissible).toBe(true);

      act(() => {
        dialog(tree).props.onCancel();
      });

      expect(dialog(tree)).toBeUndefined();
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    it('does not time out a finished action', async () => {
      jest.useFakeTimers();
      const onConfirm = jest.fn(() => Promise.resolve());
      const tree = renderHarness({ options: { onConfirm } });

      open(tree);
      await act(async () => {
        dialog(tree).props.onConfirm();
      });

      act(() => {
        jest.advanceTimersByTime(DEFAULT_CONFIRM_TIMEOUT_MS);
      });

      expect(dialog(tree)).toBeUndefined();
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });
});
