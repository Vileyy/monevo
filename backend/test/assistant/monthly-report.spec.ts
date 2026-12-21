import {
  buildMonthlyReport,
  currentMonthKey,
  formatMonthKey,
  monthBounds,
  parseMonthKey,
  type ReportTransactionRow,
} from '../../src/assistant/monthly-report';
import {
  buildDeterministicSummary,
  formatReportMoney,
  reportMoneyFormat,
} from '../../src/assistant/report-summary';

function row(
  date: string,
  type: 'INCOME' | 'EXPENSE',
  amount: number,
  categoryId = 'c1',
  categoryName = 'Food',
  icon: string | null = 'utensils',
): ReportTransactionRow {
  return {
    date: new Date(date),
    type,
    amount,
    categoryId,
    category: { name: categoryName, icon },
  };
}

describe('month helpers', () => {
  it('parses and formats YYYY-MM keys including year rollover', () => {
    expect(parseMonthKey('2026-12')).toEqual({ year: 2026, month: 12 });
    expect(parseMonthKey('2026-13')).toBeNull();
    expect(parseMonthKey('2026-00')).toBeNull();
    expect(parseMonthKey('26-12')).toBeNull();
    expect(formatMonthKey(2026, 1)).toBe('2026-01');
    expect(formatMonthKey(2027, 0)).toBe('2026-12');
  });

  it('computes UTC month and previous-month boundaries', () => {
    const bounds = monthBounds('2026-01');
    expect(bounds).toEqual({
      start: new Date('2026-01-01T00:00:00.000Z'),
      end: new Date('2026-02-01T00:00:00.000Z'),
      previousStart: new Date('2025-12-01T00:00:00.000Z'),
      previousMonth: '2025-12',
    });
    expect(monthBounds('bad')).toBeNull();
    expect(currentMonthKey(new Date('2026-12-21T23:00:00.000Z'))).toBe(
      '2026-12',
    );
  });
});

describe('buildMonthlyReport', () => {
  it('aggregates month totals and an expense breakdown by category', () => {
    const report = buildMonthlyReport('2026-12', [
      row(
        '2026-12-01T00:00:00.000Z',
        'INCOME',
        5_000_000,
        'c-income',
        'Salary',
      ),
      row('2026-12-02T12:00:00.000Z', 'EXPENSE', 120_000, 'c-food', 'Food'),
      row('2026-12-05T12:00:00.000Z', 'EXPENSE', 80_000, 'c-food', 'Food'),
      row(
        '2026-12-10T12:00:00.000Z',
        'EXPENSE',
        300_000,
        'c-rent',
        'Rent',
        'home',
      ),
    ]);

    expect(report.month).toBe('2026-12');
    expect(report.totalIncome).toBe(5_000_000);
    expect(report.totalExpense).toBe(500_000);
    expect(report.transactionCount).toBe(4);
    expect(report.isEmpty).toBe(false);
    expect(report.categories).toEqual([
      {
        categoryId: 'c-rent',
        name: 'Rent',
        icon: 'home',
        amount: 300_000,
        count: 1,
      },
      {
        categoryId: 'c-food',
        name: 'Food',
        icon: 'utensils',
        amount: 200_000,
        count: 2,
      },
    ]);
  });

  it('compares totals with the previous month and excludes other months', () => {
    const report = buildMonthlyReport('2026-12', [
      row('2026-11-15T12:00:00.000Z', 'INCOME', 4_000_000),
      row('2026-11-20T12:00:00.000Z', 'EXPENSE', 400_000),
      row('2026-12-01T00:00:00.000Z', 'INCOME', 5_000_000),
      row('2026-12-03T12:00:00.000Z', 'EXPENSE', 500_000),
      // Out of scope: October and January.
      row('2026-10-31T23:59:59.000Z', 'EXPENSE', 9_000_000),
      row('2027-01-01T00:00:00.000Z', 'EXPENSE', 9_000_000),
    ]);

    expect(report.previousMonth).toBe('2026-11');
    expect(report.previousTotalIncome).toBe(4_000_000);
    expect(report.previousTotalExpense).toBe(400_000);
    expect(report.incomeChange).toBe(1_000_000);
    expect(report.expenseChange).toBe(100_000);
    expect(report.incomeChangePercent).toBe(25);
    expect(report.expenseChangePercent).toBe(25);
    expect(report.totalExpense).toBe(500_000);
  });

  it('reports a decrease with a negative delta and a null percent without history', () => {
    const decreased = buildMonthlyReport('2026-12', [
      row('2026-11-05T12:00:00.000Z', 'EXPENSE', 1_000_000),
      row('2026-12-05T12:00:00.000Z', 'EXPENSE', 750_000),
    ]);
    expect(decreased.expenseChange).toBe(-250_000);
    expect(decreased.expenseChangePercent).toBe(-25);

    const fresh = buildMonthlyReport('2026-12', [
      row('2026-12-05T12:00:00.000Z', 'EXPENSE', 200_000),
    ]);
    expect(fresh.expenseChange).toBe(200_000);
    expect(fresh.expenseChangePercent).toBeNull();
    expect(fresh.incomeChangePercent).toBeNull();
  });

  it('returns a zeroed report for an empty month while keeping history', () => {
    const report = buildMonthlyReport('2026-12', [
      row('2026-11-05T12:00:00.000Z', 'INCOME', 300_000),
      row('2026-11-06T12:00:00.000Z', 'EXPENSE', 100_000),
    ]);

    expect(report.isEmpty).toBe(true);
    expect(report.totalIncome).toBe(0);
    expect(report.totalExpense).toBe(0);
    expect(report.transactionCount).toBe(0);
    expect(report.categories).toEqual([]);
    expect(report.previousTotalIncome).toBe(300_000);
    expect(report.previousTotalExpense).toBe(100_000);
    expect(report.expenseChange).toBe(-100_000);
  });

  it('ignores invalid dates and unknown transaction types', () => {
    const report = buildMonthlyReport('2026-12', [
      row('not-a-date', 'EXPENSE', 100_000),
      row('2026-12-04T00:00:00.000Z', 'TRANSFER', 100_000),
    ]);
    expect(report.isEmpty).toBe(true);
    expect(report.transactionCount).toBe(0);
  });

  it('rejects a malformed month key', () => {
    expect(() => buildMonthlyReport('2026-13', [])).toThrow(
      'Invalid month key: 2026-13',
    );
  });
});

