import mobileAds, { AdsConsent } from 'react-native-google-mobile-ads';
import { isMissingConsentFormError } from '@/lib/ads-gate';

let consentPromise: Promise<boolean> | null = null;

/**
 * Runs Google UMP before any ad request and initializes the SDK only when ads
 * are allowed. A declined or failed consent flow hides the banner instead of
 * throwing into the screen.
 */
export function ensureAdsConsent(): Promise<boolean> {
  if (!consentPromise) {
    consentPromise = AdsConsent.gatherConsent()
      .then((info) => info?.canRequestAds !== false)
      .catch((error) => isMissingConsentFormError(error))
      .then(async (allowed) => {
        if (!allowed) return false;
        try {
          await mobileAds().initialize();
          return true;
        } catch {
          return false;
        }
      });
  }
  return consentPromise;
}

export function resetAdsConsentForTests(): void {
  consentPromise = null;
}
