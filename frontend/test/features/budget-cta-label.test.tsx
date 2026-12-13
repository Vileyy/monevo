import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { BudgetSummaryHero } from '@/features/budgets/components/BudgetSummaryHero';
import { BudgetSummary } from '@/store/budget.store';
import { useSettingsStore } from '@/store/settings.store';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

const emptySummary: BudgetSummary = {
  totalBudget: 0,
  totalSpent: 0,
  totalRemaining: 0,
  overallPercentage: 0,
};

const filledSummary: BudgetSummary = {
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

function build(props: {
  summary: BudgetSummary;
  budgetCount: number;
  month?: number;
  onAddBudget?: () => void;
}) {
  return (
    <BudgetSummaryHero
      summary={props.summary}
      budgetCount={props.budgetCount}
      month={props.month ?? 12}
      year={2026}
      onPrevMonth={noop}
      onNextMonth={noop}
      onAddBudget={props.onAddBudget ?? noop}
    />
  );
}

function render(props: Parameters<typeof build>[0]) {
  act(() => {
    tree = create(build(props));
  });
  return tree as ReactTestRenderer;
}

function texts(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType('Text' as unknown as React.ElementType)
    .flatMap((node) => node.props.children)
    .filter((value): value is string => typeof value === 'string');
}

function labels(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAll((node) => typeof node.props.accessibilityLabel === 'string')
    .map((node) => node.props.accessibilityLabel as string);
}

describe('BudgetSummaryHero call to action', () => {
  it('says set budget when the month has no budget yet', () => {
    const rendered = render({ summary: emptySummary, budgetCount: 0 });

    expect(texts(rendered)).toContain('Set Budget');
    expect(labels(rendered)).toContain('Set budget limit');
    expect(texts(rendered)).not.toContain('Update Budget');
  });

  it('says update budget once at least one budget exists', () => {
    const rendered = render({ summary: filledSummary, budgetCount: 1 });

    expect(texts(rendered)).toContain('Update Budget');
    expect(labels(rendered)).toContain('Update budget limit');
    expect(texts(rendered)).not.toContain('Set Budget');
  });

  it('translates both states into Vietnamese', () => {
    act(() => {
      useSettingsStore.setState({ language: 'vi' });
    });

    const empty = render({ summary: emptySummary, budgetCount: 0 });
    expect(texts(empty)).toContain('Đặt ngân sách');
    expect(labels(empty)).toContain('Đặt hạn mức ngân sách');

    act(() => {
      tree?.unmount();
    });
    tree = null;

    const filled = render({ summary: filledSummary, budgetCount: 2 });
    expect(texts(filled)).toContain('Cập nhật ngân sách');
    expect(labels(filled)).toContain('Cập nhật hạn mức ngân sách');
  });

  it('flips the wording with the month data without remounting', () => {
    const rendered = render({ summary: emptySummary, budgetCount: 0 });
    expect(texts(rendered)).toContain('Set Budget');

    act(() => {
      rendered.update(
        build({ summary: filledSummary, budgetCount: 3, month: 11 }),
      );
    });

    expect(texts(rendered)).toContain('Update Budget');
    expect(labels(rendered)).toContain('Update budget limit');
  });

  it('still opens the budget modal when tapped', () => {
    const onAddBudget = jest.fn();
    const rendered = render({
      summary: filledSummary,
      budgetCount: 1,
      onAddBudget,
    });

    const cta = rendered.root.find(
      (node) => node.props.accessibilityLabel === 'Update budget limit',
    );
    act(() => {
      cta.props.onPress();
    });

    expect(onAddBudget).toHaveBeenCalledTimes(1);
  });
});
