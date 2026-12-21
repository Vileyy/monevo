import type { TranslationParams } from '@/i18n/types';

type Translate = (key: string, params?: TranslationParams) => string;

export const RECURRING_FREQUENCIES = [
  'DAILY',
  'WEEKLY',
  'MONTHLY',
  'YEARLY',
] as const;

export type RecurringFrequency = (typeof RECURRING_FREQUENCIES)[number];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function normalizeRecurringFrequency(
  value: string | null | undefined,
): RecurringFrequency {
  const upper = (value ?? '').trim().toUpperCase();
  return (RECURRING_FREQUENCIES as readonly string[]).includes(upper)
    ? (upper as RecurringFrequency)
    : 'MONTHLY';
}

/** Local calendar day in YYYY-MM-DD, matching the date input label. */
export function todayDateInput(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export interface DateInputParts {
  year: number;
  month: number;
  day: number;
}

export function parseDateInput(value: string): DateInputParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** API dates are UTC midnights; show their UTC calendar day in the input. */
export function utcDateInput(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return `${parsed.getUTCFullYear()}-${pad2(parsed.getUTCMonth() + 1)}-${pad2(parsed.getUTCDate())}`;
}

/** Input YYYY-MM-DD to the UTC midnight ISO string the API stores. */
export function dateInputToIso(value: string): string | null {
  const parts = parseDateInput(value);
  if (!parts) return null;
  return new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day),
  ).toISOString();
}

export function formatOccurrenceDate(
  iso: string,
  locale: string = 'en-US',
): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  const local = new Date(
    parsed.getUTCFullYear(),
    parsed.getUTCMonth(),
    parsed.getUTCDate(),
  );
  return local.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function recurrenceLabel(
  frequency: string,
  interval: number,
  t: Translate,
): string {
  const freq = normalizeRecurringFrequency(frequency);
  const count = Number.isInteger(interval) && interval > 0 ? interval : 1;
  const base = t(`recurring.frequency.${freq.toLowerCase()}`);
  if (count === 1) return base;
  return t('recurring.frequency.every', {
    count,
    unit: t(`recurring.unit.${freq.toLowerCase()}`),
  });
}

export function reminderLeadLabel(days: number, t: Translate): string {
  const lead = Number.isFinite(days) && days >= 0 ? Math.floor(days) : 1;
  if (lead === 0) return t('recurring.remindOnDay');
  if (lead === 1) return t('recurring.remindBeforeOne');
  return t('recurring.remindBeforeMany', { days: lead });
}

export function recurringRuleTitle(
  rule: { note?: string | null; category?: { name?: string | null } | null },
  t: Translate,
): string {
  const note = rule.note?.trim();
  if (note) return note;
  const categoryName = rule.category?.name?.trim();
  if (categoryName) return categoryName;
  return t('recurring.defaultTitle');
}
