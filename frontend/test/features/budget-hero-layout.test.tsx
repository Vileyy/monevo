import React from 'react';
import { StyleSheet } from 'react-native';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { BudgetSummaryHero } from '@/features/budgets/components/BudgetSummaryHero';
import { BudgetSummary } from '@/store/budget.store';
import { useSettingsStore } from '@/store/settings.store';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const summary: BudgetSummary = {
  totalBudget: 5_000_000,
  totalSpent: 1_250_000,
  totalRemaining: 3_750_000,
  overallPercentage: 25,
};

const noop = jest.fn();

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  useSettingsStore.setState({ language: 'en' });
});

function render() {
  act(() => {
    tree = create(
      <BudgetSummaryHero
        summary={summary}
        budgetCount={1}
        month={12}
        year={2026}
        onPrevMonth={noop}
        onNextMonth={noop}
        onAddBudget={noop}
      />,
    );
  });
  return tree as ReactTestRenderer;
}

function textNode(rendered: ReactTestRenderer, text: string) {
  return rendered.root.find(
    (node) =>
      node.type === ('Text' as unknown as React.ElementType) &&
      node.props.children === text,
  );
}

describe('BudgetSummaryHero narrow-screen layout', () => {
  it('wraps the header instead of clipping the long Vietnamese CTA', () => {
    useSettingsStore.setState({ language: 'vi' });
    const rendered = render();

    const subtitle = textNode(rendered, 'Ngân sách hàng tháng');
    const header = subtitle.parent?.parent;
    const ctaText = textNode(rendered, 'Cập nhật ngân sách');

    expect(StyleSheet.flatten(header?.props.style)).toMatchObject({
      flexWrap: 'wrap',
    });
    expect(StyleSheet.flatten(subtitle.parent?.props.style)).toMatchObject({
      flexShrink: 1,
    });
    expect(ctaText.props.numberOfLines).toBe(1);
    expect(StyleSheet.flatten(ctaText.props.style)).toMatchObject({
      flexShrink: 1,
    });
  });

  it('keeps the CTA a 44dp button with its Vietnamese accessibility label', () => {
    useSettingsStore.setState({ language: 'vi' });
    const rendered = render();

    const [cta] = rendered.root.findAll(
      (node) => node.props.accessibilityLabel === 'Cập nhật hạn mức ngân sách',
    );
    const ctaStyle = StyleSheet.flatten(cta.props.style);

    expect(cta.props.accessibilityRole).toBe('button');
    expect(ctaStyle.minHeight).toBeGreaterThanOrEqual(44);
    expect(ctaStyle.maxWidth).toBe('100%');
    expect(ctaStyle.marginLeft).toBe('auto');
  });
});
