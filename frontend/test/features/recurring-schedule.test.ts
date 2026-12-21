import { translate } from '@/i18n/core';
import {
  dateInputToIso,
  formatOccurrenceDate,
  normalizeRecurringFrequency,
  parseDateInput,
  recurrenceLabel,
  recurringRuleTitle,
  reminderLeadLabel,
  todayDateInput,
  utcDateInput,
} from '@/features/recurring/utils/schedule';

const t = (language: 'en' | 'vi') => {
  return (key: string, params?: Record<string, string | number>) =>
    translate(language, key, params);
};

describe('recurring schedule helpers', () => {
  it('formats and validates YYYY-MM-DD date input', () => {
    expect(todayDateInput(new Date(2026, 11, 21, 15, 30))).toBe('2026-12-21');
    expect(todayDateInput(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
    expect(parseDateInput('2024-02-29')).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(parseDateInput('2026-02-29')).toBeNull();
    expect(parseDateInput('2026-13-01')).toBeNull();
    expect(parseDateInput('25/12/2026')).toBeNull();
    expect(dateInputToIso('2026-12-25')).toBe('2026-12-25T00:00:00.000Z');
    expect(dateInputToIso('2026-02-30')).toBeNull();
    expect(utcDateInput('2026-12-25T00:00:00.000Z')).toBe('2026-12-25');
    expect(utcDateInput('2026-12-25T20:00:00.000Z')).toBe('2026-12-25');
    expect(utcDateInput('not-a-date')).toBe('');
  });

  it('formats occurrence dates in the user locale', () => {
    expect(formatOccurrenceDate('2026-12-25T00:00:00.000Z', 'en-US')).toBe(
      'Dec 25, 2026',
    );
    expect(formatOccurrenceDate('invalid')).toBe('—');
  });

  it('labels simple and repeated frequencies', () => {
    expect(normalizeRecurringFrequency('YEARLY')).toBe('YEARLY');
    expect(normalizeRecurringFrequency('unknown')).toBe('MONTHLY');

    expect(recurrenceLabel('MONTHLY', 1, t('en'))).toBe('Monthly');
    expect(recurrenceLabel('WEEKLY', 2, t('en'))).toBe('Every 2 weeks');
    expect(recurrenceLabel('MONTHLY', 3, t('vi'))).toBe('Mỗi 3 tháng');
    expect(recurrenceLabel('unknown', 0, t('en'))).toBe('Monthly');
  });

  it('labels reminder lead days including the due date', () => {
    expect(reminderLeadLabel(0, t('en'))).toBe('Remind on due date');
    expect(reminderLeadLabel(1, t('en'))).toBe('Remind 1 day before');
    expect(reminderLeadLabel(3, t('en'))).toBe('Remind 3 days before');
    expect(reminderLeadLabel(0, t('vi'))).toBe('Nhắc vào ngày đến hạn');
    expect(reminderLeadLabel(1, t('vi'))).toBe('Nhắc trước 1 ngày');
    expect(reminderLeadLabel(2, t('vi'))).toBe('Nhắc trước 2 ngày');
    expect(reminderLeadLabel(-5, t('en'))).toBe('Remind 1 day before');
  });

  it('uses the note, then category name, then default as the title', () => {
    expect(
      recurringRuleTitle(
        { note: '  Monthly rent ', category: { name: 'Housing' } },
        t('en'),
      ),
    ).toBe('Monthly rent');
    expect(
      recurringRuleTitle(
        { note: '  ', category: { name: 'Housing' } },
        t('en'),
      ),
    ).toBe('Housing');
    expect(recurringRuleTitle({ note: null, category: null }, t('vi'))).toBe(
      'Giao dịch định kỳ',
    );
  });
});
