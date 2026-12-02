import {
  MAX_MONEY_AMOUNT,
  amountLimitMessage,
  insufficientFundsMessage,
  isCreditWallet,
} from '@/lib/wallet-balance';

describe('wallet-balance lib', () => {
  const cashWallet = { name: 'Cash', balance: 8000000, type: 'CASH' };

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
