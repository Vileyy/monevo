import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';

jest.mock('@expo/vector-icons', () => ({
  Ionicons: 'Ionicons',
}));

jest.mock('@/lib/format', () => ({
  formatCurrency: (value: number) => `${value}₫`,
}));

jest.mock('@/features/insights/components/CategoryPieChart', () => ({
  CategoryPieChart: 'CategoryPieChart',
}));

// The UI barrel pulls the phosphor icon set, which ships untranspiled ESM.
jest.mock('@/components/ui', () => ({
  StatCard: jest.requireActual('@/components/ui/StatCard').StatCard,
}));

jest.mock('@/components/ui/IconBadge', () => ({
  IconBadge: 'IconBadge',
}));

import { AssistantReportView } from '@/features/assistant/components/AssistantReportView';
import { useSettingsStore } from '@/store/settings.store';
import type { AssistantReport } from '@/types/api';

const report: AssistantReport = {
  month: '2026-12',
  totalIncome: 5_000_000,
  totalExpense: 500_000,
  transactionCount: 3,
  categories: [
    {
      categoryId: 'c1',
      name: 'Food',
      icon: 'utensils',
      amount: 500_000,
      count: 2,
    },
  ],
  previousMonth: '2026-11',
  previousTotalIncome: 0,
  previousTotalExpense: 400_000,
  incomeChange: 5_000_000,
  expenseChange: 100_000,
  incomeChangePercent: null,
  expenseChangePercent: 25,
  isEmpty: false,
  summary: 'summary',
  answer: 'answer',
  aiGenerated: false,
};

const emptyReport: AssistantReport = {
  ...report,
  totalIncome: 0,
  totalExpense: 0,
  transactionCount: 0,
  categories: [],
  isEmpty: true,
};

let tree: ReactTestRenderer | null = null;

afterEach(() => {
  act(() => {
    tree?.unmount();
  });
  tree = null;
  useSettingsStore.setState({ language: 'en', hideBalance: false });
});

function render(reportData: AssistantReport, hideBalance = false) {
  act(() => {
    tree = create(
      <AssistantReportView report={reportData} hideBalance={hideBalance} />,
    );
  });
  return tree as ReactTestRenderer;
}

function textValues(rendered: ReactTestRenderer): string[] {
  return rendered.root
    .findAllByType('Text' as unknown as React.ElementType)
    .flatMap((node) => node.props.children)
    .flat()
    .filter((value): value is string => typeof value === 'string');
}

describe('AssistantReportView', () => {
  it('renders both totals and the category chart from the report', () => {
    const rendered = render(report);

    const texts = textValues(rendered);
    expect(texts).toContain('Income');
    expect(texts).toContain('Expenses');
    expect(texts).toContain('5000000₫');
    expect(texts).toContain('500000₫');

    const chart = rendered.root.findByType(
      'CategoryPieChart' as unknown as React.ElementType,
    );
    expect(chart.props).toMatchObject({
      items: report.categories,
      totalAmount: 500_000,
      hideBalance: false,
    });
  });

  it('reveals no amounts or chart while balances are hidden', () => {
    const rendered = render(report, true);
    expect(rendered.toJSON()).toBeNull();
    expect(textValues(rendered)).toEqual([]);
    expect(
      rendered.root.findAllByType(
        'CategoryPieChart' as unknown as React.ElementType,
      ),
    ).toEqual([]);
  });

  it('shows the empty-month message instead of an empty chart', () => {
    const rendered = render(emptyReport);
    expect(textValues(rendered)).toContain('No transactions this month yet.');
    expect(
      rendered.root.findAllByType(
        'CategoryPieChart' as unknown as React.ElementType,
      ),
    ).toEqual([]);
  });

  it('explains when the month has income but no spending', () => {
    const rendered = render({
      ...report,
      totalExpense: 0,
      categories: [],
      isEmpty: false,
    });
    expect(textValues(rendered)).toContain('No spending this month yet.');
    expect(
      rendered.root.findAllByType(
        'CategoryPieChart' as unknown as React.ElementType,
      ),
    ).toEqual([]);
  });

  it('uses Vietnamese copy for both totals and empty states', () => {
    act(() => {
      useSettingsStore.setState({ language: 'vi' });
    });
    const rendered = render(emptyReport);
    const texts = textValues(rendered);
    expect(texts).toContain('Thu nhập');
    expect(texts).toContain('Chi tiêu');
    expect(texts).toContain('Tháng này chưa có giao dịch nào.');
  });
});
