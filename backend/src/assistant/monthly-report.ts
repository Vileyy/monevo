import { toMoneyNumber, type MoneyValue } from '../common/money';

export const MONTH_KEY_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

export interface ReportTransactionRow {
  amount: MoneyValue;
  type: string;
  date: Date | string;
  categoryId: string;
  category?: { name: string; icon?: string | null } | null;
}

export interface ReportCategory {
  categoryId: string;
  name: string;
  icon: string | null;
  amount: number;
  count: number;
}

export interface MonthlyReport {
  month: string;
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
  categories: ReportCategory[];
  previousMonth: string;
  previousTotalIncome: number;
  previousTotalExpense: number;
  incomeChange: number;
  expenseChange: number;
  incomeChangePercent: number | null;
  expenseChangePercent: number | null;
  isEmpty: boolean;
}

export function formatMonthKey(year: number, month: number): string {
  // Date.UTC normalises month 0 to December of the previous year.
  const date = new Date(Date.UTC(year, month - 1, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function parseMonthKey(
  month: string,
): { year: number; month: number } | null {
  const match = MONTH_KEY_PATTERN.exec(month);
  if (!match) return null;
  const year = Number(match[1]);
  const parsedMonth = Number(match[2]);
  if (!Number.isInteger(year) || year < 1970 || year > 9999) return null;
  return { year, month: parsedMonth };
}

export function currentMonthKey(now: Date = new Date()): string {
  return formatMonthKey(now.getUTCFullYear(), now.getUTCMonth() + 1);
}

/**
 * UTC boundaries for the month and the one before it. The app stores calendar
 * dates; UTC keeps the report deterministic across server time zones.
 */
export function monthBounds(month: string): {
  start: Date;
  end: Date;
  previousStart: Date;
  previousMonth: string;
} | null {
  const parsed = parseMonthKey(month);
  if (!parsed) return null;
  return {
    start: new Date(Date.UTC(parsed.year, parsed.month - 1, 1)),
    end: new Date(Date.UTC(parsed.year, parsed.month, 1)),
    previousStart: new Date(Date.UTC(parsed.year, parsed.month - 2, 1)),
    previousMonth: formatMonthKey(parsed.year, parsed.month - 1),
  };
}

function toDate(value: Date | string): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function changePercent(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Pure aggregation: every total comes from the user's rows passed in, so the
 * caller only has to scope the query by userId.
 */
export function buildMonthlyReport(
  month: string,
  rows: ReportTransactionRow[],
): MonthlyReport {
  const bounds = monthBounds(month);
  if (!bounds) {
    throw new Error(`Invalid month key: ${month}`);
  }

  let totalIncome = 0;
  let totalExpense = 0;
  let transactionCount = 0;
  let previousTotalIncome = 0;
  let previousTotalExpense = 0;
  const categories = new Map<string, ReportCategory>();

  for (const row of rows) {
    const date = toDate(row.date);
    if (!date) continue;
    const amount = toMoneyNumber(row.amount);

    if (date >= bounds.start && date < bounds.end) {
      if (row.type !== 'INCOME' && row.type !== 'EXPENSE') continue;
      transactionCount += 1;
      if (row.type === 'INCOME') {
        totalIncome += amount;
        continue;
      }
      totalExpense += amount;
      const existing = categories.get(row.categoryId);
      if (existing) {
        existing.amount += amount;
        existing.count += 1;
      } else {
        categories.set(row.categoryId, {
          categoryId: row.categoryId,
          name: row.category?.name ?? '',
          icon: row.category?.icon ?? null,
          amount,
          count: 1,
        });
      }
      continue;
    }

    if (date >= bounds.previousStart && date < bounds.start) {
      if (row.type === 'INCOME') previousTotalIncome += amount;
      if (row.type === 'EXPENSE') previousTotalExpense += amount;
    }
  }

  const categoryBreakdown = [...categories.values()].sort(
    (a, b) =>
      b.amount - a.amount ||
      a.name.localeCompare(b.name) ||
      a.categoryId.localeCompare(b.categoryId),
  );

  return {
    month,
    totalIncome,
    totalExpense,
    transactionCount,
    categories: categoryBreakdown,
    previousMonth: bounds.previousMonth,
    previousTotalIncome,
    previousTotalExpense,
    incomeChange: totalIncome - previousTotalIncome,
    expenseChange: totalExpense - previousTotalExpense,
    incomeChangePercent: changePercent(totalIncome, previousTotalIncome),
    expenseChangePercent: changePercent(totalExpense, previousTotalExpense),
    isEmpty: transactionCount === 0,
  };
}
