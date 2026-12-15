import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AppVersionService,
  PLAY_RELEASE_CACHE_TTL_MS,
} from '../../src/app-version/app-version.service';
import {
  PLAY_API_BASE,
  PLAY_TOKEN_URL,
  parseReleaseVersionName,
  pickPublishedRelease,
} from '../../src/app-version/play-track.client';

function jsonResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(payload),
  } as Response;
}

function serviceWith(values: Record<string, string | undefined>) {
  const config = {
    get: (key: string) => values[key],
  } as unknown as ConfigService;
  return new AppVersionService(config);
}

function fetchUrl(input: string | URL | Request): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

const TRACK_URL = `${PLAY_API_BASE}/edits/edit-1/tracks/alpha`;

function mockPlayFetch(
  releases: unknown,
  overrides: {
    token?: () => Promise<Response>;
    edit?: () => Promise<Response>;
    track?: () => Promise<Response>;
  } = {},
) {
  return jest.spyOn(global, 'fetch').mockImplementation((input) => {
    const url = fetchUrl(input);
    if (url === PLAY_TOKEN_URL) {
      return (
        overrides.token?.() ??
        Promise.resolve(jsonResponse({ access_token: 'token-1' }))
      );
    }
    if (url === `${PLAY_API_BASE}/edits`) {
      return (
        overrides.edit?.() ?? Promise.resolve(jsonResponse({ id: 'edit-1' }))
      );
    }
    if (url === TRACK_URL) {
      return overrides.track?.() ?? Promise.resolve(jsonResponse({ releases }));
    }
    if (url === `${PLAY_API_BASE}/edits/edit-1`) {
      return Promise.resolve(jsonResponse({}));
    }
    return Promise.resolve(jsonResponse({}, false, 404));
  });
}

function trackFetchCount(fetchMock: jest.SpyInstance): number {
  return fetchMock.mock.calls.filter(
    ([input]) => fetchUrl(input as string | URL | Request) === TRACK_URL,
  ).length;
}

describe('pickPublishedRelease', () => {
  it('ignores draft, inProgress and halted releases', () => {
    expect(
      pickPublishedRelease([
        { name: '1.0.15', versionCodes: ['16'], status: 'draft' },
        { name: '1.0.16', versionCodes: ['17'], status: 'inProgress' },
        { name: '1.0.17', versionCodes: ['18'], status: 'halted' },
      ]),
    ).toBeNull();
  });

  it('picks the highest versionCode among completed releases', () => {
    expect(
      pickPublishedRelease([
        { name: '1.0.16', versionCodes: ['17'], status: 'completed' },
        { name: ' 1.0.18 ', versionCodes: ['19'], status: 'completed' },
        { name: '1.0.17', versionCodes: ['18'], status: 'completed' },
        { name: '1.0.19', versionCodes: ['20'], status: 'inProgress' },
      ]),
    ).toEqual({ versionCode: 19, versionName: '1.0.18' });
  });

  it('strips the generated build wrapper from Play release names', () => {
    expect(parseReleaseVersionName('18 (1.0.16)')).toBe('1.0.16');
    expect(parseReleaseVersionName('1.0.17')).toBe('1.0.17');
    expect(parseReleaseVersionName('  ')).toBe('');
    expect(
      pickPublishedRelease([
        { name: '18 (1.0.16)', versionCodes: ['18'], status: 'completed' },
      ]),
    ).toEqual({ versionCode: 18, versionName: '1.0.16' });
  });

  it('uses the highest code inside a multi-code release and skips invalid entries', () => {
    expect(
      pickPublishedRelease([
        { name: 'bad', versionCodes: ['abc', '0'], status: 'completed' },
        { name: '1.0.20', versionCodes: ['21', '22'], status: 'completed' },
      ]),
    ).toEqual({ versionCode: 22, versionName: '1.0.20' });
    expect(pickPublishedRelease(undefined)).toBeNull();
  });
});

