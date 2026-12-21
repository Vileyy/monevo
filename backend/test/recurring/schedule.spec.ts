import {
  daysInUtcMonth,
  nextOccurrenceAfter,
  normalizeRecurringFrequency,
  normalizeUtcDay,
  recurringClientId,
  utcDateKey,
} from '../../src/recurring/schedule';

function utc(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

describe('recurring schedule math', () => {
  it('normalizes date-only UTC days and rejects invalid values', () => {
    expect(normalizeUtcDay('2026-12-25T18:30:00.000Z')).toEqual(
      utc('2026-12-25'),
    );
    expect(normalizeUtcDay(null)).toBeNull();
    expect(normalizeUtcDay('not-a-date')).toBeNull();
    expect(normalizeRecurringFrequency(' monthly ')).toBe('MONTHLY');
    expect(normalizeRecurringFrequency('WEEKLY')).toBe('WEEKLY');
    expect(normalizeRecurringFrequency('HOURLY')).toBeNull();
    expect(utcDateKey(utc('2026-01-05'))).toBe('2026-01-05');
    expect(daysInUtcMonth(2024, 2)).toBe(29);
    expect(daysInUtcMonth(2025, 2)).toBe(28);
  });

  it('clamps monthly occurrences to month end and keeps the anchor day', () => {
    const start = utc('2024-01-31');
    const feb = nextOccurrenceAfter(start, 'MONTHLY', 1, start);
    expect(feb).toEqual(utc('2024-02-29'));
    const mar = nextOccurrenceAfter(start, 'MONTHLY', 1, feb as Date);
    expect(mar).toEqual(utc('2024-03-31'));
    const apr = nextOccurrenceAfter(start, 'MONTHLY', 1, mar as Date);
    expect(apr).toEqual(utc('2024-04-30'));
    const may = nextOccurrenceAfter(start, 'MONTHLY', 1, apr as Date);
    expect(may).toEqual(utc('2024-05-31'));
  });

  it('handles non-leap February and multi-month intervals', () => {
    const start = utc('2026-01-31');
    expect(nextOccurrenceAfter(start, 'MONTHLY', 1, start)).toEqual(
      utc('2026-02-28'),
    );
    expect(nextOccurrenceAfter(start, 'MONTHLY', 2, start)).toEqual(
      utc('2026-03-31'),
    );
    const nov30 = utc('2026-11-30');
    expect(nextOccurrenceAfter(nov30, 'MONTHLY', 2, nov30)).toEqual(
      utc('2027-01-30'),
    );
  });

  it('keeps leap-day yearly schedules anchored to Feb 29', () => {
    const start = utc('2024-02-29');
    const y2025 = nextOccurrenceAfter(start, 'YEARLY', 1, start);
    expect(y2025).toEqual(utc('2025-02-28'));
    const y2026 = nextOccurrenceAfter(start, 'YEARLY', 1, y2025 as Date);
    expect(y2026).toEqual(utc('2026-02-28'));
    const y2027 = nextOccurrenceAfter(start, 'YEARLY', 1, y2026 as Date);
    expect(y2027).toEqual(utc('2027-02-28'));
    const y2028 = nextOccurrenceAfter(start, 'YEARLY', 1, y2027 as Date);
    expect(y2028).toEqual(utc('2028-02-29'));
  });

  it('adds daily and weekly intervals', () => {
    const start = utc('2026-12-30');
    expect(nextOccurrenceAfter(start, 'DAILY', 3, start)).toEqual(
      utc('2027-01-02'),
    );
    expect(nextOccurrenceAfter(start, 'WEEKLY', 2, start)).toEqual(
      utc('2027-01-13'),
    );
  });

  it('rejects invalid frequency, interval or dates', () => {
    const start = utc('2026-12-01');
    expect(nextOccurrenceAfter(start, 'HOURLY', 1, start)).toBeNull();
    expect(nextOccurrenceAfter(start, 'DAILY', 0, start)).toBeNull();
    expect(nextOccurrenceAfter(start, 'DAILY', 1.5, start)).toBeNull();
    expect(
      nextOccurrenceAfter(new Date('invalid'), 'DAILY', 1, start),
    ).toBeNull();
  });

  it('derives a deterministic transaction clientId per rule and occurrence', () => {
    expect(recurringClientId('rule-1', utc('2026-12-25'))).toBe(
      'recurring:rule-1:2026-12-25',
    );
  });
});
