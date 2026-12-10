const FALLBACK_VERSION = '1.0.0';

/** Play listing of the app, used when `market://` cannot be opened. */
export const PLAY_STORE_FALLBACK_URL =
  'https://play.google.com/store/apps/details?id=com.monevo.app';

export type AppVersionInput = {
  /** Marketing version from app.json / native bundle, e.g. "1.0.4". */
  version?: string | null;
  /** Native build number (Android versionCode), e.g. 6. */
  build?: string | number | null;
};

/**
 * Builds the short label shown at the bottom of Profile so testers can quote
 * the exact build in a bug report, e.g. "v1.0.4 (6)".
 */
export function formatAppVersion({ version, build }: AppVersionInput): string {
  const cleanVersion = (version ?? '').trim().replace(/^v/i, '');
  const cleanBuild =
    build === null || build === undefined ? '' : String(build).trim();

  const label = `v${cleanVersion || FALLBACK_VERSION}`;
  return cleanBuild ? `${label} (${cleanBuild})` : label;
}

/** Payload of `GET /app/version`. */
export interface AppVersionInfo {
  latestBuild: number;
  latestVersion: string;
  minBuild: number;
  storeUrl: string;
}

/** What the app should do about `AppVersionInfo`, resolved locally. */
export interface AppUpdateDecision {
  latestBuild: number;
  latestVersion: string;
  /** The installed build is below the floor: the dialog cannot be dismissed. */
  required: boolean;
  /** Opened by the "Update now" button. */
  storeUrl: string;
}

/**
 * Reads a versionCode from a number or string. Anything that is not a positive
 * integer (missing field, `"unknown"`, `0`) yields `null`.
 */
export function toBuildNumber(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(String(value).trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.floor(parsed);
}

/**
 * Validates the API payload. Returns `null` when the API has no release
 * configured (or answered with garbage), which means "never prompt".
 */
export function normalizeAppVersionInfo(raw: unknown): AppVersionInfo | null {
  if (!raw || typeof raw !== 'object') return null;

  const payload = raw as Record<string, unknown>;
  const latestBuild = toBuildNumber(payload.latestBuild as string | number);
  if (latestBuild === null) return null;

  const minBuild = toBuildNumber(payload.minBuild as string | number) ?? 0;
  const latestVersion =
    typeof payload.latestVersion === 'string'
      ? payload.latestVersion.trim()
      : '';
  const storeUrl =
    typeof payload.storeUrl === 'string' && payload.storeUrl.trim()
      ? payload.storeUrl.trim()
      : PLAY_STORE_FALLBACK_URL;

  return {
    latestBuild,
    latestVersion,
    minBuild: Math.min(minBuild, latestBuild),
    storeUrl,
  };
}

/**
 * Decides whether the installed build should be updated. Returns `null` when
 * the app is current, when the build cannot be determined, or when the API has
 * no release configured — in every case the prompt stays hidden.
 */
export function planAppUpdate(
  installedBuild: string | number | null | undefined,
  info: AppVersionInfo | null | undefined,
): AppUpdateDecision | null {
  const current = toBuildNumber(installedBuild);
  if (current === null || !info) return null;
  if (current >= info.latestBuild) return null;

  return {
    latestBuild: info.latestBuild,
    latestVersion: info.latestVersion,
    required: current < info.minBuild,
    storeUrl: info.storeUrl,
  };
}

/**
 * A dismissed build stays quiet until an even newer one is published. A
 * required update ignores the dismissal and keeps prompting.
 */
export function shouldPromptUpdate(
  decision: AppUpdateDecision | null | undefined,
  dismissedBuild: string | number | null | undefined,
): boolean {
  if (!decision) return false;
  if (decision.required) return true;
  return toBuildNumber(dismissedBuild) !== decision.latestBuild;
}

/**
 * `market://` only exists on Android. Elsewhere (web, iOS, simulator) the Play
 * listing over HTTPS is the closest equivalent that still opens.
 */
export function resolveStoreUrl(storeUrl: string, platform: string): string {
  const trimmed = storeUrl.trim() || PLAY_STORE_FALLBACK_URL;
  if (platform !== 'android' && trimmed.startsWith('market://')) {
    return PLAY_STORE_FALLBACK_URL;
  }
  return trimmed;
}
