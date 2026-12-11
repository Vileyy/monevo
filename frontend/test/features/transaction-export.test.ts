import {
  buildExportFileName,
  buildExportQueryParams,
  deviceTimeZone,
  formatExportDay,
  resolveExportRate,
  withUtf8Bom,
} from '../../src/features/transactions/utils/export-csv';

const range = {
  startDate: new Date(2026, 11, 1, 0, 0, 0, 0),
  endDate: new Date(2026, 11, 31, 23, 59, 59, 999),
};

describe('transaction export formatter', () => {
  it('formats days from the local calendar, not UTC', () => {
    expect(formatExportDay(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(formatExportDay(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('names a range export after both days', () => {
    expect(buildExportFileName(range)).toBe(
      'transactions-2026-12-01_to_2026-12-31.csv',
    );
  });

  it('collapses a single-day export to one date', () => {
    expect(
      buildExportFileName({
        startDate: new Date(2026, 11, 9, 0, 0),
        endDate: new Date(2026, 11, 9, 23, 59),
      }),
    ).toBe('transactions-2026-12-09.csv');
  });

  it('passes the active range, currency and display rate to the API', () => {
    expect(
      buildExportQueryParams(range, 'USD', { USD: 0.0000391 }, 'UTC'),
    ).toEqual({
      startDate: range.startDate.toISOString(),
      endDate: range.endDate.toISOString(),
      currency: 'USD',
      rate: 0.0000391,
      timeZone: 'UTC',
    });
  });

  it('reports the device time zone and falls back to UTC', () => {
    expect(deviceTimeZone()).toMatch(/^[A-Za-z0-9_+\-/]+$/);
    expect(buildExportQueryParams(range, 'VND', {})).toMatchObject({
      currency: 'VND',
      rate: 1,
      timeZone: deviceTimeZone(),
    });
  });

  it('exports raw VND when the display rate is missing', () => {
    expect(buildExportQueryParams(range, 'USD', {}, 'UTC')).toEqual({
      startDate: range.startDate.toISOString(),
      endDate: range.endDate.toISOString(),
      currency: 'VND',
      rate: 1,
      timeZone: 'UTC',
    });
    expect(
      buildExportQueryParams(range, 'EUR', { EUR: 0 }, 'UTC'),
    ).toMatchObject({
      currency: 'VND',
      rate: 1,
    });
  });

  it('always uses a unit rate for VND', () => {
    expect(resolveExportRate('VND', {})).toBe(1);
    expect(
      buildExportQueryParams(range, 'VND', { VND: 5 }, 'UTC'),
    ).toMatchObject({
      currency: 'VND',
      rate: 1,
    });
  });

  it('guarantees exactly one UTF-8 BOM', () => {
    expect(withUtf8Bom('Date,Type\n')).toBe('\uFEFFDate,Type\n');
    expect(withUtf8Bom('\uFEFFDate,Type\n')).toBe('\uFEFFDate,Type\n');
    expect(withUtf8Bom('\uFEFF\uFEFFDate\n')).toBe('\uFEFFDate\n');
  });
});
