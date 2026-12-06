import React from 'react';
import { EmptyState } from '@/components/ui/EmptyState';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

type AnyElement = React.ReactElement<Record<string, any>>;

const baseProps = {
  title: 'No budgets yet',
  description: 'Set a category budget to track spending.',
};

describe('EmptyState', () => {
  it('renders the default block variant', () => {
    const element = EmptyState(baseProps) as AnyElement;

    expect(element.type).toBe('View');
  });

  it('renders an action button in the default variant', () => {
    const onAction = jest.fn();
    const element = EmptyState({
      ...baseProps,
      actionTitle: 'Set budget',
      onAction,
    }) as AnyElement;

    const children = React.Children.toArray(
      element.props.children,
    ) as AnyElement[];
    const actionWrapper = children[children.length - 1];
    const button = React.Children.toArray(
      actionWrapper.props.children,
    )[0] as AnyElement;

    expect(button.props.title).toBe('Set budget');
    button.props.onPress();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders the compact variant as a pressable row', () => {
    const onAction = jest.fn();
    const element = EmptyState({
      ...baseProps,
      variant: 'compact',
      onAction,
    }) as AnyElement;

    expect(element.type).toBe('Pressable');
    expect(element.props.accessibilityRole).toBe('button');

    element.props.onPress();
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('labels the compact row for screen readers', () => {
    const element = EmptyState({
      ...baseProps,
      variant: 'compact',
      actionTitle: 'Add reminder',
      accessibilityLabel: 'Add your first reminder',
      onAction: jest.fn(),
    }) as AnyElement;

    expect(element.props.accessibilityLabel).toBe('Add your first reminder');
  });

  it('falls back to the action title when no label is provided', () => {
    const element = EmptyState({
      ...baseProps,
      variant: 'compact',
      actionTitle: 'Add reminder',
      onAction: jest.fn(),
    }) as AnyElement;

    expect(element.props.accessibilityLabel).toBe('Add reminder');
  });

  it('keeps the compact variant non-interactive without an action', () => {
    const element = EmptyState({
      ...baseProps,
      variant: 'compact',
    }) as AnyElement;

    expect(element.type).toBe('View');
  });
});
