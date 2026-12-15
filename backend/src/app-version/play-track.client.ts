import { createSign } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export const PLAY_PACKAGE_NAME = 'com.monevo.app';
export const PLAY_TRACK = 'alpha';
export const PLAY_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const PLAY_API_BASE = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PLAY_PACKAGE_NAME}`;
export const PLAY_SCOPE = 'https://www.googleapis.com/auth/androidpublisher';

const PLAY_TIMEOUT_MS = 5_000;

export interface PlayTrackRelease {
  name?: string;
  versionCodes?: string[];
  status?: string;
}

export interface PlayPublishedRelease {
  versionCode: number;
  versionName: string;
}

interface ServiceAccount {
  clientEmail: string;
  privateKey: string;
}

interface TrackPayload {
  releases?: unknown;
}

/** Play names releases like `18 (1.0.16)`; the dialog only wants the version part. */
export function parseReleaseVersionName(name: string | undefined): string {
  const raw = (name ?? '').trim();
  const generated = /^\d+\s*\(([^)]+)\)$/.exec(raw);
  return (generated ? generated[1] : raw).trim();
}

/** Highest completed release on the track; drafts, in-progress and halted ones never count. */
export function pickPublishedRelease(
  releases: PlayTrackRelease[] | undefined,
): PlayPublishedRelease | null {
  let best: PlayPublishedRelease | null = null;

  for (const release of releases ?? []) {
    if (release?.status !== 'completed') continue;
    const codes = (
      Array.isArray(release.versionCodes) ? release.versionCodes : []
    )
      .map((raw) => Number(String(raw).trim()))
      .filter((code) => Number.isInteger(code) && code > 0);
    if (codes.length === 0) continue;

    const versionCode = Math.max(...codes);
    if (!best || versionCode > best.versionCode) {
      best = {
        versionCode,
        versionName: parseReleaseVersionName(release.name),
      };
    }
  }

  return best;
}

async function loadServiceAccount(path: string): Promise<ServiceAccount> {
  const raw = await readFile(path, 'utf8');
  const parsed = JSON.parse(raw) as {
    client_email?: unknown;
    private_key?: unknown;
  };
  const clientEmail =
    typeof parsed?.client_email === 'string' ? parsed.client_email.trim() : '';
  const privateKey =
    typeof parsed?.private_key === 'string' ? parsed.private_key : '';
  if (!clientEmail || !privateKey.trim()) {
    throw new Error(
      'Play service account JSON is missing client_email or private_key',
    );
  }
  return { clientEmail, privateKey };
}

export function signServiceAccountJwt(
  account: ServiceAccount,
  nowSeconds = Math.floor(Date.now() / 1000),
): string {
  const header = Buffer.from(
    JSON.stringify({ alg: 'RS256', typ: 'JWT' }),
  ).toString('base64url');
  const claims = Buffer.from(
    JSON.stringify({
      iss: account.clientEmail,
      scope: PLAY_SCOPE,
      aud: PLAY_TOKEN_URL,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  ).toString('base64url');

  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${claims}`);
  signer.end();
  const signature = signer.sign(account.privateKey).toString('base64url');
  return `${header}.${claims}.${signature}`;
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(PLAY_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Play API responded ${response.status}`);
  }
  return (await response.json()) as T;
}

export class PlayTrackClient {
  constructor(private readonly serviceAccountPath: string) {}

  async fetchTrackReleases(): Promise<PlayTrackRelease[]> {
    const account = await loadServiceAccount(this.serviceAccountPath);
    const assertion = signServiceAccountJwt(account);
    const tokenResponse = await requestJson<{ access_token?: unknown }>(
      PLAY_TOKEN_URL,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion,
        }),
      },
    );
    const token =
      typeof tokenResponse?.access_token === 'string'
        ? tokenResponse.access_token
        : '';
    if (!token) throw new Error('Play token response has no access_token');

    const headers = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
    const editResponse = await requestJson<{ id?: unknown }>(
      `${PLAY_API_BASE}/edits`,
      { method: 'POST', headers, body: '{}' },
    );
    const editId = typeof editResponse?.id === 'string' ? editResponse.id : '';
    if (!editId) throw new Error('Play edit response has no id');

    try {
      const track = await requestJson<TrackPayload>(
        `${PLAY_API_BASE}/edits/${encodeURIComponent(editId)}/tracks/${PLAY_TRACK}`,
        { method: 'GET', headers },
      );
      if (!Array.isArray(track?.releases)) {
        throw new Error('Play track response has no releases');
      }
      return track.releases as PlayTrackRelease[];
    } finally {
      // Reading the track needs an open edit; drop it so Play does not keep stale ones.
      await fetch(`${PLAY_API_BASE}/edits/${encodeURIComponent(editId)}`, {
        method: 'DELETE',
        headers,
        signal: AbortSignal.timeout(PLAY_TIMEOUT_MS),
      }).catch(() => undefined);
    }
  }
}
