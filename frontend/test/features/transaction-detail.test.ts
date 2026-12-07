import {
  buildTransactionDetailRows,
  DETAIL_EMPTY_VALUE,
  detailAmountSign,
  formatDetailDateValue,
} from '@/features/transactions/utils/transaction-detail';

const dictionary: Record<string, string> = {
  'transactions.label.category': 'Category',
  'transactions.label.account': 'Account',
  'transactions.label.dateTime': 'Date & time',
  'transactions.label.note': 'Note',
  'transactions.detail.dateAt': '{date} at {time}',
  'transactions.other': 'Other',
};

const translate = (key: string, params?: Record<string, string | number>) =>
  (dictionary[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) =>
    String(params?.[name] ?? ''),
  );

const context = { locale: 'en-US', translate };

const baseTransaction = {
  type: 'INCOME',
  date: '2026-12-07T08:58:00',
  note: null,
  wallet: { id: 'w1', name: 'Cash', type: 'CASH' },
  category: { id: 'c1', name: 'Other income', icon: 'cash-outline' },
};

describe('Transaction detail rows', () => {
  it('builds the three required rows in order', () => {
    const rows = buildTransactionDetailRows(baseTransaction, context);

    expect(rows.map((row) => row.key)).toEqual(['category', 'account', 'date']);
    expect(rows[0]).toMatchObject({
      label: 'Category',
      value: 'Other income',
    });
    expect(rows[1]).toMatchObject({ label: 'Account', value: 'Cash' });
  });

  it('adds a trimmed note row only when a note exists', () => {
    const withNote = buildTransactionDetailRows(
      { ...baseTransaction, note: '  salary 11/2026  ' },
      context,
    );

    expect(withNote).toHaveLength(4);
    expect(withNote[3]).toEqual({
      key: 'note',
      label: 'Note',
      value: 'salary 11/2026',
    });

    const withoutNote = buildTransactionDetailRows(
      { ...baseTransaction, note: '   ' },
      context,
    );

    expect(withoutNote.map((row) => row.key)).not.toContain('note');
  });

  it('falls back when the category or wallet is missing', () => {
    const rows = buildTransactionDetailRows(
      { ...baseTransaction, category: undefined, wallet: undefined },
      context,
    );

    expect(rows[0].value).toBe('Other');
    expect(rows[1].value).toBe(DETAIL_EMPTY_VALUE);
  });

  it('renders the date on one line without the long weekday', () => {
    const value = formatDetailDateValue(baseTransaction.date, context);

    expect(value).not.toContain('\n');
    expect(value).toContain(' at ');
    expect(value).toContain('2026');
    expect(value).not.toContain('Monday');
  });

  it('returns a placeholder for an unparsable date', () => {
    expect(formatDetailDateValue('not-a-date', context)).toBe(
      DETAIL_EMPTY_VALUE,
    );
  });
});

describe('Transaction detail amount', () => {
  it('signs income and expense amounts', () => {
    expect(detailAmountSign(true)).toBe('+');
    expect(detailAmountSign(false)).toBe('−');
  });
});
