import { useCallback } from 'react';
import { useSettingsStore } from '@/store/settings.store';
import { getLocaleTag, translate } from './core';
import { TranslationParams } from './types';

export * from './core';
export * from './types';
export * from './device-language';

/**
 * Subscribes the component to the selected language and returns a translator
 * bound to it. Every screen that renders translated text must use this hook so
 * a language change re-renders immediately.
 */
export function useTranslation() {
  const language = useSettingsStore((state) => state.language);
  const setLanguage = useSettingsStore((state) => state.setLanguage);

  const translateForLanguage = useCallback(
    (key: string, params?: TranslationParams) =>
      translate(language, key, params),
    [language],
  );

  return {
    t: translateForLanguage,
    language,
    setLanguage,
    locale: getLocaleTag(language),
  };
}