describe('deterministic report summary', () => {
  const report = buildMonthlyReport('2026-12', [
    row('2026-11-05T12:00:00.000Z', 'EXPENSE', 400_000, 'c-food', 'Food'),
    row('2026-12-02T12:00:00.000Z', 'INCOME', 5_000_000, 'c-salary', 'Salary'),
    row('2026-12-05T12:00:00.000Z', 'EXPENSE', 500_000, 'c-food', 'Food'),
  ]);

  it('formats amounts in the requested display currency', () => {
    const vnd = reportMoneyFormat('VND', 1, 'vi');
    expect(formatReportMoney(1_234_567, vnd)).toBe('1.234.567 ₫');

    const usd = reportMoneyFormat('USD', 0.00004, 'en');
    expect(formatReportMoney(1_000_000, usd)).toBe('$40.00');
    expect(reportMoneyFormat('BAD', 2, 'en')).toEqual({
      currency: 'VND',
      rate: 1,
      locale: 'en',
    });
    expect(reportMoneyFormat('USD', undefined, 'en').rate).toBe(1);
  });

  it('builds localized summaries for both languages', () => {
    const vi = buildDeterministicSummary(
      report,
      reportMoneyFormat('VND', 1, 'vi'),
    );
    expect(vi).toContain('Tháng 12/2026 bạn thu 5.000.000 ₫ và chi 500.000 ₫.');
    expect(vi).toContain('Chi tiêu tăng 100.000 ₫ (25%) so với tháng trước.');
    expect(vi).toContain('Danh mục chi nhiều nhất: Food (500.000 ₫).');

    const en = buildDeterministicSummary(
      report,
      reportMoneyFormat('VND', 1, 'en'),
    );
    expect(en).toContain('In 12/2026 you received');
    expect(en).toContain('Spending is up');
    expect(en).toContain('Top spending category: Food');
  });

  it('handles empty months, unchanged spending and missing history', () => {
    const empty = buildMonthlyReport('2026-12', []);
    const emptyVi = buildDeterministicSummary(
      empty,
      reportMoneyFormat('VND', 1, 'vi'),
    );
    expect(emptyVi).toContain('Tháng 12/2026 chưa có giao dịch nào.');
    const emptyEn = buildDeterministicSummary(
      empty,
      reportMoneyFormat('VND', 1, 'en'),
    );
    expect(emptyEn).toContain('No transactions in 12/2026 yet.');

    const unchanged = buildMonthlyReport('2026-12', [
      row('2026-11-05T12:00:00.000Z', 'EXPENSE', 100_000),
      row('2026-12-05T12:00:00.000Z', 'EXPENSE', 100_000),
    ]);
    expect(
      buildDeterministicSummary(unchanged, reportMoneyFormat('VND', 1, 'en')),
    ).toContain('Spending is unchanged from last month.');

    const noHistory = buildMonthlyReport('2026-12', [
      row('2026-12-05T12:00:00.000Z', 'EXPENSE', 100_000),
    ]);
    expect(
      buildDeterministicSummary(noHistory, reportMoneyFormat('VND', 1, 'vi')),
    ).toContain('Tháng trước chưa có chi tiêu để so sánh.');
  });
});
