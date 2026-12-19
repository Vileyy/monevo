import {
  TEST_BANNER_AD_UNIT_ID,
  isMissingConsentFormError,
  resolveBannerAdUnitId,
  shouldShowAds,
} from '@/lib/ads-gate';

describe('ads gate', () => {
  it('shows ads only for free users on enabled builds', () => {
    expect(
      shouldShowAds({ isPro: false, enabled: true, platform: 'android' }),
    ).toBe(true);
    expect(
      shouldShowAds({ isPro: true, enabled: true, platform: 'android' }),
    ).toBe(false);
    expect(
      shouldShowAds({ isPro: false, enabled: false, platform: 'android' }),
    ).toBe(false);
    expect(
      shouldShowAds({ isPro: false, enabled: true, platform: 'web' }),
    ).toBe(false);
  });

  it('defaults to off when the build flag is not set', () => {
    expect(shouldShowAds({ isPro: false, platform: 'android' })).toBe(false);
  });

  it('treats a missing UMP form as not declined, but hides on other errors', () => {
    expect(
      isMissingConsentFormError(
        new Error(
          'Publisher misconfiguration: no form(s) configured for the input app ID.',
        ),
      ),
    ).toBe(true);
    expect(isMissingConsentFormError(new Error('Network timeout'))).toBe(false);
    expect(isMissingConsentFormError(null)).toBe(false);
  });

  it('uses test units in debug and real env units only in release builds', () => {
    expect(resolveBannerAdUnitId({ isDev: true, envUnitId: 'real' })).toBe(
      TEST_BANNER_AD_UNIT_ID,
    );
    expect(
      resolveBannerAdUnitId({ isDev: false, envUnitId: 'ca-app-pub-real' }),
    ).toBe('ca-app-pub-real');
    expect(resolveBannerAdUnitId({ isDev: false, envUnitId: '  ' })).toBeNull();
  });
});