describe('AppVersionService Play track lookup', () => {
  let tempDir: string;
  let serviceAccountPath: string;
  let warnSpy: jest.SpyInstance;

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'monevo-play-'));
    serviceAccountPath = join(tempDir, 'service-account.json');
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    writeFileSync(
      serviceAccountPath,
      JSON.stringify({
        client_email: 'release-reader@monevo.iam.gserviceaccount.com',
        private_key: privateKey,
      }),
    );
  });

  afterAll(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    warnSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reports a completed release newer than the env values', async () => {
    const fetchMock = mockPlayFetch([
      { name: '1.0.17', versionCodes: ['19'], status: 'completed' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '18',
      LATEST_VERSION: '1.0.16',
      MIN_BUILD: '15',
    });

    await expect(service.getVersion()).resolves.toEqual({
      latestBuild: 19,
      latestVersion: '1.0.17',
      minBuild: 15,
      storeUrl: 'market://details?id=com.monevo.app',
      bankSyncEnabled: false,
    });
    expect(trackFetchCount(fetchMock)).toBe(1);
  });

  it('keeps the env build when it is already newer than Play', async () => {
    mockPlayFetch([
      { name: '1.0.17', versionCodes: ['19'], status: 'completed' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '20',
      LATEST_VERSION: '1.1.0',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(20);
    expect(info.latestVersion).toBe('1.1.0');
  });

  it('never exposes a draft or in-progress release', async () => {
    mockPlayFetch([
      { name: '1.0.18', versionCodes: ['20'], status: 'draft' },
      { name: '1.0.19', versionCodes: ['21'], status: 'inProgress' },
      { name: '1.0.20', versionCodes: ['22'], status: 'halted' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '18',
      LATEST_VERSION: '1.0.16',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(18);
    expect(info.latestVersion).toBe('1.0.16');
  });

  it('reports the latest completed release even when a newer draft exists', async () => {
    mockPlayFetch([
      { name: '1.0.17', versionCodes: ['19'], status: 'completed' },
      { name: '1.0.18', versionCodes: ['20'], status: 'inProgress' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '18',
      LATEST_VERSION: '1.0.16',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(19);
    expect(info.latestVersion).toBe('1.0.17');
  });

  it('caches the Play answer for the TTL window', async () => {
    const fetchMock = mockPlayFetch([
      { name: '1.0.17', versionCodes: ['19'], status: 'completed' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
    });

    await service.getVersion();
    jest
      .spyOn(Date, 'now')
      .mockReturnValue(1_000_000 + PLAY_RELEASE_CACHE_TTL_MS - 1);
    await service.getVersion();
    expect(trackFetchCount(fetchMock)).toBe(1);

    jest
      .spyOn(Date, 'now')
      .mockReturnValue(1_000_000 + PLAY_RELEASE_CACHE_TTL_MS);
    await service.getVersion();
    expect(trackFetchCount(fetchMock)).toBe(2);
  });

  it('coalesces concurrent requests into a single Play call', async () => {
    const fetchMock = mockPlayFetch([
      { name: '1.0.17', versionCodes: ['19'], status: 'completed' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
    });

    const results = await Promise.all([
      service.getVersion(),
      service.getVersion(),
      service.getVersion(),
    ]);

    expect(results.every((info) => info.latestBuild === 19)).toBe(true);
    expect(trackFetchCount(fetchMock)).toBe(1);
  });

  it('skips Play entirely when no service account path is configured', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    const service = serviceWith({ LATEST_BUILD: '12' });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(12);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('falls back to env values when the credentials file is unreadable', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: join(tempDir, 'missing.json'),
      LATEST_BUILD: '12',
      LATEST_VERSION: '1.0.10',
      MIN_BUILD: '11',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(12);
    expect(info.latestVersion).toBe('1.0.10');
    expect(info.minBuild).toBe(11);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back when the service account JSON is malformed', async () => {
    const malformedPath = join(tempDir, 'malformed.json');
    writeFileSync(malformedPath, '{"client_email": ""}');
    mockPlayFetch([]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: malformedPath,
      LATEST_BUILD: '12',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(12);
    expect(info.latestVersion).toBe('');
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back on a 401/403 from the Play API without throwing', async () => {
    mockPlayFetch([], {
      token: () => Promise.resolve(jsonResponse({}, false, 403)),
    });
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '12',
      LATEST_VERSION: '1.0.10',
      MIN_BUILD: '11',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(12);
    expect(info.latestVersion).toBe('1.0.10');
    expect(info.minBuild).toBe(11);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back on a malformed track response', async () => {
    mockPlayFetch(undefined, {
      track: () => Promise.resolve(jsonResponse({ track: 'alpha' })),
    });
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '12',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(12);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back on a Play timeout and caches the failure to avoid request amplification', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockRejectedValue(
        new DOMException('The operation timed out.', 'TimeoutError'),
      );
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '12',
      LATEST_VERSION: '1.0.10',
      MIN_BUILD: '11',
    });

    const first = await service.getVersion();
    const second = await service.getVersion();

    expect(first).toEqual(second);
    expect(first.latestBuild).toBe(12);
    expect(first.minBuild).toBe(11);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });

  it('keeps MIN_BUILD env-driven and clamps it to the Play build', async () => {
    mockPlayFetch([
      { name: '1.0.17', versionCodes: ['19'], status: 'completed' },
    ]);
    const service = serviceWith({
      PLAY_SERVICE_ACCOUNT_JSON: serviceAccountPath,
      LATEST_BUILD: '18',
      MIN_BUILD: '25',
    });

    const info = await service.getVersion();

    expect(info.latestBuild).toBe(19);
    expect(info.minBuild).toBe(19);
  });
});
