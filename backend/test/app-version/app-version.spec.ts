import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AppVersionController } from '../../src/app-version/app-version.controller';
import {
  AppVersionService,
  DEFAULT_STORE_URL,
  buildAppVersionInfo,
  parseBuildNumber,
} from '../../src/app-version/app-version.service';

function configWith(values: Record<string, string | undefined>) {
  return {
    provide: ConfigService,
    useValue: {
      get: jest.fn((key: string) => values[key]),
    },
  };
}

describe('parseBuildNumber', () => {
  it('accepts positive integers, including padded strings', () => {
    expect(parseBuildNumber('12')).toBe(12);
    expect(parseBuildNumber(' 7 ')).toBe(7);
    expect(parseBuildNumber('3.9')).toBe(3);
  });

  it('collapses anything unusable to the fallback', () => {
    expect(parseBuildNumber(undefined)).toBe(0);
    expect(parseBuildNumber('')).toBe(0);
    expect(parseBuildNumber('abc')).toBe(0);
    expect(parseBuildNumber('0')).toBe(0);
    expect(parseBuildNumber('-4')).toBe(0);
    expect(parseBuildNumber('Infinity')).toBe(0);
    expect(parseBuildNumber(null, 5)).toBe(5);
  });
});

describe('buildAppVersionInfo', () => {
  it('never prompts when the release numbers are not configured', () => {
    expect(buildAppVersionInfo({})).toEqual({
      latestBuild: 0,
      latestVersion: '',
      minBuild: 0,
      storeUrl: DEFAULT_STORE_URL,
      bankSyncEnabled: false,
    });
  });

  it('reads the published build and the store override', () => {
    expect(
      buildAppVersionInfo({
        LATEST_BUILD: '12',
        LATEST_VERSION: '1.0.10',
        MIN_BUILD: '10',
        PLAY_STORE_URL: 'https://play.google.com/store/apps/details?id=test',
      }),
    ).toEqual({
      latestBuild: 12,
      latestVersion: '1.0.10',
      minBuild: 10,
      storeUrl: 'https://play.google.com/store/apps/details?id=test',
      bankSyncEnabled: false,
    });
  });

  it('clamps a floor above the published build so nobody is locked out', () => {
    const info = buildAppVersionInfo({ LATEST_BUILD: '11', MIN_BUILD: '99' });
    expect(info.minBuild).toBe(11);
  });

  it('ignores a store URL made only of whitespace', () => {
    expect(buildAppVersionInfo({ PLAY_STORE_URL: '   ' }).storeUrl).toBe(
      DEFAULT_STORE_URL,
    );
  });
});

describe('bank sync feature flag', () => {
  it('stays off unless the API literally says true', () => {
    expect(buildAppVersionInfo({}).bankSyncEnabled).toBe(false);
    expect(buildAppVersionInfo({ BANK_SYNC_ENABLED: '' }).bankSyncEnabled).toBe(
      false,
    );
    expect(
      buildAppVersionInfo({ BANK_SYNC_ENABLED: 'false' }).bankSyncEnabled,
    ).toBe(false);
    expect(
      buildAppVersionInfo({ BANK_SYNC_ENABLED: '1' }).bankSyncEnabled,
    ).toBe(false);
    expect(
      buildAppVersionInfo({ BANK_SYNC_ENABLED: 'yes' }).bankSyncEnabled,
    ).toBe(false);
  });

  it('turns on when the API enables it', () => {
    expect(
      buildAppVersionInfo({ BANK_SYNC_ENABLED: 'true' }).bankSyncEnabled,
    ).toBe(true);
    expect(
      buildAppVersionInfo({ BANK_SYNC_ENABLED: ' TRUE ' }).bankSyncEnabled,
    ).toBe(true);
  });
});

describe('AppVersionController', () => {
  async function createController(values: Record<string, string | undefined>) {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppVersionController],
      providers: [AppVersionService, configWith(values)],
    }).compile();

    return module.get<AppVersionController>(AppVersionController);
  }

  it('serves the configured release numbers to the app', async () => {
    const controller = await createController({
      LATEST_BUILD: '12',
      LATEST_VERSION: '1.0.10',
      MIN_BUILD: '11',
    });

    expect(await controller.getVersion()).toEqual({
      latestBuild: 12,
      latestVersion: '1.0.10',
      minBuild: 11,
      storeUrl: DEFAULT_STORE_URL,
      bankSyncEnabled: false,
    });
  });

  it('stays inert on an unconfigured API', async () => {
    const controller = await createController({});

    expect(await controller.getVersion()).toEqual({
      latestBuild: 0,
      latestVersion: '',
      minBuild: 0,
      storeUrl: DEFAULT_STORE_URL,
      bankSyncEnabled: false,
    });
  });

  it('serves the env fallback when the Play lookup is disabled', async () => {
    const controller = await createController({ MIN_BUILD: '11' });

    expect(await controller.getVersion()).toEqual({
      latestBuild: 0,
      latestVersion: '',
      minBuild: 0,
      storeUrl: DEFAULT_STORE_URL,
      bankSyncEnabled: false,
    });
  });
});
