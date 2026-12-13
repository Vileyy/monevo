import { formatCurrency } from './format';

/**
 * One place for the "hide balance" rule so no wallet surface can forget it.
 * The masks match the glyph runs already used across the app.
 */
export const HIDDEN_BALANCE_MASK = '••••••••';
export const HIDDEN_AMOUNT_MASK = '••••';

/** Wallet/portfolio balance, masked or formatted in the display currency. */
export function displayBalance(hidden: boolean, amount: number): string {
  return hidden ? HIDDEN_BALANCE_MASK : formatCurrency(amount);
}

/** Smaller inline amounts (monthly flows, summary columns). */
export function displayAmount(hidden: boolean, amount: number): string {
  return hidden ? HIDDEN_AMOUNT_MASK : formatCurrency(amount);
}

/**
 * Accessibility labels must not leak the number either, so they swap in the
 * localized "hidden" word instead of the mask glyphs (screen readers read
 * bullets poorly).
 */
export function a11yBalanceValue(
  hidden: boolean,
  amount: number,
  hiddenLabel: string,
): string {
  return hidden ? hiddenLabel : formatCurrency(amount);
}
