/**
 * AdMob is opt-in per build: `EXPO_PUBLIC_ADS_ENABLED=true` turns banners on,
 * and they still stay hidden for Pro users. Off by default so no ad requests
 * happen before real AdMob app and ad unit IDs exist.
 */
export const ADS_BUILD_ENABLED =
  (process.env.EXPO_PUBLIC_ADS_ENABLED ?? '').trim().toLowerCase() === 'true';

/** Google's public test banner unit; only ever used in debug builds. */
export const TEST_BANNER_AD_UNIT_ID = 'ca-app-pub-3940256099942544/6300978111';

export interface ShowAdsInput {
  /** Kept so a paid tier can hide banners later without changing callers. */
  isPro?: boolean;
  enabled?: boolean;
  platform?: string;
}

export function shouldShowAds({
  isPro = false,
  enabled = ADS_BUILD_ENABLED,
  platform = 'android',
}: ShowAdsInput = {}): boolean {
  if (isPro === true) return false;
  if (enabled !== true) return false;
  return platform !== 'web';
}

export interface BannerUnitIdInput {
  platform?: string;
  isDev?: boolean;
  envUnitId?: string | null;
}

export function resolveBannerAdUnitId({
  isDev = false,
  envUnitId,
}: BannerUnitIdInput = {}): string | null {
  if (isDev) return TEST_BANNER_AD_UNIT_ID;
  const id = (envUnitId ?? '').trim();
  return id || null;
}

/**
 * UMP throws "Publisher misconfiguration ... no form(s) configured" when no
 * privacy message exists for the app (normal outside EEA). That is not a
 * user decline, so ads may proceed; other consent failures stay fail-closed.
 */
export function isMissingConsentFormError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /no form\(s\) configured|publisher misconfiguration/i.test(message);
}
