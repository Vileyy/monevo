import {
  getSupportedBankPackageNames,
  isNotificationListenerEnabled,
  openNotificationListenerSettings,
  setupNativeBankNotificationListener,
  syncAllowedBankPackages,
} from '../../src/features/bank-sync/services/notificationListener';
import { SUPPORTED_BANKS } from '../../src/features/bank-sync/utils/bankParsers';

describe('bank notification package allowlist', () => {
  it('collects the package names of every supported bank', () => {
    const packages = getSupportedBankPackageNames();

    for (const bank of Object.values(SUPPORTED_BANKS)) {
      for (const packageName of bank.packageNames) {
        expect(packages).toContain(packageName);
      }
    }
  });

  it('includes the packages of MB and VPBank specifically', () => {
    const packages = getSupportedBankPackageNames();

    expect(packages).toContain('com.mbmobile');
    expect(packages).toContain('com.vpb.mbanking');
  });

  it('returns unique, non-empty package names without the generic bank', () => {
    const packages = getSupportedBankPackageNames();

    expect(new Set(packages).size).toBe(packages.length);
    expect(packages.every((pkg) => pkg.trim().length > 0)).toBe(true);
    expect(packages).toHaveLength(
      Object.values(SUPPORTED_BANKS)
        .flatMap((bank) => bank.packageNames)
        .filter((pkg) => pkg.trim().length > 0).length,
    );
  });
});

describe('bank notification listener on iOS', () => {
  it('reports the listener as unavailable', async () => {
    await expect(isNotificationListenerEnabled()).resolves.toBe(false);
  });

  it('syncs the allowlist without throwing when no native module exists', () => {
    expect(() => syncAllowedBankPackages()).not.toThrow();
  });

  it('returns a no-op unsubscribe when the native module is missing', () => {
    const onNotification = jest.fn();
    const unsubscribe = setupNativeBankNotificationListener(onNotification);

    expect(typeof unsubscribe).toBe('function');
    expect(() => unsubscribe()).not.toThrow();
    expect(onNotification).not.toHaveBeenCalled();
  });

  it('opens the app settings instead of the notification-access screen', async () => {
    await expect(openNotificationListenerSettings()).resolves.toBe(true);
  });
});
