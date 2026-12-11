import { toMoneyNumber, type MoneyValue } from '../common/money';

/** Leading BOM so Excel on Windows opens the file as UTF-8 (Vietnamese notes). */
export const TRANSACTION_CSV_BOM = '\uFEFF';

export const TRANSACTION_CSV_HEADER =
  'Date,Type,Amount,Currency,Wallet,Category,Note';

export const DEFAULT_EXPORT_CURRENCY = 'VND';

/** Currencies the app shows without decimals. */
export const ZERO_DECIMAL_CURRENCIES = new Set(['VND', 'JPY', 'KRW']);

export type TransactionCsvRow = {
  amount: MoneyValue;
  type: string;
  note?: string | null;
  date: Date | string;
  wallet?: { name: string } | null;
  category?: { name: string } | null;
};

export type CsvMoneyFormat = {
  currency: string;
  /** Units of `currency` per 1 VND, the currency amounts are stored in. */
  rate: number;
  precision: number;
};

export type CsvRowFormatterOptions = {
  money?: CsvMoneyFormat;
  /** IANA zone (e.g. `Asia/Ho_Chi_Minh`) so the CSV day matches the app. */
  timeZone?: string | null;
};

/**
 * Amounts are stored in VND. The app exports them in the user's display
 * currency, so the caller supplies the same rate it shows on screen; without a
 * usable rate we fall back to VND rather than mislabeling the column.
 */
export function csvMoneyFormat(
  currency?: string | null,
  rate?: number | null,
): CsvMoneyFormat {
  const code = (currency ?? DEFAULT_EXPORT_CURRENCY).toUpperCase();
  const validRate =
    typeof rate === 'number' && Number.isFinite(rate) && rate > 0 ? rate : 1;
  return {
    currency: code,
    rate: code === DEFAULT_EXPORT_CURRENCY ? 1 : validRate,
    precision: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
  };
}

/**
 * RFC 4180 escaping: quote the field when it contains a separator, quote or
 * line break (or has leading/trailing spaces worth preserving) and double the
 * embedded quotes.
 */
export function escapeCsvField(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\r\n]/.test(text) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Calendar day in `timeZone` (the user's device zone) so a transaction created
 * at 00:30 local time does not slip to the previous day like a raw UTC slice.
 * Unknown zones fall back to the UTC day.
 */
export function createCsvDateFormatter(
  timeZone?: string | null,
): (value: Date | string) => string {
  let formatter: Intl.DateTimeFormat | null = null;
  if (timeZone) {
    try {
      formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      formatter = null;
    }
  }

  return (value: Date | string): string => {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return formatter ? formatter.format(date) : date.toISOString().slice(0, 10);
  };
}

export function formatCsvAmount(
  value: MoneyValue,
  format: CsvMoneyFormat = csvMoneyFormat(),
): string {
  return (toMoneyNumber(value) * format.rate).toFixed(format.precision);
}

/**
 * Builds the row formatter once per export so the date formatter (and its
 * time-zone lookup) is not rebuilt for every row.
 */
export function createCsvRowFormatter(
  options: CsvRowFormatterOptions = {},
): (row: TransactionCsvRow) => string {
  const money = options.money ?? csvMoneyFormat();
  const formatDate = createCsvDateFormatter(options.timeZone);

  return (row: TransactionCsvRow): string =>
    [
      escapeCsvField(formatDate(row.date)),
      escapeCsvField(row.type),
      escapeCsvField(formatCsvAmount(row.amount, money)),
      escapeCsvField(money.currency),
      escapeCsvField(row.wallet?.name),
      escapeCsvField(row.category?.name),
      escapeCsvField(row.note),
    ].join(',');
}
