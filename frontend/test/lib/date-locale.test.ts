import { formatDateLabel } from '@/lib/date-label';
import { formatRangeLabel } from '@/lib/date-range';

describe('date labels in Vietnamese', () => {
  it('renders weekday, day and month locally', () => {
    expect(formatDateLabel(new Date(2026, 9, 26), 'vi-VN')).toBe(
      'T2, 26 thg 10',
    );
    expect(formatDateLabel(new Date(2026, 9, 26), 'vi')).toBe('T2, 26 thg 10');
  });

  it('formats a same-day range', () => {
    expect(
      formatRangeLabel(new Date(2026, 9, 26), new Date(2026, 9, 26), 'vi-VN'),
    ).toBe('26 thg 10, 2026');
  });

  it('formats a range inside one month', () => {
    expect(
      formatRangeLabel(new Date(2026, 9, 1), new Date(2026, 9, 15), 'vi-VN'),
    ).toBe('1 thg 10 – 15, 2026');
  });

  it('formats a range across months', () => {
    expect(
      formatRangeLabel(new Date(2026, 9, 26), new Date(2026, 10, 2), 'vi-VN'),
    ).toBe('26 thg 10 – 2 thg 11, 2026');
  });
});
