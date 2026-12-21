import React, { useEffect, useState } from 'react';
import { AppState, StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import {
  DefaultTheme,
  ThemeProvider,
  Stack,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as WebBrowser from 'expo-web-browser';
import { ClerkProvider, useAuth, useUser } from '@clerk/expo';
import { PostHogProvider } from 'posthog-react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAuthStore } from '@/store/auth.store';
import { useSettingsStore } from '@/store/settings.store';
import { useCurrencyStore } from '@/store/currency.store';
import { useWalletStore } from '@/store/wallet.store';
import { useTransactionStore } from '@/store/transaction.store';
import { useReminderStore } from '@/store/reminder.store';
import { useRecurringStore } from '@/store/recurring.store';
import { useBankSyncStore } from '@/store/bank-sync.store';
import {
  isBankSyncAvailable,
  useBankSyncGateStore,
} from '@/store/bank-sync-gate.store';
import { BANK_SYNC_BUILD_ENABLED } from '@/lib/bank-sync-gate';
import {
  setupBankSyncNotificationHandler,
  setupNativeBankNotificationListener,
  syncAllowedBankPackages,
} from '@/features/bank-sync/services/notificationListener';
import {
  analytics,
  applyAnalyticsPreference,
  identifyUser,
  resetAnalytics,
} from '@/lib/analytics';
import { tokenCache } from '@/lib/token-cache';
import { initNotifications } from '@/lib/notifications';
import { CLERK_LOAD_TIMEOUT_MS, shouldWaitForClerk } from '@/lib/startup';
import { flushOfflineQueue } from '@/lib/offline/sync';
import { buildClerkProfileUpdates } from '@/features/auth/utils/clerk-profile';
import { UpdateDialog } from '@/components/ui';
import { useAppUpdate } from '@/hooks/use-app-update';

WebBrowser.maybeCompleteAuthSession();

SplashScreen.preventAutoHideAsync().catch(() => {});

const clerkPublishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

if (!clerkPublishableKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Please set it in your .env file.',
  );
}

function ClerkUserSync() {
  const { user: clerkUser, isLoaded } = useUser();
  const updateUser = useAuthStore((state) => state.updateUser);
  const currentUser = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!isLoaded || !clerkUser || !currentUser) return;

    const updates = buildClerkProfileUpdates(currentUser, clerkUser);
    if (Object.keys(updates).length > 0) {
      updateUser(updates);
    }
  }, [isLoaded, clerkUser, currentUser, updateUser]);

  return null;
}

