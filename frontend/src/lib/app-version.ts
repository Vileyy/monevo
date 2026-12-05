const FALLBACK_VERSION = '1.0.0';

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
