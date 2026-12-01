import { resolveGuestAccessEnabled } from '../../src/auth/guest-access';

const configWith = (value: string | undefined) =>
  ({
    get: jest.fn((key: string) =>
      key === 'GUEST_ACCESS_ENABLED' ? value : undefined,
    ),
  }) as never;

describe('resolveGuestAccessEnabled', () => {
  it('is enabled by default so testers can enter without Google', () => {
    expect(resolveGuestAccessEnabled(configWith(undefined))).toBe(true);
  });

  it('reads an explicit false, ignoring case and spaces', () => {
    expect(resolveGuestAccessEnabled(configWith(' FALSE '))).toBe(false);
  });

  it('stays enabled for an explicit true', () => {
    expect(resolveGuestAccessEnabled(configWith('true'))).toBe(true);
  });
});
