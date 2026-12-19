import React from 'react';
import { Platform } from 'react-native';
import { resolveBannerAdUnitId, shouldShowAds } from '@/lib/ads-gate';

export interface AdBannerProps {
  testID?: string;
}

const NativeAdBanner = React.lazy(() =>
  import('./NativeAdBanner').then((module) => ({
    default: module.NativeAdBanner,
  })),
);

/**
 * One reusable banner for secondary screens. Renders nothing when ads are
 * disabled for the build or on web; the native module loads lazily only when
 * a banner is actually shown, so disabled builds never touch the AdMob SDK.
 */
export function AdBanner({ testID = 'ad-banner' }: AdBannerProps) {
  const platform = Platform.OS;
  const envUnitId =
    platform === 'ios'
      ? process.env.EXPO_PUBLIC_ADMOB_BANNER_IOS
      : process.env.EXPO_PUBLIC_ADMOB_BANNER_ANDROID;
  const unitId = resolveBannerAdUnitId({
    platform,
    isDev: __DEV__,
    envUnitId,
  });
  if (!shouldShowAds({ platform }) || !unitId) return null;

  return (
    <React.Suspense fallback={null}>
      <NativeAdBanner unitId={unitId} testID={testID} />
    </React.Suspense>
  );
}
