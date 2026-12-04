import {
  getI18nLanguage,
  getLocaleTag,
  interpolate,
  setI18nLanguage,
  t,
  translate,
} from '@/i18n/core';
import { normalizeLanguage } from '@/i18n/device-language';
import { en, vi } from '@/i18n/locales';
import { useSettingsStore } from '@/store/settings.store';

describe('i18n', () => {
  beforeEach(() => {
    setI18nLanguage('en');
  });

  it('translates a key for the chosen language', () => {
    expect(translate('en', 'tabs.home')).toBe('Home');
    expect(translate('vi', 'tabs.home')).toBe('Trang chủ');
  });

  it('falls back to English and then to the key itself', () => {
    expect(translate('vi', 'tabs.home')).toBe(vi['tabs.home']);
    expect(translate('vi', 'missing.key')).toBe('missing.key');
  });

  it('interpolates parameters and leaves unknown ones untouched', () => {
    expect(
      interpolate('{name} has {count} wallets', { name: 'An', count: 2 }),
    ).toBe('An has 2 wallets');
    expect(interpolate('Hello {name}', {})).toBe('Hello {name}');
  });

  it('keeps en and vi dictionaries in parity', () => {
    const enKeys = Object.keys(en).sort();
    const viKeys = Object.keys(vi).sort();
    expect(viKeys).toEqual(enKeys);
  });

  it('has no empty translations', () => {
    Object.entries(en).forEach(([key, value]) => {
      expect({ key, empty: value.trim().length === 0 }).toEqual({
        key,
        empty: false,
      });
    });
    Object.entries(vi).forEach(([key, value]) => {
      expect({ key, empty: value.trim().length === 0 }).toEqual({
        key,
        empty: false,
      });
    });
  });

  it('maps the language to a locale tag', () => {
    expect(getLocaleTag('en')).toBe('en-US');
    expect(getLocaleTag('vi')).toBe('vi-VN');
  });

  it('normalizes device language codes', () => {
    expect(normalizeLanguage('vi-VN')).toBe('vi');
    expect(normalizeLanguage('VI')).toBe('vi');
    expect(normalizeLanguage('en-US')).toBe('en');
    expect(normalizeLanguage(undefined)).toBe('en');
  });

  it('updates the module language through the settings store', () => {
    useSettingsStore.getState().setLanguage('vi');
    expect(getI18nLanguage()).toBe('vi');
    expect(t('tabs.profile')).toBe('Hồ sơ');
    useSettingsStore.getState().setLanguage('en');
    expect(t('tabs.profile')).toBe('Profile');
  });
});
