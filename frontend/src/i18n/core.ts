import { dictionaries } from './locales';
import { DEFAULT_LANGUAGE, LanguageCode, TranslationParams } from './types';

let currentLanguage: LanguageCode = DEFAULT_LANGUAGE;

/** Kept in sync by the settings store so non-React code can call `t()`. */
export function setI18nLanguage(language: LanguageCode) {
  currentLanguage = language;
}

export function getI18nLanguage(): LanguageCode {
  return currentLanguage;
}

export function getLocaleTag(language: LanguageCode = currentLanguage): string {
  return language === 'vi' ? 'vi-VN' : 'en-US';
}

export function interpolate(
  template: string,
  params?: TranslationParams,
): string {
  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value === undefined ? match : String(value);
  });
}

/**
 * Looks up a key in the chosen language, falls back to English, then to the
 * key itself so a missing translation is obvious but never crashes a screen.
 */
export function translate(
  language: LanguageCode,
  key: string,
  params?: TranslationParams,
): string {
  const template = dictionaries[language]?.[key] ?? dictionaries.en[key] ?? key;
  return interpolate(template, params);
}

export function t(key: string, params?: TranslationParams): string {
  return translate(currentLanguage, key, params);
}
