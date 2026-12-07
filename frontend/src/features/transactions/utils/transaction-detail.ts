import type { Transaction } from '@/store/transaction.store';

export type DetailTranslate = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export type TransactionDetailRowKey = 'category' | 'account' | 'date' | 'note';

export interface TransactionDetailRow {
  key: TransactionDetailRowKey;
  label: string;
  value: string;
}

export type DetailTransaction = Pick<
  Transaction,
  'type' | 'date' | 'note' | 'wallet' | 'category'
>;

export interface TransactionDetailContext {
  locale: string;
  translate: DetailTranslate;
}

/** Fallback shown when the wallet row has no name to render. */
export const DETAIL_EMPTY_VALUE = '—';

export function detailAmountSign(isIncome: boolean) {
  return isIncome ? '+' : '−';
}

/**
 * One-line date label for the detail sheet. The weekday and month are
 * abbreviated so the value fits next to its label without wrapping, while the
 * wording still comes from the `transactions.detail.dateAt` translation.
 */
export function formatDetailDateValue(
  date: string | Date,
  { locale, translate }: TransactionDetailContext,
) {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return DETAIL_EMPTY_VALUE;

  const day = parsed.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const time = parsed.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return translate('transactions.detail.dateAt', { date: day, time });
}

/**
 * Label/value pairs rendered in the detail sheet card. The note row only
 * exists when the transaction carries one.
 */
export function buildTransactionDetailRows(
  transaction: DetailTransaction,
  context: TransactionDetailContext,
): TransactionDetailRow[] {
  const { translate } = context;

  const rows: TransactionDetailRow[] = [
    {
      key: 'category',
      label: translate('transactions.label.category'),
      value: transaction.category?.name || translate('transactions.other'),
    },
    {
      key: 'account',
      label: translate('transactions.label.account'),
      value: transaction.wallet?.name || DETAIL_EMPTY_VALUE,
    },
    {
      key: 'date',
      label: translate('transactions.label.dateTime'),
      value: formatDetailDateValue(transaction.date, context),
    },
  ];

  const note = transaction.note?.trim();
  if (note) {
    rows.push({
      key: 'note',
      label: translate('transactions.label.note'),
      value: note,
    });
  }

  return rows;
}
