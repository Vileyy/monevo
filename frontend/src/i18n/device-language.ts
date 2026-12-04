import { getLocales } from 'expo-localization';
import { DEFAULT_LANGUAGE, LanguageCode } from './types';

export function normalizeLanguage(code?: string | null): LanguageCode {
  return code?.toLowerCase().startsWith('vi') ? 'vi' : DEFAULT_LANGUAGE;
}

/** Best-effort device language, used only when the user has not chosen one. */
export function getDeviceLanguage(): LanguageCode {
  try {
    return normalizeLanguage(getLocales()[0]?.languageCode);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}
