import {
  GUEST_DISPLAY_NAME,
  STARTER_CATEGORIES,
  STARTER_WALLETS,
  starterFinanceData,
  starterLocaleFromHeader,
} from '../../src/users/starter-data';

describe('starter data localization', () => {
  it('keeps English data for English users', () => {
    const data = starterFinanceData('en');

    expect(data.wallets.create[0].name).toBe('Cash');
    expect(data.categories.create.map((category) => category.name)).toEqual([
      'Salary',
      'Other income',
      'Food & Dining',
      'Transport',
      'Shopping',
      'Bills & Utilities',
    ]);
  });

  it('seeds Vietnamese names for Vietnamese users', () => {
    const data = starterFinanceData('vi');

    expect(data.wallets.create[0].name).toBe('Tiền mặt');
    expect(data.categories.create.map((category) => category.name)).toEqual([
      'Lương',
      'Thu nhập khác',
      'Ăn uống',
      'Di chuyển',
      'Mua sắm',
      'Hóa đơn & Tiện ích',
    ]);
  });

  it('keeps the ids, types and icons identical across languages', () => {
    const en = starterFinanceData('en');
    const vi = starterFinanceData('vi');

    const withoutName = <T extends { name: string }>(row: T) => {
      const copy: Record<string, unknown> = { ...row };
      delete copy.name;
      return copy;
    };

    expect(vi.wallets.create.map(withoutName)).toEqual(
      en.wallets.create.map(withoutName),
    );
    expect(vi.categories.create.map(withoutName)).toEqual(
      en.categories.create.map(withoutName),
    );
  });

  it('defaults to English and keeps the exported constants', () => {
    expect(starterFinanceData()).toEqual(starterFinanceData('en'));
    expect(STARTER_WALLETS[0].name).toBe('Cash');
    expect(STARTER_CATEGORIES[0].name).toBe('Salary');
    expect(GUEST_DISPLAY_NAME).toEqual({ en: 'Guest', vi: 'Khách' });
  });

  it('reads the language from Accept-Language', () => {
    expect(starterLocaleFromHeader('vi-VN,vi;q=0.9')).toBe('vi');
    expect(starterLocaleFromHeader('vi')).toBe('vi');
    expect(starterLocaleFromHeader('en-GB,en;q=0.8')).toBe('en');
    expect(starterLocaleFromHeader('fr-FR')).toBe('en');
    expect(starterLocaleFromHeader(undefined)).toBe('en');
    expect(starterLocaleFromHeader('')).toBe('en');
  });
});
