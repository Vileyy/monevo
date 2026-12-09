import { AppState, Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { RawNotificationPayload } from '../types';
import { SUPPORTED_BANKS } from '../utils/bankParsers';

/**
 * Native contract implemented by the local Expo module
 * `modules/bank-notification` (Kotlin `BankNotificationModule`).
 */
interface BankNotificationNativeModule {
  isPermissionGrantedAsync(): Promise<boolean>;
  consumeQueuedNotificationsAsync(): Promise<string>;
  setAllowedPackagesAsync(packages: string[]): Promise<void>;
  addListener(
    eventName: 'onBankNotification',
    listener: (payload: RawNotificationPayload) => void,
  ): { remove(): void };
}

type ExpoModulesCore = typeof import('expo-modules-core');

let cachedModule: BankNotificationNativeModule | null | undefined;

function loadExpoModulesCore(): ExpoModulesCore | null {
  try {
    // Loaded lazily so importing this file never touches native modules during
    // tests, web builds or on iOS.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-modules-core') as ExpoModulesCore;
  } catch {
    return null;
  }
}

function getNativeBankModule(): BankNotificationNativeModule | null {
  if (cachedModule !== undefined) return cachedModule;

  if (Platform.OS !== 'android') {
    cachedModule = null;
    return cachedModule;
  }

  const core = loadExpoModulesCore();
  cachedModule =
    core?.requireOptionalNativeModule<BankNotificationNativeModule>(
      'BankNotification',
    ) ?? null;

  return cachedModule;
}

/**
 * Package names of every bank Monevo knows how to parse. The native listener
 * only stores notifications coming from these packages, so unrelated
 * notifications are never read.
 */
export function getSupportedBankPackageNames(): string[] {
  const packages = Object.values(SUPPORTED_BANKS).flatMap(
    (bank) => bank.packageNames,
  );
  return Array.from(new Set(packages.map((pkg) => pkg.trim()).filter(Boolean)));
}

/**
 * Push the bank allowlist to the native listener. Safe to call on every launch;
 * the value is persisted so the service keeps filtering correctly even before
 * the JS bundle has started.
 */
export function syncAllowedBankPackages(): void {
  const nativeModule = getNativeBankModule();
  if (!nativeModule?.setAllowedPackagesAsync) return;

  void nativeModule
    .setAllowedPackagesAsync(getSupportedBankPackageNames())
    .catch(() => {});
}

export async function isNotificationListenerEnabled(): Promise<boolean> {
  const nativeModule = getNativeBankModule();
  if (!nativeModule?.isPermissionGrantedAsync) return false;

  try {
    return await nativeModule.isPermissionGrantedAsync();
  } catch {
    return false;
  }
}

/**
 * Open Android system settings directly to the Notification Access screen
 */
export async function openNotificationListenerSettings(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    try {
      await Linking.openSettings();
      return true;
    } catch {
      return false;
    }
  }

  try {
    // Try opening Android Notification Listener Settings Intent
    await Linking.sendIntent(
      'android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS',
    );
    return true;
  } catch (intentErr) {
    console.warn(
      'Could not open ACTION_NOTIFICATION_LISTENER_SETTINGS, falling back to openSettings',
      intentErr,
    );
    try {
      await Linking.openSettings();
      return true;
    } catch (fallbackErr) {
      console.warn('Could not open settings', fallbackErr);
      return false;
    }
  }
}

function parseQueuedPayloads(raw: string): RawNotificationPayload[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RawNotificationPayload[]) : [];
  } catch {
    return [];
  }
}

/**
 * Subscribe to real-time bank notifications from the Android
 * NotificationListenerService and drain any queued while the app was closed.
 */
export function setupNativeBankNotificationListener(
  onNotification: (payload: RawNotificationPayload) => void,
): () => void {
  const nativeModule = getNativeBankModule();
  if (!nativeModule) return () => {};

  const drainQueue = () => {
    void nativeModule
      .consumeQueuedNotificationsAsync()
      .then((raw) => {
        for (const item of parseQueuedPayloads(raw)) {
          onNotification(item);
        }
      })
      .catch(() => {});
  };

  // Keep the native filter in sync with the JS bank list on every setup.
  syncAllowedBankPackages();
  drainQueue();

  const eventSub = nativeModule.addListener('onBankNotification', (payload) => {
    onNotification(payload);
  });

  const appStateSub = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      drainQueue();
    }
  });

  return () => {
    eventSub.remove();
    appStateSub.remove();
  };
}

/**
 * Listener for user interaction with Monevo bank sync prompt notifications
 */
export function setupBankSyncNotificationHandler(
  onSelectPending: (pendingId: string) => void,
): () => void {
  if (Platform.OS === 'web') return () => {};

  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const data = response.notification.request.content.data;
      if (data && data.type === 'BANK_SYNC_PROMPT' && data.pendingId) {
        onSelectPending(String(data.pendingId));
      }
    },
  );

  return () => {
    subscription.remove();
  };
}
