import { BadRequestException } from '@nestjs/common';
import { API_ERROR_CODES } from '../../src/common/api-error';
import {
  INSUFFICIENT_BALANCE_MESSAGE,
  MAX_MONEY_AMOUNT,
  MAX_MONEY_AMOUNT_MESSAGE,
  assertBalanceAfterChange,
  assertSufficientBalance,
  toMoneyNumber,
  walletAllowsNegativeBalance,
} from '../../src/common/money';

describe('money helpers', () => {
  describe('MAX_MONEY_AMOUNT_MESSAGE', () => {
    it('keeps the ceiling but formats it instead of raw digits', () => {
      expect(MAX_MONEY_AMOUNT_MESSAGE).toBe(
        'Amount is too large. The maximum is 10,000,000,000,000.',
      );
      expect(MAX_MONEY_AMOUNT_MESSAGE).not.toContain(String(MAX_MONEY_AMOUNT));
    });
  });
  describe('toMoneyNumber', () => {
    it('reads Prisma Decimal, string and number values', () => {
      expect(toMoneyNumber({ toString: () => '1500.50' })).toBe(1500.5);
      expect(toMoneyNumber('8000000')).toBe(8000000);
      expect(toMoneyNumber(42)).toBe(42);
    });

    it('falls back to zero for missing or invalid values', () => {
      expect(toMoneyNumber(null)).toBe(0);
      expect(toMoneyNumber(undefined)).toBe(0);
      expect(toMoneyNumber({ toString: () => 'nope' })).toBe(0);
    });
  });

  describe('walletAllowsNegativeBalance', () => {
    it('only allows credit cards', () => {
      expect(walletAllowsNegativeBalance('CREDIT_CARD')).toBe(true);
      expect(walletAllowsNegativeBalance('CASH')).toBe(false);
      expect(walletAllowsNegativeBalance(null)).toBe(false);
    });
  });

  describe('assertSufficientBalance', () => {
    it('throws when the expense is larger than the balance', () => {
      expect(() =>
        assertSufficientBalance({
          balance: '8000000',
          walletType: 'CASH',
          amount: 20000000,
        }),
      ).toThrow(BadRequestException);
    });

    it('carries the insufficient balance code for the app to translate', () => {
      try {
        assertSufficientBalance({
          balance: '8000000',
          walletType: 'CASH',
          amount: 20000000,
        });
        throw new Error('expected assertSufficientBalance to throw');
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toEqual({
          code: API_ERROR_CODES.INSUFFICIENT_BALANCE,
          message: INSUFFICIENT_BALANCE_MESSAGE,
        });
      }
    });

    it('allows spending the whole balance', () => {
      expect(() =>
        assertSufficientBalance({
          balance: '8000000',
          walletType: 'CASH',
          amount: 8000000,
        }),
      ).not.toThrow();
    });

    it('allows credit cards to go negative', () => {
      expect(() =>
        assertSufficientBalance({
          balance: '8000000',
          walletType: 'CREDIT_CARD',
          amount: 20000000,
        }),
      ).not.toThrow();
    });

    it('does not block wallets that are already negative', () => {
      expect(() =>
        assertSufficientBalance({
          balance: '-12000000',
          walletType: 'CASH',
          amount: 500000,
        }),
      ).not.toThrow();
    });

    it('blocks any expense on an empty wallet', () => {
      expect(() =>
        assertSufficientBalance({
          balance: '0',
          walletType: 'CASH',
          amount: 1000,
        }),
      ).toThrow(BadRequestException);
    });
  });

  describe('assertBalanceAfterChange', () => {
    it('throws when the change leaves the wallet below zero', () => {
      expect(() =>
        assertBalanceAfterChange({
          currentBalance: '8000000',
          walletType: 'BANK',
          change: -20000000,
        }),
      ).toThrow(BadRequestException);
    });

    it('carries the insufficient balance code when an edit goes negative', () => {
      try {
        assertBalanceAfterChange({
          currentBalance: '8000000',
          walletType: 'BANK',
          change: -20000000,
        });
        throw new Error('expected assertBalanceAfterChange to throw');
      } catch (error) {
        expect((error as BadRequestException).getResponse()).toMatchObject({
          code: API_ERROR_CODES.INSUFFICIENT_BALANCE,
        });
      }
    });

    it('allows an exact-to-zero result', () => {
      expect(() =>
        assertBalanceAfterChange({
          currentBalance: '8000000',
          walletType: 'BANK',
          change: -8000000,
        }),
      ).not.toThrow();
    });

    it('ignores credit cards and already negative wallets', () => {
      expect(() =>
        assertBalanceAfterChange({
          currentBalance: '8000000',
          walletType: 'CREDIT_CARD',
          change: -20000000,
        }),
      ).not.toThrow();
      expect(() =>
        assertBalanceAfterChange({
          currentBalance: '-1000',
          walletType: 'BANK',
          change: -20000000,
        }),
      ).not.toThrow();
    });
  });
});
