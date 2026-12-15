import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PlayPublishedRelease,
  PlayTrackClient,
  pickPublishedRelease,
} from './play-track.client';

/** Opens the Play listing of the installed app (Android only). */
export const DEFAULT_STORE_URL = 'market://details?id=com.monevo.app';

/** Play is only asked once per window; the answer (including failures) is cached. */
export const PLAY_RELEASE_CACHE_TTL_MS = 30 * 60 * 1000;

/**
 * Public release numbers. `latestBuild` is the versionCode of the newest AAB on
 * Play; `minBuild` is the oldest build still allowed to work. Both default to
 * 0 so an API that was never configured never nags or locks a tester out.
 */
export interface AppVersionInfo {
  latestBuild: number;
  latestVersion: string;
  minBuild: number;
  storeUrl: string;
  /** Bank-notification sync remote switch; off unless enabled. */
  bankSyncEnabled: boolean;
}

export interface AppVersionSource {
  LATEST_BUILD?: string;
  LATEST_VERSION?: string;
  MIN_BUILD?: string;
  PLAY_STORE_URL?: string;
  BANK_SYNC_ENABLED?: string;
}

/** Anything that is not a positive integer collapses to `fallback`. */
export function parseBuildNumber(
  value: string | undefined | null,
  fallback = 0,
): number {
  const parsed = Number((value ?? '').trim());
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
}

/** Only a literal `true` enables a feature flag. */
export function parseFeatureFlag(value: string | undefined | null): boolean {
  return (value ?? '').trim().toLowerCase() === 'true';
}

export function buildAppVersionInfo(
  source: AppVersionSource = {},
): AppVersionInfo {
  const latestBuild = parseBuildNumber(source.LATEST_BUILD);
  const requestedMin = parseBuildNumber(source.MIN_BUILD);

  return {
    latestBuild,
    latestVersion: (source.LATEST_VERSION ?? '').trim(),
    // A floor above the published build would lock out every client at once.
    minBuild: Math.min(requestedMin, latestBuild),
    storeUrl: (source.PLAY_STORE_URL ?? '').trim() || DEFAULT_STORE_URL,
    bankSyncEnabled: parseFeatureFlag(source.BANK_SYNC_ENABLED),
  };
}

interface PlayReleaseCacheEntry {
  release: PlayPublishedRelease | null;
  expiresAt: number;
}

@Injectable()
export class AppVersionService {
  private readonly logger = new Logger(AppVersionService.name);
  private playCache: PlayReleaseCacheEntry | null = null;
  private playLookup: Promise<PlayPublishedRelease | null> | null = null;

  constructor(private readonly configService: ConfigService) {}

  async getVersion(): Promise<AppVersionInfo> {
    const source: AppVersionSource = {
      LATEST_BUILD: this.configService.get<string>('LATEST_BUILD'),
      LATEST_VERSION: this.configService.get<string>('LATEST_VERSION'),
      MIN_BUILD: this.configService.get<string>('MIN_BUILD'),
      PLAY_STORE_URL: this.configService.get<string>('PLAY_STORE_URL'),
      BANK_SYNC_ENABLED: this.configService.get<string>('BANK_SYNC_ENABLED'),
    };

    const published = await this.getPublishedPlayRelease();
    if (
      published &&
      published.versionCode > parseBuildNumber(source.LATEST_BUILD)
    ) {
      source.LATEST_BUILD = String(published.versionCode);
      source.LATEST_VERSION = published.versionName || source.LATEST_VERSION;
    }

    return buildAppVersionInfo(source);
  }

  private async getPublishedPlayRelease(): Promise<PlayPublishedRelease | null> {
    const path = (
      this.configService.get<string>('PLAY_SERVICE_ACCOUNT_JSON') ?? ''
    ).trim();
    if (!path) return null;

    if (this.playCache && Date.now() < this.playCache.expiresAt) {
      return this.playCache.release;
    }
    if (!this.playLookup) {
      this.playLookup = this.lookupPlayRelease(path)
        .then((release) => {
          this.playCache = {
            release,
            expiresAt: Date.now() + PLAY_RELEASE_CACHE_TTL_MS,
          };
          return release;
        })
        .catch((error: unknown) => {
          const message =
            error instanceof Error ? error.message : String(error);
          this.logger.warn(`Play release lookup failed: ${message}`);
          this.playCache = {
            release: null,
            expiresAt: Date.now() + PLAY_RELEASE_CACHE_TTL_MS,
          };
          return null;
        })
        .finally(() => {
          this.playLookup = null;
        });
    }
    return this.playLookup;
  }

  private async lookupPlayRelease(
    path: string,
  ): Promise<PlayPublishedRelease | null> {
    const releases = await new PlayTrackClient(path).fetchTrackReleases();
    return pickPublishedRelease(releases);
  }
}
