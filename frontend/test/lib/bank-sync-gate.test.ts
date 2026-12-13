import {
  canEnableBankSync,
  resolveBankSyncAvailability,
  shouldStartBankSyncListener,
} from '@/lib/bank-sync-gate';

describe('bank sync gate', () => {
  it('needs both the build flag and the server flag', () => {
    expect(
      resolveBankSyncAvailability({ buildEnabled: true, serverEnabled: true }),
    ).toBe(true);
    expect(
      resolveBankSyncAvailability({ buildEnabled: true, serverEnabled: false }),
    ).toBe(false);
    expect(
      resolveBankSyncAvailability({ buildEnabled: false, serverEnabled: true }),
    ).toBe(false);
    expect(
      resolveBankSyncAvailability({ buildEnabled: false, serverEnabled: null }),
    ).toBe(false);
  });

  it('defaults to off when nothing is configured', () => {
    // `BANK_SYNC_BUILD_ENABLED` is unset in the test environment.
    expect(resolveBankSyncAvailability()).toBe(false);
  });

  it('never subscribes while the feature is off', () => {
    const base = {
      available: true,
      isAuthenticated: true,
      isEnabled: true,
      hasConsent: true,
    };

    expect(shouldStartBankSyncListener(base)).toBe(true);
    expect(shouldStartBankSyncListener({ ...base, available: false })).toBe(
      false,
    );
    expect(
      shouldStartBankSyncListener({ ...base, isAuthenticated: false }),
    ).toBe(false);
    expect(shouldStartBankSyncListener({ ...base, isEnabled: false })).toBe(
      false,
    );
    expect(shouldStartBankSyncListener({ ...base, hasConsent: false })).toBe(
      false,
    );
  });

  it('only allows enabling after consent', () => {
    expect(canEnableBankSync({ available: true, hasConsent: true })).toBe(true);
    expect(canEnableBankSync({ available: true, hasConsent: false })).toBe(
      false,
    );
    expect(canEnableBankSync({ available: false, hasConsent: true })).toBe(
      false,
    );
  });
});
