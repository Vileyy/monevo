import { t } from '@/i18n/core';

/**
 * Machine codes the API sends next to its English `message`
 * (`backend/src/common/api-error.ts`). Each one maps to a translation key so
 * the app never shows raw English to a Vietnamese user.
 */
const CODE_TRANSLATION_KEYS: Record<string, string> = {
  INSUFFICIENT_BALANCE: 'api.errors.insufficientBalance',
  AMOUNT_TOO_LARGE: 'api.errors.amountTooLarge',
  WALLET_NOT_FOUND: 'api.errors.walletNotFound',
  CATEGORY_NOT_FOUND: 'api.errors.categoryNotFound',
  TRANSACTION_NOT_FOUND: 'api.errors.transactionNotFound',
  RECEIPT_INVALID: 'api.errors.receiptInvalid',
  RECEIPT_NOT_FOUND: 'api.errors.receiptNotFound',
  REMINDER_NOT_FOUND: 'api.errors.reminderNotFound',
  RECURRING_RULE_NOT_FOUND: 'api.errors.recurringRuleNotFound',
  BUDGET_NOT_FOUND: 'api.errors.budgetNotFound',
  USER_NOT_FOUND: 'api.errors.userNotFound',
  CATEGORY_TYPE_MISMATCH: 'api.errors.categoryTypeMismatch',
  CATEGORY_ARCHIVED: 'api.errors.categoryArchived',
  CATEGORY_REASSIGN_INVALID: 'api.errors.categoryReassignInvalid',
  CATEGORY_IN_USE: 'api.errors.categoryInUse',
  SYSTEM_CATEGORY_LOCKED: 'api.errors.systemCategoryLocked',
  NO_WALLET_FOR_PAYMENT: 'api.errors.noWalletForPayment',
  EMAIL_ALREADY_EXISTS: 'api.errors.emailAlreadyExists',
};

/** Returns the localized text for a known error code, or `null`. */
export function apiErrorCodeMessage(code: unknown): string | null {
  if (typeof code !== 'string') return null;

  const key = CODE_TRANSLATION_KEYS[code];
  if (!key) return null;

  const translated = t(key);
  return translated === key ? null : translated;
}

export function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object') {
    // Axios response error from backend
    if ('response' in error) {
      const response = (
        error as {
          response?: {
            status?: number;
            data?: {
              message?: string | string[];
              error?: string;
              code?: string;
            };
          };
        }
      ).response;

      // A code the app knows always wins: the server message is English.
      const coded = apiErrorCodeMessage(response?.data?.code);
      if (coded) return coded;

      const message = response?.data?.message;
      if (Array.isArray(message) && message.length > 0) {
        return message.join(', ');
      }
      if (typeof message === 'string' && message.length > 0) {
        return message;
      }
      if (response?.data?.error) {
        return response.data.error;
      }
    }

    // Axios network / connection error
    if ('code' in error) {
      const code = (error as { code?: string }).code;
      if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') {
        return t('api.timeout');
      }
      if (code === 'ERR_NETWORK' || code === 'ECONNREFUSED') {
        return t('api.network');
      }
    }

    if ('message' in error) {
      const msg = (error as { message?: string }).message;
      if (msg === 'Network Error') {
        return t('api.network');
      }
    }
  }

  return fallback;
}
