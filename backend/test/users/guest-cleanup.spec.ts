import { ConfigService } from '@nestjs/config';
import {
  GUEST_RETENTION_DAYS,
  guestRetentionCutoff,
  resolveGuestRetentionDays,
} from '../../src/users/guest-retention';
import { GuestCleanupService } from '../../src/users/guest-cleanup.service';
import { UsersService } from '../../src/users/users.service';

const configWith = (value: string | undefined) =>
  ({
    get: jest.fn((key: string) =>
      key === 'GUEST_RETENTION_DAYS' ? value : undefined,
    ),
  }) as unknown as ConfigService;

describe('guest retention', () => {
  it('defaults to 14 days, matching the closed-testing cycle', () => {
    expect(GUEST_RETENTION_DAYS).toBe(14);
    expect(resolveGuestRetentionDays(configWith(undefined))).toBe(14);
    expect(resolveGuestRetentionDays(configWith(''))).toBe(14);
  });

  it('accepts a numeric override', () => {
    expect(resolveGuestRetentionDays(configWith('30'))).toBe(30);
    expect(resolveGuestRetentionDays(configWith(' 7 '))).toBe(7);
  });

  it('ignores nonsense values instead of keeping guests forever', () => {
    expect(resolveGuestRetentionDays(configWith('abc'))).toBe(14);
    expect(resolveGuestRetentionDays(configWith('0'))).toBe(14);
    expect(resolveGuestRetentionDays(configWith('-5'))).toBe(14);
    expect(resolveGuestRetentionDays(configWith('5000'))).toBe(14);
  });

  it('moves the cutoff back by the retention window', () => {
    const now = new Date('2026-12-01T00:00:00.000Z');
    expect(guestRetentionCutoff(now, 14).toISOString()).toBe(
      '2026-11-17T00:00:00.000Z',
    );
  });
});

describe('GuestCleanupService.sweep', () => {
  it('deletes guests using the configured retention', async () => {
    const deleteExpiredGuests = jest.fn().mockResolvedValue(3);
    const service = new GuestCleanupService(
      { deleteExpiredGuests } as unknown as UsersService,
      configWith('14'),
    );
    const now = new Date('2026-12-01T00:00:00.000Z');

    await expect(service.sweep(now)).resolves.toBe(3);
    expect(deleteExpiredGuests).toHaveBeenCalledWith(14, now);
  });

  it('does not throw when the database is unavailable', async () => {
    const service = new GuestCleanupService(
      {
        deleteExpiredGuests: jest
          .fn()
          .mockRejectedValue(new Error('connection refused')),
      } as unknown as UsersService,
      configWith(undefined),
    );

    await expect(service.sweep()).resolves.toBe(0);
  });
});

describe('UsersService.deleteExpiredGuests', () => {
  it('scopes deletion to old guest emails', async () => {
    const deleteMany = jest.fn().mockResolvedValue({ count: 2 });
    const findMany = jest.fn().mockResolvedValue([{ id: 'g1' }, { id: 'g2' }]);
    const service = new UsersService(
      { user: { deleteMany, findMany } } as never,
      configWith(undefined),
    );
    const now = new Date('2026-12-01T00:00:00.000Z');

    await expect(service.deleteExpiredGuests(14, now)).resolves.toBe(2);
    expect(deleteMany).toHaveBeenCalledWith({
      where: {
        email: { endsWith: '@guest.monevo.app' },
        createdAt: { lt: new Date('2026-11-17T00:00:00.000Z') },
      },
    });
  });
});
