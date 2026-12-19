import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { ensureAdsConsent } from './ads-consent';

export interface NativeAdBannerProps {
  unitId: string;
  testID: string;
}

/** Loads the native AdMob banner only after UMP consent allows ad requests. */
export function NativeAdBanner({ unitId, testID }: NativeAdBannerProps) {
  const [consented, setConsented] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void ensureAdsConsent().then((allowed) => {
      if (!cancelled) setConsented(allowed);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!consented) return null;

  return (
    <View
      testID={testID}
      style={[styles.container, !loaded && styles.placeholder]}
    >
      <BannerAd
        unitId={unitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setLoaded(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  placeholder: {
    minHeight: 60,
  },
});
