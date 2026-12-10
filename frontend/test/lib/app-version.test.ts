import {
  AppVersionInfo,
  PLAY_STORE_FALLBACK_URL,
  formatAppVersion,
  normalizeAppVersionInfo,
  planAppUpdate,
  resolveStoreUrl,
  shouldPromptUpdate,
  toBuildNumber,
} from '@/lib/app-version';

const info: AppVersionInfo = {
  latestBuild: 12,
  latestVersion: '1.0.10',
  minBuild: 0,
  storeUrl: 'market://details?id=com.monevo.app',
};

describe('formatAppVersion', () => {
  it('shows version and build number', () => {
    expect(formatAppVersion({ version: '1.0.4', build: 6 })).toBe('v1.0.4 (6)');
    expect(formatAppVersion({ version: '1.0.4', build: '6' })).toBe(
      'v1.0.4 (6)',
    );
  });

  it('omits the build when it is missing', () => {
    expect(formatAppVersion({ version: '1.0.4' })).toBe('v1.0.4');
    expect(formatAppVersion({ version: '1.0.4', build: null })).toBe('v1.0.4');
    expect(formatAppVersion({ version: '1.0.4', build: '  ' })).toBe('v1.0.4');
  });

  it('never doubles the v prefix', () => {
    expect(formatAppVersion({ version: 'v1.0.4', build: 6 })).toBe(
      'v1.0.4 (6)',
    );
  });

  it('falls back to a version when app.json is unavailable', () => {
    expect(formatAppVersion({})).toBe('v1.0.0');
    expect(formatAppVersion({ version: '  ', build: 3 })).toBe('v1.0.0 (3)');
  });
});

describe('toBuildNumber', () => {
  it('parses positive integers from numbers and strings', () => {
    expect(toBuildNumber(12)).toBe(12);
    expect(toBuildNumber('12')).toBe(12);
    expect(toBuildNumber(' 7 ')).toBe(7);
  });

  it('returns null for anything unusable', () => {
    expect(toBuildNumber(null)).toBeNull();
    expect(toBuildNumber(undefined)).toBeNull();
    expect(toBuildNumber('')).toBeNull();
    expect(toBuildNumber('unknown')).toBeNull();
    expect(toBuildNumber(0)).toBeNull();
    expect(toBuildNumber(-3)).toBeNull();
  });
});

describe('normalizeAppVersionInfo', () => {
  it('keeps a valid payload intact', () => {
    expect(
      normalizeAppVersionInfo({
        latestBuild: '12',
        latestVersion: '1.0.10',
        minBuild: '11',
        storeUrl: 'market://details?id=com.monevo.app',
      }),
    ).toEqual({
      latestBuild: 12,
      latestVersion: '1.0.10',
      minBuild: 11,
      storeUrl: 'market://details?id=com.monevo.app',
    });
  });

  it('never prompts on an unconfigured or broken payload', () => {
    expect(normalizeAppVersionInfo(null)).toBeNull();
    expect(normalizeAppVersionInfo('nope')).toBeNull();
    expect(normalizeAppVersionInfo({})).toBeNull();
    expect(normalizeAppVersionInfo({ latestBuild: 0 })).toBeNull();
    expect(normalizeAppVersionInfo({ latestBuild: 'abc' })).toBeNull();
  });

  it('fills in safe defaults for optional fields', () => {
    expect(normalizeAppVersionInfo({ latestBuild: 12 })).toEqual({
      latestBuild: 12,
      latestVersion: '',
      minBuild: 0,
      storeUrl: PLAY_STORE_FALLBACK_URL,
    });
    expect(
      normalizeAppVersionInfo({ latestBuild: 12, storeUrl: '   ' })?.storeUrl,
    ).toBe(PLAY_STORE_FALLBACK_URL);
  });

  it('clamps a floor above the published build', () => {
    expect(
      normalizeAppVersionInfo({ latestBuild: 12, minBuild: 99 })?.minBuild,
    ).toBe(12);
  });
});

describe('planAppUpdate', () => {
  it('returns null when the installed build is current or newer', () => {
    expect(planAppUpdate(12, info)).toBeNull();
    expect(planAppUpdate(13, info)).toBeNull();
  });

  it('returns null when the build or the payload is unknown', () => {
    expect(planAppUpdate(null, info)).toBeNull();
    expect(planAppUpdate(11, null)).toBeNull();
  });

  it('offers an optional update when the build is behind', () => {
    expect(planAppUpdate(11, info)).toEqual({
      latestBuild: 12,
      latestVersion: '1.0.10',
      required: false,
      storeUrl: 'market://details?id=com.monevo.app',
    });
  });

  it('requires the update below the supported floor', () => {
    expect(planAppUpdate(9, { ...info, minBuild: 10 })?.required).toBe(true);
    expect(planAppUpdate(10, { ...info, minBuild: 10 })?.required).toBe(false);
  });
});

describe('shouldPromptUpdate', () => {
  const optional = planAppUpdate(11, info)!;
  const required = planAppUpdate(9, { ...info, minBuild: 10 })!;

  it('hides the prompt when there is nothing to update', () => {
    expect(shouldPromptUpdate(null, null)).toBe(false);
  });

  it('prompts for a build the user has not dismissed', () => {
    expect(shouldPromptUpdate(optional, null)).toBe(true);
    expect(shouldPromptUpdate(optional, 11)).toBe(true);
  });

  it('stays quiet after "Later" on the same build', () => {
    expect(shouldPromptUpdate(optional, 12)).toBe(false);
  });

  it('always prompts when the update is required', () => {
    expect(shouldPromptUpdate(required, 12)).toBe(true);
  });
});

describe('resolveStoreUrl', () => {
  it('opens the Play Store app on Android', () => {
    expect(
      resolveStoreUrl('market://details?id=com.monevo.app', 'android'),
    ).toBe('market://details?id=com.monevo.app');
  });

  it('falls back to the HTTPS listing elsewhere', () => {
    expect(resolveStoreUrl('market://details?id=com.monevo.app', 'ios')).toBe(
      PLAY_STORE_FALLBACK_URL,
    );
    expect(resolveStoreUrl('market://details?id=com.monevo.app', 'web')).toBe(
      PLAY_STORE_FALLBACK_URL,
    );
  });

  it('keeps an HTTPS store URL on every platform', () => {
    expect(resolveStoreUrl('https://example.com/app', 'ios')).toBe(
      'https://example.com/app',
    );
    expect(resolveStoreUrl('   ', 'android')).toBe(PLAY_STORE_FALLBACK_URL);
  });
});
