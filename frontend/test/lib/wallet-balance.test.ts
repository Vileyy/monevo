import {
  MAX_MONEY_AMOUNT,
  amountLimitMessage,
  exceedsAmountLimit,
  insufficientFundsMessage,
  isCreditWallet,
  maxAmountMessage,
} from '@/lib/wallet-balance';
import { useSettingsStore } from '@/store/settings.store';
import { useCurrencyStore } from '@/store/currency.store';
import { parseVndInput } from '@/lib/format';

describe('wallet-balance lib', () => {
  const cashWallet = { name: 'Cash', balance: 8000000, type: 'CASH' };

  beforeEach(() => {
    useSettingsStore.setState({ currency: 'VND' });
    useCurrencyStore.setState({ rates: {} });
  });

  describe('isCreditWallet', () => {
    it('only treats credit cards as credit wallets', () => {
      expect(isCreditWallet('CREDIT_CARD')).toBe(true);
      expect(isCreditWallet('CASH')).toBe(false);
      expect(isCreditWallet(undefined)).toBe(false);
    });
  });

  describe('amountLimitMessage', () => {
    it('accepts amounts up to the API ceiling', () => {
      expect(amountLimitMessage(MAX_MONEY_AMOUNT)).toBeNull();
      expect(amountLimitMessage(500000)).toBeNull();
    });

    it('rejects amounts above the API ceiling', () => {
      expect(amountLimitMessage(MAX_MONEY_AMOUNT + 1)).toMatch(/too large/i);
    });

    it('ignores empty or invalid amounts', () => {
      expect(amountLimitMessage(0)).toBeNull();
      expect(amountLimitMessage(Number.NaN)).toBeNull();
    });

    it('shows the limit formatted in the display currency', () => {
      expect(amountLimitMessage(MAX_MONEY_AMOUNT + 1)).toBe(
        'Amount is too large. The maximum is 10.000.000.000.000 ₫.',
      );
    });

    it('never leaks the raw unformatted ceiling', () => {
      expect(maxAmountMessage()).not.toContain('10000000000000');
    });

    it('converts the limit into the selected currency', () => {
      useSettingsStore.setState({ currency: 'USD' });
      useCurrencyStore.setState({ rates: { USD: 0.00004 } });

      expect(maxAmountMessage()).toContain('$400,000,000.00');
    });
  });

  describe('exceedsAmountLimit', () => {
    it('accepts the ceiling and rejects anything above it', () => {
      expect(exceedsAmountLimit(MAX_MONEY_AMOUNT)).toBe(false);
      expect(exceedsAmountLimit(MAX_MONEY_AMOUNT + 0.01)).toBe(true);
      expect(exceedsAmountLimit(0)).toBe(false);
      expect(exceedsAmountLimit(Number.NaN)).toBe(false);
      expect(exceedsAmountLimit(Number.POSITIVE_INFINITY)).toBe(false);
    });

    it('blocks the oversized amount from the tester report', () => {
      // Value typed in the Add Bill Reminder / Add expense sheets.
      expect(exceedsAmountLimit(parseVndInput('195995955599549'))).toBe(true);
    });
  });

  describe('insufficientFundsMessage', () => {
    it('blocks an expense larger than the balance', () => {
      expect(insufficientFundsMessage(cashWallet, 20000000, 'EXPENSE')).toMatch(
        /only has/i,
      );
    });

    it('allows spending the full balance', () => {
      expect(
        insufficientFundsMessage(cashWallet, 8000000, 'EXPENSE'),
      ).toBeNull();
    });

    it('never blocks income', () => {
      expect(
        insufficientFundsMessage(cashWallet, 20000000, 'INCOME'),
      ).toBeNull();
    });

    it('lets credit cards go negative', () => {
      expect(
        insufficientFundsMessage(
          { name: 'Visa', balance: 0, type: 'CREDIT_CARD' },
          20000000,
          'EXPENSE',
        ),
      ).toBeNull();
    });

    it('leaves already negative wallets editable', () => {
      expect(
        insufficientFundsMessage(
          { name: 'Cash', balance: -12000000, type: 'CASH' },
          500000,
          'EXPENSE',
        ),
      ).toBeNull();
    });

    it('blocks expenses on an empty wallet', () => {
      expect(
        insufficientFundsMessage(
          { name: 'Cash', balance: 0, type: 'CASH' },
          1000,
          'EXPENSE',
        ),
      ).toMatch(/only has/i);
    });

    it('ignores invalid input', () => {
      expect(insufficientFundsMessage(null, 20000000, 'EXPENSE')).toBeNull();
      expect(insufficientFundsMessage(cashWallet, 0, 'EXPENSE')).toBeNull();
    });
  });
});
