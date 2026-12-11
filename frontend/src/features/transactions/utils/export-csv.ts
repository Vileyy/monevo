import type { CurrencyCode } from '@/lib/currencies';
import { BASE_CURRENCY, type RateMap } from '@/lib/currency-conversion';

export interface ExportRange {
  startDate: Date;
  endDate: Date;
}

export interface ExportQueryParams {
  startDate: string;
  endDate: string;
  /** Currency the CSV amounts should be written in. */
  currency: CurrencyCode;
  /** Units of `currency` per 1 VND, the currency amounts are stored in. */
  rate: number;
  /** IANA zone so the CSV day matches what the app shows. */
  timeZone: string;
}

export const CSV_MIME_TYPE = 'text/csv';
export const CSV_UTI = 'public.comma-separated-values-text';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar day, matching what the date picker shows. */
export function formatExportDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * `transactions-2026-12-01_to_2026-12-31.csv`, collapsing to a single day when
 * the range starts and ends on the same date.
 */
export function buildExportFileName(range: ExportRange): string {
  const start = formatExportDay(range.startDate);
  const end = formatExportDay(range.endDate);
  return start === end
    ? `transactions-${start}.csv`
    : `transactions-${start}_to_${end}.csv`;
}

/** Units of `currency` per VND, or null when the app has no rate yet. */
export function resolveExportRate(
  currency: CurrencyCode,
  rates: RateMap,
): number | null {
  if (currency === BASE_CURRENCY) return 1;
  const rate = rates[currency];
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0
    ? rate
    : null;
}

/**
 * Device IANA zone (`Asia/Ho_Chi_Minh`), or UTC when the runtime cannot report
 * one, so the CSV Date column matches the calendar the app displays.
 */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/**
 * Query string for `GET /transactions/export`, reusing the active range. The
 * API converts VND amounts with `rate`; without one it exports raw VND instead
 * of mislabeling the currency column.
 */
export function buildExportQueryParams(
  range: ExportRange,
  currency: CurrencyCode,
  rates: RateMap,
  timeZone: string = deviceTimeZone(),
): ExportQueryParams {
  const rate = resolveExportRate(currency, rates);
  return {
    startDate: range.startDate.toISOString(),
    endDate: range.endDate.toISOString(),
    currency: rate === null ? BASE_CURRENCY : currency,
    rate: rate ?? 1,
    timeZone,
  };
}

/**
 * The API already prefixes a BOM, but a text response that goes through a JSON
 * transform can lose it. Guarantee exactly one so Excel detects UTF-8.
 */
export function withUtf8Bom(csv: string): string {
  const body = csv.replace(/^\uFEFF+/, '');
  return `\uFEFF${body}`;
}
