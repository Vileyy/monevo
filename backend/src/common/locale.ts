/** The two languages the app and the API content ship in. */
export type AppLocale = 'en' | 'vi';

/**
 * `Accept-Language: vi-VN,vi;q=0.9` → `vi`; anything else falls back to English.
 * The app sends this header on every request (see `services/api/client.ts`).
 */
export function localeFromHeader(
  acceptLanguage: string | undefined | null,
): AppLocale {
  const primary = acceptLanguage?.split(',')[0]?.split('-')[0]?.trim();
  return primary?.toLowerCase() === 'vi' ? 'vi' : 'en';
}

/** Picks the localized variant of a literal pair. */
export function pickLocalized(
  value: { en: string; vi: string },
  locale: AppLocale,
): string {
  return value[locale] ?? value.en;
}
