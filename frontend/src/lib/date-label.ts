const WEEKDAYS = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'],
};

const MONTHS = {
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

function languageKey(locale: string): 'en' | 'vi' {
  return locale.toLowerCase().startsWith('vi') ? 'vi' : 'en';
}

/** "Mon, 26 Oct" in en-US, "T2, 26 thg 10" in vi-VN. */
export function formatDateLabel(date: Date, locale = 'en-US'): string {
  const key = languageKey(locale);
  return `${WEEKDAYS[key][date.getDay()]}, ${date.getDate()} ${MONTHS[key][date.getMonth()]}`;
}
