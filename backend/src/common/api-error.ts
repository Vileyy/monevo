import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

/**
 * Stable machine codes for errors the mobile app reacts to. The API is served
 * to both Vietnamese and English users, so it never localizes text: it sends
 * the English `message` (for logs, Swagger and unknown clients) plus one of
 * these codes, and the app translates the code with its own dictionary.
 *
 * Add a code here only when the app has a translation for it — otherwise the
 * app falls back to the raw English message.
 */
export const API_ERROR_CODES = {
  INSUFFICIENT_BALANCE: 'INSUFFICIENT_BALANCE',
  AMOUNT_TOO_LARGE: 'AMOUNT_TOO_LARGE',
  WALLET_NOT_FOUND: 'WALLET_NOT_FOUND',
  CATEGORY_NOT_FOUND: 'CATEGORY_NOT_FOUND',
  TRANSACTION_NOT_FOUND: 'TRANSACTION_NOT_FOUND',
  RECEIPT_INVALID: 'RECEIPT_INVALID',
  RECEIPT_NOT_FOUND: 'RECEIPT_NOT_FOUND',
  REMINDER_NOT_FOUND: 'REMINDER_NOT_FOUND',
  RECURRING_RULE_NOT_FOUND: 'RECURRING_RULE_NOT_FOUND',
  BUDGET_NOT_FOUND: 'BUDGET_NOT_FOUND',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  CATEGORY_TYPE_MISMATCH: 'CATEGORY_TYPE_MISMATCH',
  CATEGORY_ARCHIVED: 'CATEGORY_ARCHIVED',
  CATEGORY_REASSIGN_INVALID: 'CATEGORY_REASSIGN_INVALID',
  CATEGORY_IN_USE: 'CATEGORY_IN_USE',
  SYSTEM_CATEGORY_LOCKED: 'SYSTEM_CATEGORY_LOCKED',
  NO_WALLET_FOR_PAYMENT: 'NO_WALLET_FOR_PAYMENT',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
} as const;

export type ApiErrorCode = keyof typeof API_ERROR_CODES;

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
}

/** Response body shared by every coded error: `{ statusCode, code, message }`. */
export function apiErrorBody(
  code: ApiErrorCode,
  message: string,
): ApiErrorBody {
  return { code, message };
}

export function badRequestWithCode(
  code: ApiErrorCode,
  message: string,
): BadRequestException {
  return new BadRequestException(apiErrorBody(code, message));
}

export function notFoundWithCode(
  code: ApiErrorCode,
  message: string,
): NotFoundException {
  return new NotFoundException(apiErrorBody(code, message));
}

export function conflictWithCode(
  code: ApiErrorCode,
  message: string,
): ConflictException {
  return new ConflictException(apiErrorBody(code, message));
}
