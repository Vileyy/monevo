import { formatCurrency } from './format';
import { t } from '@/i18n/core';

/**
 * Mirrors the API ceiling. Postgres stores money as `DECIMAL(18, 2)`, so larger
 * values overflow and come back as a 500 instead of a validation message.
 */
export const MAX_MONEY_AMOUNT = 10_000_000_000_000;

export const CREDIT_CARD_WALLET_TYPE = 'CREDIT_CARD';

export interface WalletLike {
  name?: string | null;
  balance?: number | null;
  type?: string | null;
}

export function isCreditWallet(type?: string | null): boolean {
  return type === CREDIT_CARD_WALLET_TYPE;
}

/** True when the amount is above what the API accepts. */
export function exceedsAmountLimit(amount: number): boolean {
  return Number.isFinite(amount) && amount > MAX_MONEY_AMOUNT;
}

/**
 * Message shown when an amount crosses the API ceiling. The limit is rendered
 * with `formatCurrency`, so it follows the currency the user picked.
 */
export function maxAmountMessage(): string {
  return t('common.maxAmount', { amount: formatCurrency(MAX_MONEY_AMOUNT) });
}

/** Returns a message when the amount is above what the API accepts. */
export function amountLimitMessage(amount: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return exceedsAmountLimit(amount) ? maxAmountMessage() : null;
}

/**
 * Returns a message when an expense would leave the wallet below zero.
 * Credit cards are liabilities, so they may go negative; wallets that are
 * already negative (older data) are left alone.
 */
export function insufficientFundsMessage(
  wallet: WalletLike | null | undefined,
  amount: number,
  type: 'INCOME' | 'EXPENSE',
): string | null {
  if (type !== 'EXPENSE' || !wallet) return null;
  if (isCreditWallet(wallet.type)) return null;
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const balance = wallet.balance ?? 0;
  // Already negative (older data): let the user keep recording.
  if (balance < 0) return null;
  if (amount <= balance) return null;

  const name = wallet.name?.trim() || t('common.thisWallet');
  return t('common.insufficientFunds', {
    name,
    amount: formatCurrency(balance),
  });
}
