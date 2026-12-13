import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useSettingsStore } from '@/store/settings.store';
import { LegalPage, legalPageUrl } from './legal-pages';

/**
 * Open a legal page in the in-app browser, falling back to the system browser.
 * Throws when the legal site URL is not configured so the screen can explain why.
 */
export async function openLegalPage(page: LegalPage): Promise<void> {
  const language = useSettingsStore.getState().language;
  const url = legalPageUrl(page, undefined, language);
  if (!url) {
    throw new Error(
      'Legal pages are not configured. Set EXPO_PUBLIC_LEGAL_BASE_URL and rebuild the app.',
    );
  }

  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    await Linking.openURL(url);
  }
}
