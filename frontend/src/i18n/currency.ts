import { CurrencyCode, getCurrencyConfig } from '@/lib/currencies';
import { t } from './core';

/** Localized display name for a currency, falling back to the config name. */
export function getCurrencyName(code: CurrencyCode): string {
  const key = `currency.${code}.name`;
  const translated = t(key);
  return translated === key ? getCurrencyConfig(code).name : translated;
}
