import React from 'react';
import { Linking } from 'react-native';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { apiClient } from '@/services/api/client';
import { getStorage, saveStorage } from '@/lib/persistent-storage';
import {
  AppUpdateState,
  DISMISSED_UPDATE_BUILD_KEY,
  useAppUpdate,
} from '@/hooks/use-app-update';

jest.mock('@/services/api/client', () => ({
  apiClient: { get: jest.fn() },
}));

jest.mock('@/lib/persistent-storage', () => ({
  getStorage: jest.fn(),
  saveStorage: jest.fn(),
}));

const getMock = apiClient.get as jest.Mock;
const getStorageMock = getStorage as jest.Mock;
const saveStorageMock = saveStorage as jest.Mock;

const release = {
  latestBuild: 12,
  latestVersion: '1.0.10',
  minBuild: 0,
  storeUrl: 'market://details?id=com.monevo.app',
};

let latest: AppUpdateState | null = null;
const rendered: ReactTestRenderer[] = [];

function Harness({ enabled = true }: { enabled?: boolean }) {
  latest = useAppUpdate(enabled);
  return null;
}

/** Lets the version check finish: fetch, storage read, state updates. */
async function flush() {
  await act(async () => {
    for (let tick = 0; tick < 6; tick += 1) {
      await Promise.resolve();
    }
  });
}

async function mount(props: { enabled?: boolean } = {}) {
  latest = null;
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(<Harness {...props} />);
  });
  await flush();
  rendered.push(tree);
  return tree;
}

afterEach(() => {
  act(() => {
    rendered.forEach((tree) => tree.unmount());
  });
  rendered.length = 0;
});

beforeEach(() => {
  jest.clearAllMocks();
  getMock.mockResolvedValue({ data: release });
  getStorageMock.mockResolvedValue(null);
  saveStorageMock.mockResolvedValue(undefined);
});

describe('useAppUpdate', () => {
  it('prompts when the installed build is behind the published one', async () => {
    await mount();

    expect(getMock).toHaveBeenCalledWith('/app/version', expect.any(Object));
    expect(latest?.visible).toBe(true);
    expect(latest?.decision).toEqual({
      latestBuild: 12,
      latestVersion: '1.0.10',
      required: false,
      storeUrl: 'market://details?id=com.monevo.app',
    });
    expect(latest?.installedLabel).toBe('v1.0.9 (11)');
    expect(latest?.latestLabel).toBe('v1.0.10 (12)');
  });

  it('stays quiet when the installed build is already the newest', async () => {
    getMock.mockResolvedValue({ data: { ...release, latestBuild: 11 } });

    await mount();

    expect(latest?.visible).toBe(false);
    expect(latest?.decision).toBeNull();
  });

  it('never blocks the app when the API check fails', async () => {
    getMock.mockRejectedValue(new Error('offline'));

    await mount();

    expect(latest?.visible).toBe(false);
    expect(latest?.decision).toBeNull();
  });

  it('does not check before the session is restored', async () => {
    await mount({ enabled: false });

    expect(getMock).not.toHaveBeenCalled();
    expect(latest?.visible).toBe(false);
  });

  it('respects an earlier "Later" on the same build', async () => {
    getStorageMock.mockResolvedValue('12');

    await mount();

    expect(latest?.visible).toBe(false);
  });

  it('saves the dismissed build so it does not prompt again', async () => {
    const tree = await mount();

    await act(async () => {
      latest?.dismiss();
    });
    await flush();

    expect(saveStorageMock).toHaveBeenCalledWith(
      DISMISSED_UPDATE_BUILD_KEY,
      '12',
    );
    expect(latest?.visible).toBe(false);
    expect(tree).toBeDefined();
  });

  it('keeps prompting below the supported floor and never records a dismissal', async () => {
    getMock.mockResolvedValue({ data: { ...release, minBuild: 12 } });
    getStorageMock.mockResolvedValue('12');

    await mount();
    expect(latest?.visible).toBe(true);
    expect(latest?.decision?.required).toBe(true);

    await act(async () => {
      latest?.dismiss();
    });
    await flush();

    expect(saveStorageMock).not.toHaveBeenCalled();
  });

  it('opens the Play listing in a browser when market:// is unavailable', async () => {
    await mount();

    await act(async () => {
      latest?.openStore();
    });

    expect(Linking.openURL).toHaveBeenCalledWith(
      'https://play.google.com/store/apps/details?id=com.monevo.app',
    );
  });
});
