import {
  createCsvDateFormatter,
  createCsvRowFormatter,
  csvMoneyFormat,
  escapeCsvField,
  formatCsvAmount,
} from '../../src/transactions/transaction-csv';

describe('transaction CSV formatting', () => {
  it('escapes separators, quotes and line breaks per RFC 4180', () => {
    expect(escapeCsvField('Coffee')).toBe('Coffee');
    expect(escapeCsvField('Áo khoác, size M')).toBe('"Áo khoác, size M"');
    expect(escapeCsvField('He said "hi"')).toBe('"He said ""hi"""');
    expect(escapeCsvField('line one\nline two')).toBe('"line one\nline two"');
    expect(escapeCsvField('  padded  ')).toBe('"  padded  "');
    expect(escapeCsvField(null)).toBe('');
    expect(escapeCsvField(undefined)).toBe('');
  });

  it('formats the date in the user time zone, not raw UTC', () => {
    const format = createCsvDateFormatter('Asia/Ho_Chi_Minh');
    expect(format('2026-11-30T17:30:00.000Z')).toBe('2026-12-01');
    expect(format(new Date('2026-12-01T03:00:00.000Z'))).toBe('2026-12-01');
    expect(format('not-a-date')).toBe('');
  });

  it('falls back to the UTC day when the zone is missing or unknown', () => {
    expect(createCsvDateFormatter()('2026-11-30T17:30:00.000Z')).toBe(
      '2026-11-30',
    );
    expect(
      createCsvDateFormatter('Not/AZone')('2026-11-30T17:30:00.000Z'),
    ).toBe('2026-11-30');
  });

  it('defaults to raw VND amounts with no decimals', () => {
    expect(csvMoneyFormat()).toEqual({
      currency: 'VND',
      rate: 1,
      precision: 0,
    });
    expect(formatCsvAmount(45000)).toBe('45000');
    expect(formatCsvAmount({ toString: () => '999.99' })).toBe('1000');
    expect(formatCsvAmount(null)).toBe('0');
  });

  it('converts stored VND amounts into the display currency', () => {
    const usd = csvMoneyFormat('usd', 0.0000391);
    expect(usd).toEqual({ currency: 'USD', rate: 0.0000391, precision: 2 });
    expect(formatCsvAmount(1000000, usd)).toBe('39.10');
    expect(formatCsvAmount('1234.5', csvMoneyFormat('VND'))).toBe('1235');
  });

  it('never scales VND and ignores a missing rate', () => {
    expect(csvMoneyFormat('VND', 5)).toEqual({
      currency: 'VND',
      rate: 1,
      precision: 0,
    });
    expect(csvMoneyFormat('JPY', undefined)).toEqual({
      currency: 'JPY',
      rate: 1,
      precision: 0,
    });
    expect(csvMoneyFormat('EUR', 0)).toEqual({
      currency: 'EUR',
      rate: 1,
      precision: 2,
    });
  });

  it('builds one row from a transaction with wallet and category', () => {
    const toRow = createCsvRowFormatter({
      money: csvMoneyFormat('VND'),
      timeZone: 'Asia/Ho_Chi_Minh',
    });

    expect(
      toRow({
        amount: 45000,
        type: 'EXPENSE',
        note: 'Phở sáng',
        date: new Date('2026-12-01T03:00:00.000Z'),
        wallet: { name: 'Cash' },
        category: { name: 'Food' },
      }),
    ).toBe('2026-12-01,EXPENSE,45000,VND,Cash,Food,Phở sáng');
  });

  it('keeps an empty note as an empty trailing field', () => {
    const toRow = createCsvRowFormatter({
      money: csvMoneyFormat('USD', 0.00004),
      timeZone: 'UTC',
    });

    expect(
      toRow({
        amount: 10,
        type: 'INCOME',
        note: null,
        date: new Date('2026-12-02T00:00:00.000Z'),
        wallet: null,
        category: null,
      }),
    ).toBe('2026-12-02,INCOME,0.00,USD,,,');
  });
});
