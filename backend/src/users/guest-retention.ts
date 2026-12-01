import { ConfigService } from '@nestjs/config';

/** Guests are throwaway accounts, so they never outlive a test cycle. */
export const GUEST_RETENTION_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Reads `GUEST_RETENTION_DAYS` (default 14). Values outside 1–365 are ignored
 * so a typo can never keep guest data forever or delete it within minutes.
 */
export function resolveGuestRetentionDays(
  configService: Pick<ConfigService, 'get'>,
): number {
  const configured = Number(
    configService.get<string>('GUEST_RETENTION_DAYS')?.trim(),
  );

  if (!Number.isFinite(configured) || configured < 1 || configured > 365) {
    return GUEST_RETENTION_DAYS;
  }

  return Math.floor(configured);
}

/** Everything created before this instant is past retention. */
export function guestRetentionCutoff(now: Date, days: number): Date {
  return new Date(now.getTime() - days * DAY_MS);
}
