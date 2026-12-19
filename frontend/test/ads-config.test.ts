const applyConfig = require('../app.config.js');
const app = require('../app.json');

function plugins(config: { plugins: unknown[] }): unknown[] {
  return config.plugins;
}

describe('app.config ads switch', () => {
  const original = { ...process.env };

  afterEach(() => {
    process.env = { ...original };
  });

  it('omits the AdMob plugin and keeps AD_ID blocked while ads are off', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'false';
    const config = applyConfig({ config: app.expo });

    expect(
      plugins(config).some(
        (plugin) =>
          Array.isArray(plugin) &&
          plugin[0] === 'react-native-google-mobile-ads',
      ),
    ).toBe(false);
    expect(config.android.blockedPermissions).toContain(
      'com.google.android.gms.permission.AD_ID',
    );
  });

  it('excludes native AdMob autolinking while ads are off', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'false';
    jest.resetModules();
    const rnConfig = require('../react-native.config.js');
    expect(
      rnConfig.dependencies?.['react-native-google-mobile-ads']?.platforms,
    ).toEqual({ android: null, ios: null });
  });

  it('autolinks AdMob when ads are enabled', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'true';
    jest.resetModules();
    const rnConfig = require('../react-native.config.js');
    expect(rnConfig).toEqual({});
  });

  it('adds the AdMob plugin with env IDs when ads are enabled', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'true';
    process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID =
      'ca-app-pub-1982748893587013~4011309769';
    const config = applyConfig({ config: app.expo });
    const admob = plugins(config).find(
      (plugin) =>
        Array.isArray(plugin) && plugin[0] === 'react-native-google-mobile-ads',
    ) as [string, { androidAppId: string }];

    expect(admob).toBeDefined();
    expect(admob[1].androidAppId).toBe(
      'ca-app-pub-1982748893587013~4011309769',
    );
    expect(config.android.blockedPermissions).not.toContain(
      'com.google.android.gms.permission.AD_ID',
    );
  });
});
