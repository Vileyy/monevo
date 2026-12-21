import type { AppLocale } from '../common/locale';
import { DISPLAY_CURRENCIES } from '../common/money';
import type { MonthlyReport } from './monthly-report';

const ZERO_DECIMAL_CURRENCIES = new Set(['VND', 'JPY', 'KRW']);

export interface ReportMoneyFormat {
  currency: string;
  /** Units of `currency` per 1 VND. */
  rate: number;
  locale: AppLocale;
}

/** Mirrors the export currency rules: unknown codes fall back to raw VND. */
export function reportMoneyFormat(
  currency: string | undefined,
  rate: number | undefined,
  locale: AppLocale,
): ReportMoneyFormat {
  const upper = (currency ?? 'VND').toUpperCase();
  const supported = (DISPLAY_CURRENCIES as readonly string[]).includes(upper);
  const code = supported ? upper : 'VND';
  const validRate =
    typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : 1;
  return {
    currency: code,
    rate: code === 'VND' ? 1 : validRate,
    locale,
  };
}

export function formatReportMoney(
  baseAmount: number,
  format: ReportMoneyFormat,
): string {
  const precision = ZERO_DECIMAL_CURRENCIES.has(format.currency) ? 0 : 2;
  const factor = 10 ** precision;
  const converted = Math.round(baseAmount * format.rate * factor) / factor || 0;
  return new Intl.NumberFormat(format.locale === 'vi' ? 'vi-VN' : 'en-US', {
    style: 'currency',
    currency: format.currency,
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  })
    .format(converted)
    .replace(/\u00a0/g, ' ');
}

function monthLabel(month: string): string {
  const [year, monthNumber] = month.split('-');
  return `${Number(monthNumber)}/${year}`;
}

function comparisonSentence(
  report: MonthlyReport,
  format: ReportMoneyFormat,
): string {
  const vi = format.locale === 'vi';
  if (report.previousTotalExpense <= 0) {
    if (report.totalExpense > 0) {
      return vi
        ? 'Tháng trước chưa có chi tiêu để so sánh.'
        : 'No spending last month to compare with.';
    }
    return vi
      ? 'Tháng này bạn chưa chi tiêu.'
      : 'You have not spent anything this month.';
  }

  if (report.expenseChange === 0) {
    return vi
      ? 'Chi tiêu không đổi so với tháng trước.'
      : 'Spending is unchanged from last month.';
  }

  const amount = formatReportMoney(Math.abs(report.expenseChange), format);
  const percent = Math.abs(report.expenseChangePercent ?? 0);
  if (report.expenseChange > 0) {
    return vi
      ? `Chi tiêu tăng ${amount} (${percent}%) so với tháng trước.`
      : `Spending is up ${amount} (${percent}%) from last month.`;
  }
  return vi
    ? `Chi tiêu giảm ${amount} (${percent}%) so với tháng trước.`
    : `Spending is down ${amount} (${percent}%) from last month.`;
}

/** Deterministic localized summary used when the AI provider is unavailable. */
export function buildDeterministicSummary(
  report: MonthlyReport,
  format: ReportMoneyFormat,
): string {
  const vi = format.locale === 'vi';
  const label = monthLabel(report.month);
  const income = formatReportMoney(report.totalIncome, format);
  const expense = formatReportMoney(report.totalExpense, format);

  if (report.isEmpty) {
    return vi
      ? `Tháng ${label} chưa có giao dịch nào. Tháng trước bạn thu ${formatReportMoney(report.previousTotalIncome, format)} và chi ${formatReportMoney(report.previousTotalExpense, format)}.`
      : `No transactions in ${label} yet. Last month you received ${formatReportMoney(report.previousTotalIncome, format)} and spent ${formatReportMoney(report.previousTotalExpense, format)}.`;
  }

  const parts = [
    vi
      ? `Tháng ${label} bạn thu ${income} và chi ${expense}.`
      : `In ${label} you received ${income} and spent ${expense}.`,
    comparisonSentence(report, format),
  ];

  const top = report.categories[0];
  if (top) {
    const topAmount = formatReportMoney(top.amount, format);
    parts.push(
      vi
        ? `Danh mục chi nhiều nhất: ${top.name} (${topAmount}).`
        : `Top spending category: ${top.name} (${topAmount}).`,
    );
  }

  return parts.join(' ');
}
