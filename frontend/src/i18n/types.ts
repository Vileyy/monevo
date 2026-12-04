export type LanguageCode = 'en' | 'vi';

export type TranslationParams = Record<string, string | number>;

export type Dictionary = Record<string, string>;

export interface LanguageOption {
  code: LanguageCode;
  /** Name of the language written in that language. */
  label: string;
  englishLabel: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    label: 'English',
    englishLabel: 'English',
    flag: '🇬🇧',
  },
  {
    code: 'vi',
    label: 'Tiếng Việt',
    englishLabel: 'Vietnamese',
    flag: '🇻🇳',
  },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';
