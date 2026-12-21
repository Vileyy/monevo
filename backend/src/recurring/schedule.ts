export const RECURRING_FREQUENCIES = [
  'DAILY',
  'WEEKLY',
  'MONTHLY',
  'YEARLY',
] as const;

export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

export function normalizeRecurringFrequency(
  value: string | null | undefined,
): RecurringFrequency | null {
  const upper = (value ?? '').trim().toUpperCase();
  return (RECURRING_FREQUENCIES as readonly string[]).includes(upper)
    ? (upper as RecurringFrequency)
    : null;
}

/** Calendar date in UTC at midnight; null for missing or unparsable values. */
export function normalizeUtcDay(
  value: Date | string | null | undefined,
): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function utcDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function daysInUtcMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + days,
    ),
  );
}

/**
 * Next scheduled date strictly after `occurrence`, keeping the anchor day of
 * `startDate` so Jan 31 stays the 31st after February clamps to the 28th/29th.
 */
export function nextOccurrenceAfter(
  startDate: Date,
  frequency: string,
  interval: number,
  occurrence: Date,
): Date | null {
  const freq = normalizeRecurringFrequency(frequency);
  if (!freq) return null;
  if (!Number.isInteger(interval) || interval < 1) return null;
  const anchor = normalizeUtcDay(startDate);
  const current = normalizeUtcDay(occurrence);
  if (!anchor || !current) return null;

  switch (freq) {
    case 'DAILY':
      return addUtcDays(current, interval);
    case 'WEEKLY':
      return addUtcDays(current, interval * 7);
    case 'MONTHLY': {
      const targetIndex =
        current.getUTCFullYear() * 12 + current.getUTCMonth() + interval;
      const year = Math.floor(targetIndex / 12);
      const month = (targetIndex % 12) + 1;
      const day = Math.min(anchor.getUTCDate(), daysInUtcMonth(year, month));
      return new Date(Date.UTC(year, month - 1, day));
    }
    case 'YEARLY': {
      const anchorMonth = anchor.getUTCMonth() + 1;
      const year = current.getUTCFullYear() + interval;
      const day = Math.min(
        anchor.getUTCDate(),
        daysInUtcMonth(year, anchorMonth),
      );
      return new Date(Date.UTC(year, anchorMonth - 1, day));
    }
  }
}

/** Deterministic Transaction.clientId so a replay can never duplicate a row. */
export function recurringClientId(ruleId: string, occurrence: Date): string {
  return `recurring:${ruleId}:${utcDateKey(occurrence)}`;
}
