/**
 * Bank-notification sync reads other apps' notifications, so it needs both the
 * build flag `EXPO_PUBLIC_BANK_SYNC_ENABLED` and the API flag `bankSyncEnabled`.
 * Both default to off: a build that configures nothing hides the feature.
 */
export const BANK_SYNC_BUILD_ENABLED =
  (process.env.EXPO_PUBLIC_BANK_SYNC_ENABLED ?? '').trim().toLowerCase() ===
  'true';

export interface BankSyncAvailabilityInput {
  buildEnabled?: boolean;
  serverEnabled?: boolean | null;
}

export function resolveBankSyncAvailability({
  buildEnabled = BANK_SYNC_BUILD_ENABLED,
  serverEnabled = false,
}: BankSyncAvailabilityInput = {}): boolean {
  return buildEnabled === true && serverEnabled === true;
}

export interface BankSyncListenerInput {
  available: boolean;
  isAuthenticated: boolean;
  isEnabled: boolean;
  hasConsent: boolean;
}

export function shouldStartBankSyncListener({
  available,
  isAuthenticated,
  isEnabled,
  hasConsent,
}: BankSyncListenerInput): boolean {
  return available && isAuthenticated && isEnabled && hasConsent;
}

export function canEnableBankSync({
  available,
  hasConsent,
}: Pick<BankSyncListenerInput, 'available' | 'hasConsent'>): boolean {
  return available && hasConsent;
}
