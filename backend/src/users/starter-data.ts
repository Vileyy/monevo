/**
 * Starter data for a brand-new account. Names are localized from the request's
 * `Accept-Language`, so a Vietnamese user does not open Wallets to an English
 * "Cash" wallet and "Bills & Utilities" category (tester feedback 12/12/2026).
 *
 * Existing rows are never rewritten: this only applies at account creation.
 */

import { AppLocale, localeFromHeader, pickLocalized } from '../common/locale';

export type StarterLocale = AppLocale;

interface LocalizedName {
  en: string;
  vi: string;
}

interface StarterCategoryTemplate {
  name: LocalizedName;
  type: 'INCOME' | 'EXPENSE';
  icon: string;
  isSystem: true;
}

interface StarterWalletTemplate {
  name: LocalizedName;
  type: 'CASH';
  balance: string;
}

/** Icon ids must exist in `CATEGORY_ICON_OPTIONS` (frontend/src/lib/categories.ts). */
const STARTER_CATEGORY_TEMPLATES: StarterCategoryTemplate[] = [
  {
    name: { en: 'Salary', vi: 'Lương' },
    type: 'INCOME',
    icon: 'cash',
    isSystem: true,
  },
  {
    name: { en: 'Other income', vi: 'Thu nhập khác' },
    type: 'INCOME',
    icon: 'trending-up',
    isSystem: true,
  },
  {
    name: { en: 'Food & Dining', vi: 'Ăn uống' },
    type: 'EXPENSE',
    icon: 'restaurant',
    isSystem: true,
  },
  {
    name: { en: 'Transport', vi: 'Di chuyển' },
    type: 'EXPENSE',
    icon: 'car',
    isSystem: true,
  },
  {
    name: { en: 'Shopping', vi: 'Mua sắm' },
    type: 'EXPENSE',
    icon: 'cart',
    isSystem: true,
  },
  {
    name: { en: 'Bills & Utilities', vi: 'Hóa đơn & Tiện ích' },
    type: 'EXPENSE',
    icon: 'receipt',
    isSystem: true,
  },
];

const STARTER_WALLET_TEMPLATES: StarterWalletTemplate[] = [
  { name: { en: 'Cash', vi: 'Tiền mặt' }, type: 'CASH', balance: '0.00' },
];

/** Guest display name, localized with the rest of the starter data. */
export const GUEST_DISPLAY_NAME: LocalizedName = {
  en: 'Guest',
  vi: 'Khách',
};

function pick(name: LocalizedName, locale: StarterLocale): string {
  return pickLocalized(name, locale);
}

function localizedCategories(locale: StarterLocale) {
  return STARTER_CATEGORY_TEMPLATES.map((template) => ({
    name: pick(template.name, locale),
    type: template.type,
    icon: template.icon,
    isSystem: template.isSystem,
  }));
}

function localizedWallets(locale: StarterLocale) {
  return STARTER_WALLET_TEMPLATES.map((template) => ({
    name: pick(template.name, locale),
    type: template.type,
    balance: template.balance,
  }));
}

/** English defaults, kept for existing callers and tests. */
export const STARTER_CATEGORIES = localizedCategories('en');
export const STARTER_WALLETS = localizedWallets('en');

export function starterFinanceData(locale: StarterLocale = 'en') {
  return {
    wallets: {
      create: localizedWallets(locale),
    },
    categories: {
      create: localizedCategories(locale),
    },
  };
}

/** `Accept-Language: vi-VN,vi;q=0.9` → `vi`; anything else falls back to English. */
export const starterLocaleFromHeader = localeFromHeader;

/** Name used for the expense category created while paying a bill reminder. */
export function billsCategoryName(locale: StarterLocale): string {
  const template = STARTER_CATEGORY_TEMPLATES.find(
    (category) => category.icon === 'receipt',
  );
  return template ? pick(template.name, locale) : 'Bills & Utilities';
}

/** Note written onto the transaction created while paying a bill reminder. */
export function paidReminderNote(title: string, locale: StarterLocale): string {
  return locale === 'vi' ? `Đã thanh toán: ${title}` : `Paid: ${title}`;
}
