import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/Button';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const baseProps = {
  visible: true,
  title: 'Delete Transaction',
  message: 'This action cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Cancel',
  onConfirm: jest.fn(),
  onCancel: jest.fn(),
};

const rendered: ReactTestRenderer[] = [];

afterEach(() => {
  act(() => {
    rendered.forEach((tree) => tree.unmount());
  });
  rendered.length = 0;
});

function render(overrides: Record<string, unknown> = {}) {
  let tree!: ReactTestRenderer;
  act(() => {
    tree = create(<ConfirmDialog {...baseProps} {...overrides} />);
  });
  rendered.push(tree);
  return tree;
}

/** react-test-renderer types want a component, the RN mock renders host strings. */
function host(name: string): React.ElementType {
  return name as unknown as React.ElementType;
}

function texts(tree: ReactTestRenderer): string[] {
  return tree.root
    .findAllByType(host('Text'))
    .map((node) => node.props.children)
    .filter((value): value is string => typeof value === 'string');
}

function button(tree: ReactTestRenderer, title: string) {
  const match = tree.root
    .findAllByType(Button)
    .find((node) => node.props.title === title);
  if (!match) throw new Error(`No button titled "${title}"`);
  return match;
}

describe('ConfirmDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the title, message and both labels', () => {
    const tree = render();

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Delete Transaction',
        'This action cannot be undone.',
      ]),
    );
    expect(button(tree, 'Cancel')).toBeDefined();
    expect(button(tree, 'Delete')).toBeDefined();
  });

  it('uses the danger variant for destructive confirmations', () => {
    const tree = render({ destructive: true });
    const glyphs = tree.root.findAllByType(host('Ionicons'));

    expect(button(tree, 'Delete').props.variant).toBe('danger');
    expect(glyphs[0].props.name).toBe('trash-outline');
  });

  it('uses the primary variant for neutral confirmations', () => {
    const tree = render({ icon: 'checkmark-circle-outline' });
    const glyphs = tree.root.findAllByType(host('Ionicons'));

    expect(button(tree, 'Delete').props.variant).toBe('primary');
    expect(glyphs[0].props.name).toBe('checkmark-circle-outline');
  });

  it('blocks cancel and re-submit while the action is in flight', () => {
    const tree = render({ loading: true });

    expect(button(tree, 'Delete').props.isLoading).toBe(true);
    expect(button(tree, 'Cancel').props.disabled).toBe(true);
    expect(
      tree.root.findByType(host('Modal')).props.onRequestClose,
    ).toBeInstanceOf(Function);

    act(() => {
      button(tree, 'Delete').props.onPress();
      button(tree, 'Cancel').props.onPress();
      tree.root.findByType(host('Modal')).props.onRequestClose();
    });

    expect(baseProps.onConfirm).not.toHaveBeenCalled();
    expect(baseProps.onCancel).not.toHaveBeenCalled();
  });

  it('re-enables cancel while an action is still in flight', () => {
    const tree = render({ loading: true, dismissible: true });

    expect(button(tree, 'Cancel').props.disabled).toBe(false);
    expect(button(tree, 'Delete').props.isLoading).toBe(true);

    act(() => {
      button(tree, 'Cancel').props.onPress();
      button(tree, 'Delete').props.onPress();
    });

    expect(baseProps.onCancel).toHaveBeenCalledTimes(1);
    expect(baseProps.onConfirm).not.toHaveBeenCalled();
  });

  it('cancels from the cancel button', () => {
    const tree = render();

    act(() => {
      button(tree, 'Cancel').props.onPress();
    });

    expect(baseProps.onCancel).toHaveBeenCalledTimes(1);
    expect(baseProps.onConfirm).not.toHaveBeenCalled();
  });

  it('cancels from the backdrop and the Android back button', () => {
    const tree = render();
    const backdrop = tree.root
      .findAllByType(host('Pressable'))
      .find((node) => node.props.accessibilityLabel === 'Close overlay');

    expect(backdrop).toBeDefined();
    act(() => {
      backdrop?.props.onPress();
      tree.root.findByType(host('Modal')).props.onRequestClose();
    });

    expect(baseProps.onCancel).toHaveBeenCalledTimes(2);
  });

  it('confirms from the confirm button', () => {
    const tree = render();

    act(() => {
      button(tree, 'Delete').props.onPress();
    });

    expect(baseProps.onConfirm).toHaveBeenCalledTimes(1);
  });
});
