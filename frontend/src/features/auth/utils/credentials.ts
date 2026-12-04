import { apiErrorMessage } from '@/lib/api-error';
import { t } from '@/i18n/core';

export type EmailAuthMode = 'signin' | 'signup';

export interface EmailAuthInput {
  mode: EmailAuthMode;
  email: string;
  password: string;
  name?: string;
}

export interface EmailAuthPayload {
  email: string;
  password: string;
  name?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Keep validation in one place so the screen and the tests agree on the rules.
 * The minimum password length mirrors the backend DTO.
 */
export function validateEmailAuthInput(input: EmailAuthInput): string | null {
  const email = normalizeEmail(input.email);

  if (!email) return t('auth.errors.emailRequired');
  if (!EMAIL_PATTERN.test(email)) return t('auth.errors.emailInvalid');
  if (!input.password) return t('auth.errors.passwordRequired');
  if (input.password.length < 6) {
    return t('auth.errors.passwordTooShort');
  }

  return null;
}

export function buildEmailAuthPayload(input: EmailAuthInput): EmailAuthPayload {
  const payload: EmailAuthPayload = {
    email: normalizeEmail(input.email),
    password: input.password,
  };

  const name = input.name?.trim();
  if (input.mode === 'signup' && name) {
    payload.name = name;
  }

  return payload;
}

export function emailAuthErrorMessage(
  error: unknown,
  mode: EmailAuthMode,
): string {
  if (error && typeof error === 'object' && 'response' in error) {
    const status = (error as { response?: { status?: number } }).response
      ?.status;

    if (status === 401) {
      return t('auth.errors.invalidCredentials');
    }
    if (status === 409) {
      return t('auth.errors.emailExists');
    }
  }

  return apiErrorMessage(
    error,
    mode === 'signup'
      ? t('auth.errors.createAccount')
      : t('auth.errors.signIn'),
  );
}
