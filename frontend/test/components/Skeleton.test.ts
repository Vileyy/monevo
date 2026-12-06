import React from 'react';
import {
  AnalyticsSkeleton,
  BudgetHeroSkeleton,
  BudgetSkeletonList,
  BudgetsSkeleton,
  Skeleton,
  StatCardSkeleton,
} from '@/components/ui/Skeleton';

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: { View: 'AnimatedView' },
  useSharedValue: (value: number) => ({ value }),
  useAnimatedStyle: () => ({}),
  withRepeat: (value: unknown) => value,
  withTiming: (value: unknown) => value,
  withSequence: (value: unknown) => value,
}));

type AnyNode = React.ReactNode | AnyNode[];

function countSkeletons(node: AnyNode): number {
  if (Array.isArray(node)) {
    return node.reduce<number>(
      (total, child) => total + countSkeletons(child),
      0,
    );
  }

  if (!React.isValidElement(node)) {
    return 0;
  }

  const element = node as React.ReactElement<{ children?: AnyNode }>;
  const self = element.type === Skeleton ? 1 : 0;

  return self + countSkeletons(element.props.children);
}

describe('Skeleton components', () => {
  it('renders the income/expense stat card skeleton', () => {
    const element = StatCardSkeleton();

    expect(countSkeletons(element)).toBe(3);
  });

  it('renders the analytics skeleton with two stat cards and a chart', () => {
    const element = AnalyticsSkeleton();
    const children = React.Children.toArray(
      element.props.children,
    ) as React.ReactElement[];

    const statRow = children[0] as React.ReactElement<{
      children: React.ReactNode;
    }>;
    const statCards = React.Children.toArray(statRow.props.children);

    expect(statCards).toHaveLength(2);
    expect(countSkeletons(element)).toBeGreaterThanOrEqual(10);
  });

  it('renders the dark budget hero skeleton', () => {
    const element = BudgetHeroSkeleton();

    expect(countSkeletons(element)).toBe(8);
  });

  it('renders two budget card skeletons by default', () => {
    const element = BudgetSkeletonList();

    expect(countSkeletons(element)).toBe(12);
  });

  it('respects the requested budget skeleton count', () => {
    const element = BudgetSkeletonList({ count: 3 });

    expect(countSkeletons(element)).toBe(18);
  });

  it('composes the budgets skeleton without throwing', () => {
    expect(() => BudgetsSkeleton()).not.toThrow();
  });
});
