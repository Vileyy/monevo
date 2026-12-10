import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { apiClient } from '@/services/api/client';
import { getStorage, saveStorage } from '@/lib/persistent-storage';
import {
  AppUpdateDecision,
  PLAY_STORE_FALLBACK_URL,
  formatAppVersion,
  normalizeAppVersionInfo,
  planAppUpdate,
  resolveStoreUrl,
  shouldPromptUpdate,
} from '@/lib/app-version';

/** Remembers the build the user answered "Later" to. */
export const DISMISSED_UPDATE_BUILD_KEY = 'monevo_app_update_dismissed_build';

/** A slow version check must never hold the app hostage. */
const VERSION_CHECK_TIMEOUT_MS = 8_000;

export interface AppUpdateState {
  visible: boolean;
  decision: AppUpdateDecision | null;
  /** Labels shown in the dialog, e.g. "v1.0.9 (11)". */
  installedLabel: string;
  latestLabel: string;
  openStore: () => void;
  dismiss: () => void;
}

/** The build the user is running right now, or `null` when unknown. */
export function currentBuildNumber(): number | null {
  const build =
    Application.nativeBuildVersion ??
    Constants.expoConfig?.android?.versionCode ??
    null;
  return build === null ? null : Number(build);
}

function currentVersionLabel(build: number | null): string {
  return formatAppVersion({
    version:
      Application.nativeApplicationVersion ?? Constants.expoConfig?.version,
    build,
  });
}

async function fetchVersionInfo() {
  const response = await apiClient.get('/app/version', {
    timeout: VERSION_CHECK_TIMEOUT_MS,
  });
  return normalizeAppVersionInfo(response.data);
}

/**
 * Checks once per launch whether the Play Store carries a newer build and
 * exposes the dialog state. Failures are silent: an unreachable API never
 * blocks or interrupts the app.
 */
export function useAppUpdate(enabled: boolean): AppUpdateState {
  const [decision, setDecision] = useState<AppUpdateDecision | null>(null);
  const [visible, setVisible] = useState(false);
  const [installedBuild, setInstalledBuild] = useState<number | null>(null);
  const hasChecked = useRef(false);

  useEffect(() => {
    if (!enabled || hasChecked.current) return;
    hasChecked.current = true;

    let cancelled = false;
    const build = currentBuildNumber();
    setInstalledBuild(build);

    void (async () => {
      let info = null;
      try {
        info = await fetchVersionInfo();
      } catch {
        return;
      }
      if (cancelled) return;

      const planned = planAppUpdate(build, info);
      if (!planned) return;

      const dismissed = await getStorage(DISMISSED_UPDATE_BUILD_KEY);
      if (cancelled || !shouldPromptUpdate(planned, dismissed)) return;

      setDecision(planned);
      setVisible(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const openStore = useCallback(() => {
    if (!decision) return;
    const url = resolveStoreUrl(decision.storeUrl, Platform.OS);

    void Linking.openURL(url).catch(() => {
      if (url !== PLAY_STORE_FALLBACK_URL) {
        void Linking.openURL(PLAY_STORE_FALLBACK_URL).catch(() => {});
      }
    });
  }, [decision]);

  const dismiss = useCallback(() => {
    setVisible(false);
    if (decision?.required) return;
    if (decision) {
      void saveStorage(
        DISMISSED_UPDATE_BUILD_KEY,
        String(decision.latestBuild),
      );
    }
  }, [decision]);

  return {
    visible,
    decision,
    installedLabel: currentVersionLabel(installedBuild),
    latestLabel: formatAppVersion({
      version: decision?.latestVersion,
      build: decision?.latestBuild,
    }),
    openStore,
    dismiss,
  };
}
