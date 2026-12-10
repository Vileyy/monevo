import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { UpdateDialog } from '@/components/ui/UpdateDialog';
import { Button } from '@/components/ui/Button';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const baseProps = {
  visible: true,
  installedLabel: 'v1.0.9 (11)',
  latestLabel: 'v1.0.10 (12)',
  onUpdate: jest.fn(),
  onDismiss: jest.fn(),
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
    tree = create(<UpdateDialog {...baseProps} {...overrides} />);
  });
  rendered.push(tree);
  return tree;
}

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

describe('UpdateDialog', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows both version labels and the action', () => {
    const tree = render();

    expect(texts(tree)).toEqual(
      expect.arrayContaining([
        'Update available',
        'v1.0.9 (11)',
        'v1.0.10 (12)',
        'Installed',
        'On the Play Store',
      ]),
    );
    expect(button(tree, 'Update now')).toBeDefined();
    expect(button(tree, 'Later')).toBeDefined();
  });

  it('opens the store from the primary action', () => {
    const tree = render();

    act(() => {
      button(tree, 'Update now').props.onPress();
    });

    expect(baseProps.onUpdate).toHaveBeenCalledTimes(1);
    expect(baseProps.onDismiss).not.toHaveBeenCalled();
  });

  it('closes from the later button', () => {
    const tree = render();

    act(() => {
      button(tree, 'Later').props.onPress();
    });

    expect(baseProps.onDismiss).toHaveBeenCalledTimes(1);
    expect(baseProps.onUpdate).not.toHaveBeenCalled();
  });

  it('closes from the backdrop and the Android back button', () => {
    const tree = render();

    act(() => {
      tree.root.findAllByType(host('Pressable'))[0].props.onPress();
      tree.root.findByType(host('Modal')).props.onRequestClose();
    });

    expect(baseProps.onDismiss).toHaveBeenCalledTimes(2);
  });

  it('removes every dismiss path for a required update', () => {
    const tree = render({ required: true });

    expect(tree.root.findAllByType(Button)).toHaveLength(1);
    expect(texts(tree)).toEqual(
      expect.arrayContaining(['Update required', 'Update now']),
    );

    act(() => {
      tree.root.findAllByType(host('Pressable'))[0].props.onPress();
      tree.root.findByType(host('Modal')).props.onRequestClose();
    });

    expect(baseProps.onDismiss).not.toHaveBeenCalled();
  });
});
