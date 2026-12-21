import { API_ERROR_CODES, badRequestWithCode } from './api-error';

/**
 * Money columns are `DECIMAL(18, 2)`, so anything at or above 1e16 overflows
 * Postgres and turns a validation problem into a 500. 1e13 VND (~400M USD) is
 * far beyond any personal finance need, so it is a safe ceiling.
 */
export const MAX_MONEY_AMOUNT = 10_000_000_000_000;

export const MAX_MONEY_AMOUNT_MESSAGE = `Amount is too large. The maximum is ${MAX_MONEY_AMOUNT.toLocaleString(
  'en-US',
)}.`;

/** Currencies the mobile app can display and request in reports/exports. */
export const DISPLAY_CURRENCIES = [
  'VND',
  'USD',
  'EUR',
  'GBP',
  'JPY',
  'KRW',
  'AUD',
  'SGD',
] as const;

export const CREDIT_CARD_WALLET_TYPE = 'CREDIT_CARD';

export const INSUFFICIENT_BALANCE_MESSAGE =
  'Insufficient wallet balance for this transaction';

/** Accepts Prisma Decimal, string or number money values. */
export type MoneyValue =
  number | string | { toString(): string } | null | undefined;

export function toMoneyNumber(value: MoneyValue): number {
  if (value === null || value === undefined) return 0;
  const parsed = typeof value === 'number' ? value : Number(value.toString());
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Credit cards are liabilities, so a negative balance is their normal state.
 * Every other wallet must stay at or above zero.
 */
export function walletAllowsNegativeBalance(
  type: string | null | undefined,
): boolean {
  return type === CREDIT_CARD_WALLET_TYPE;
}

/**
 * Throws when an expense would push a non-credit wallet below zero.
 * Wallets that are already negative (legacy data created before this rule)
 * stay editable: only new negative balances are rejected.
 */
export function assertSufficientBalance(params: {
  balance: MoneyValue;
  walletType: string | null | undefined;
  amount: number;
}): void {
  const { balance, walletType, amount } = params;

  if (walletAllowsNegativeBalance(walletType)) return;
  if (!Number.isFinite(amount) || amount <= 0) return;

  const available = toMoneyNumber(balance);
  // Already negative: leave legacy rows alone.
  if (available < 0) return;
  if (amount > available) {
    throw badRequestWithCode(
      API_ERROR_CODES.INSUFFICIENT_BALANCE,
      INSUFFICIENT_BALANCE_MESSAGE,
    );
  }
}

/**
 * Throws when applying `change` to a wallet would leave it below zero.
 * Used when a transaction is edited or a bill is paid from a wallet.
 */
export function assertBalanceAfterChange(params: {
  currentBalance: MoneyValue;
  walletType: string | null | undefined;
  change: number;
}): void {
  const { currentBalance, walletType, change } = params;

  if (walletAllowsNegativeBalance(walletType)) return;
  if (!Number.isFinite(change)) return;

  const before = toMoneyNumber(currentBalance);
  // Already negative before this change: never block, otherwise old rows
  // become impossible to edit.
  if (before < 0) return;
  if (before + change < 0) {
    throw badRequestWithCode(
      API_ERROR_CODES.INSUFFICIENT_BALANCE,
      INSUFFICIENT_BALANCE_MESSAGE,
    );
  }
}
