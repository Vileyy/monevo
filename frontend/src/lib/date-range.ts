export interface CalendarCell {
  day: number;
  date: Date;
  isAdjacent: boolean;
}

const SHORT_MONTHS = {
  en: [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
  vi: [
    'thg 1',
    'thg 2',
    'thg 3',
    'thg 4',
    'thg 5',
    'thg 6',
    'thg 7',
    'thg 8',
    'thg 9',
    'thg 10',
    'thg 11',
    'thg 12',
  ],
};

function monthLabel(month: number, locale: string): string {
  const key = locale.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  return SHORT_MONTHS[key][month];
}

function dayLabel(month: number, day: number, locale: string): string {
  return locale.toLowerCase().startsWith('vi')
    ? `${day} ${monthLabel(month, locale)}`
    : `${monthLabel(month, locale)} ${day}`;
}

/**
 * Sunday-first calendar matrix. Empty leading/trailing slots are filled with
 * adjacent-month days so every row has 7 cells.
 */
export function buildCalendarWeeks(
  year: number,
  month: number,
): CalendarCell[][] {
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = 0; i < firstDayOfWeek; i++) {
    const day = daysInPrevMonth - firstDayOfWeek + 1 + i;
    cells.push({ day, isAdjacent: true, date: new Date(year, month - 1, day) });
  }

  for (let day = 1; day <= daysInCurrentMonth; day++) {
    cells.push({ day, isAdjacent: false, date: new Date(year, month, day) });
  }

  const remaining = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= remaining; day++) {
    cells.push({ day, isAdjacent: true, date: new Date(year, month + 1, day) });
  }

  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return weeks;
}

export function formatRangeLabel(
  start: Date | null,
  end: Date | null,
  locale = 'en-US',
): string {
  if (!start) return '--';

  const effectiveEnd = end ?? start;
  const sameDay =
    start.getFullYear() === effectiveEnd.getFullYear() &&
    start.getMonth() === effectiveEnd.getMonth() &&
    start.getDate() === effectiveEnd.getDate();

  if (sameDay) {
    return `${dayLabel(start.getMonth(), start.getDate(), locale)}, ${start.getFullYear()}`;
  }

  if (
    start.getFullYear() === effectiveEnd.getFullYear() &&
    start.getMonth() === effectiveEnd.getMonth()
  ) {
    return `${dayLabel(start.getMonth(), start.getDate(), locale)} – ${effectiveEnd.getDate()}, ${start.getFullYear()}`;
  }

  if (start.getFullYear() === effectiveEnd.getFullYear()) {
    return `${dayLabel(start.getMonth(), start.getDate(), locale)} – ${dayLabel(effectiveEnd.getMonth(), effectiveEnd.getDate(), locale)}, ${start.getFullYear()}`;
  }

  return `${dayLabel(start.getMonth(), start.getDate(), locale)}, ${start.getFullYear()} – ${dayLabel(effectiveEnd.getMonth(), effectiveEnd.getDate(), locale)}, ${effectiveEnd.getFullYear()}`;
}
