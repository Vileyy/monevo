import { ConfigService } from '@nestjs/config';

/**
 * Guest sign-in lets testers and Play reviewers open the app without a Google
 * account. Every call creates a real, isolated user row (own wallet, own
 * categories), so it stays a deliberate opt-out instead of a hidden default:
 * set `GUEST_ACCESS_ENABLED=false` to close the endpoint.
 */
export function resolveGuestAccessEnabled(
  configService: Pick<ConfigService, 'get'>,
): boolean {
  const configured = configService
    .get<string>('GUEST_ACCESS_ENABLED')
    ?.trim()
    .toLowerCase();

  return configured !== 'false';
}