function StartupGate({ children }: { children: React.ReactNode }) {
  const { isLoaded } = useAuth();
  const hasApiSession = useAuthStore((state) => state.isAuthenticated);
  const [hasTimedOut, setHasTimedOut] = useState(false);

  useEffect(() => {
    if (isLoaded || hasApiSession) return;

    const timer = setTimeout(() => setHasTimedOut(true), CLERK_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [isLoaded, hasApiSession]);

  const clerkReady = !shouldWaitForClerk({
    clerkLoaded: isLoaded,
    apiSessionRestored: hasApiSession,
    clerkTimedOut: hasTimedOut,
  });

  return (
    <>
      <AnimatedSplashOverlay clerkReady={clerkReady} />
      {clerkReady ? children : null}
    </>
  );
}

/**
 * Checks the API once per launch for a newer build on the Play Store. Mounted
 * inside the themed tree so the dialog inherits the app's styling.
 */
function AppUpdatePrompt() {
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const { visible, decision, installedLabel, latestLabel, openStore, dismiss } =
    useAppUpdate(isHydrated);

  if (!decision) return null;

  return (
    <UpdateDialog
      visible={visible}
      required={decision.required}
      installedLabel={installedLabel}
      latestLabel={latestLabel}
      onUpdate={openStore}
      onDismiss={dismiss}
    />
  );
}

export default function RootLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const user = useAuthStore((state) => state.user);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const restoreSettings = useSettingsStore((state) => state.restoreSettings);
  const restoreBankSyncSettings = useBankSyncStore(
    (state) => state.restoreBankSyncSettings,
  );
  const settingsHydrated = useSettingsStore((state) => state.isHydrated);
  const shareAnalytics = useSettingsStore((state) => state.shareAnalytics);
  const restoreRates = useCurrencyStore((state) => state.restoreRates);
  const refreshRates = useCurrencyStore((state) => state.refreshRates);
  const segments = useSegments();
  const router = useRouter();

  const bankSyncServerEnabled = useBankSyncGateStore(
    (state) => state.serverEnabled,
  );
  const refreshBankSyncGate = useBankSyncGateStore((state) => state.refresh);
  const bankSyncAvailable = isBankSyncAvailable(bankSyncServerEnabled);
  const bankSyncConsent = useBankSyncStore((state) => state.hasConsent);
  const shouldRunBankSync = bankSyncAvailable && bankSyncConsent;

  useEffect(() => {
    // The remote half of the switch only matters when the build allows it.
    if (BANK_SYNC_BUILD_ENABLED) void refreshBankSyncGate();
  }, [refreshBankSyncGate]);

  useEffect(() => {
    try {
      void initNotifications();
      void Promise.all([
        restoreSession(),
        restoreSettings(),
        restoreBankSyncSettings(),
      ]);
    } catch {}
  }, [restoreSession, restoreSettings, restoreBankSyncSettings]);

  useEffect(() => {
    // Native service needs the allowlist before JS runs, but only when allowed.
    if (!shouldRunBankSync) return;
    syncAllowedBankPackages();
  }, [shouldRunBankSync]);

  useEffect(() => {
    if (!shouldRunBankSync) return;
    const unsubscribe = setupBankSyncNotificationHandler(() => {
      router.push('/(tabs)');
    });
    return unsubscribe;
  }, [router, shouldRunBankSync]);

  useEffect(() => {
    // Flagged off or no consent: never subscribe, never drain the queue.
    if (!isAuthenticated || !shouldRunBankSync) return;
    const unsubscribe = setupNativeBankNotificationListener((payload) => {
      void useBankSyncStore.getState().processNotification(payload);
    });
    return unsubscribe;
  }, [isAuthenticated, shouldRunBankSync]);

  const fetchWallets = useWalletStore((state) => state.fetchWallets);
  const fetchTransactions = useTransactionStore(
    (state) => state.fetchTransactions,
  );
  const fetchReminders = useReminderStore((state) => state.fetchReminders);
  const fetchRecurringRules = useRecurringStore((state) => state.fetchRules);

  // Warm the first screens while the splash is still fading out, so Home draws
  // real data instead of holding its skeleton for another round trip.
  useEffect(() => {
    if (!isAuthenticated) return;
    void Promise.allSettled([
      fetchWallets(),
      fetchTransactions(),
      fetchReminders(),
      fetchRecurringRules(),
    ]);
  }, [
    isAuthenticated,
    fetchWallets,
    fetchTransactions,
    fetchReminders,
    fetchRecurringRules,
  ]);

  // Offline-queued transactions replay as soon as the API answers, and again
  // whenever the app returns to the foreground.
  useEffect(() => {
    if (!isAuthenticated) return;

    const flush = () => {
      void flushOfflineQueue().then((synced) => {
        if (synced === 0) return;
        void fetchWallets();
        void fetchTransactions();
      });
    };

    flush();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') flush();
    });
    return () => subscription.remove();
  }, [isAuthenticated, fetchWallets, fetchTransactions]);

  // Restore the cache first so a slow network never regresses known rates.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await restoreRates();
      if (!cancelled) void refreshRates();
    })();
    return () => {
      cancelled = true;
    };
  }, [restoreRates, refreshRates]);

  useEffect(() => {
    if (!isHydrated) return;

    if (isAuthenticated && user) {
      identifyUser(user);
    } else {
      resetAnalytics();
    }
  }, [isAuthenticated, isHydrated, user]);

  // Honour the analytics opt-out from Settings. Runs after the stored
  // preference is restored and again whenever the user flips the switch.
  useEffect(() => {
    if (!settingsHydrated) return;
    applyAnalyticsPreference(shareAnalytics);
  }, [settingsHydrated, shareAnalytics]);

  useEffect(() => {
    if (!isHydrated) return;

    const inProtectedGroup =
      segments[0] === '(tabs)' || segments[0] === 'add-transaction';

    if (!isAuthenticated && inProtectedGroup) {
      router.replace('/login');
    } else if (
      isAuthenticated &&
      (segments[0] === 'login' ||
        segments[0] === 'register' ||
        segments[0] === 'onboarding')
    ) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isHydrated, segments, router]);

  const app = (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar barStyle="dark-content" />
      <ErrorBoundary>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="oauth-native-callback" />
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="add-transaction"
            options={{ presentation: 'modal' }}
          />
        </Stack>
        <AppUpdatePrompt />
      </ErrorBoundary>
    </ThemeProvider>
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        tokenCache={tokenCache}
      >
        <StartupGate>
          <ClerkUserSync />
          {analytics ? (
            <PostHogProvider
              client={analytics}
              // Never capture view text here: transaction amounts, notes,
              // wallet balances and profile details are sensitive.
              autocapture={{ captureTouches: false }}
            >
              {app}
            </PostHogProvider>
          ) : (
            app
          )}
        </StartupGate>
      </ClerkProvider>
    </GestureHandlerRootView>
  );
}
