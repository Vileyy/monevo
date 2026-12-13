import { en, vi } from '@/i18n/locales';
import { LanguageCode } from '@/i18n/types';
import { translate } from '@/i18n/core';

const dictionaries: Record<LanguageCode, Record<string, string>> = { en, vi };

function placeholders(value: string): string[] {
  return (value.match(/\{(\w+)\}/g) ?? []).sort();
}

describe('translation dictionaries', () => {
  const enKeys = Object.keys(en);
  const viKeys = Object.keys(vi);

  it('has the same keys in Vietnamese and English', () => {
    expect(enKeys.filter((key) => !(key in vi))).toEqual([]);
    expect(viKeys.filter((key) => !(key in en))).toEqual([]);
  });

  it('never ships an empty string', () => {
    for (const [language, dictionary] of Object.entries(dictionaries)) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect({ language, key, empty: value.trim().length === 0 }).toEqual({
          language,
          key,
          empty: false,
        });
      }
    }
  });

  it('keeps the same interpolation placeholders in both languages', () => {
    for (const key of enKeys) {
      expect({ key, placeholders: placeholders(vi[key]) }).toEqual({
        key,
        placeholders: placeholders(en[key]),
      });
    }
  });

  it('resolves every key in both languages instead of falling back to the key', () => {
    for (const language of ['en', 'vi'] as LanguageCode[]) {
      for (const key of enKeys) {
        expect({ language, key, value: translate(language, key) }).not.toEqual({
          language,
          key,
          value: key,
        });
        expect(dictionaries[language][key]).toBeDefined();
      }
    }
  });

  it('translates the API error codes the backend can send', () => {
    const backendCodes = [
      'INSUFFICIENT_BALANCE',
      'AMOUNT_TOO_LARGE',
      'WALLET_NOT_FOUND',
      'CATEGORY_NOT_FOUND',
      'TRANSACTION_NOT_FOUND',
      'REMINDER_NOT_FOUND',
      'BUDGET_NOT_FOUND',
      'USER_NOT_FOUND',
      'CATEGORY_TYPE_MISMATCH',
      'CATEGORY_ARCHIVED',
      'CATEGORY_REASSIGN_INVALID',
      'CATEGORY_IN_USE',
      'SYSTEM_CATEGORY_LOCKED',
      'NO_WALLET_FOR_PAYMENT',
      'EMAIL_ALREADY_EXISTS',
    ];
    const camel = (code: string) =>
      code
        .toLowerCase()
        .replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());

    for (const code of backendCodes) {
      const key = `api.errors.${camel(code)}`;
      expect({ code, en: en[key] }).not.toEqual({ code, en: undefined });
      expect({ code, vi: vi[key] }).not.toEqual({ code, vi: undefined });
    }
  });
});
