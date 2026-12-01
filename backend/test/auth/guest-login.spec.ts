/* eslint-disable @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access */
import { Test, TestingModule } from '@nestjs/testing';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { NotFoundException } from '@nestjs/common';
import { AuthService } from '../../src/auth/auth.service';
import { UsersService } from '../../src/users/users.service';
import { PrismaService } from '../../src/prisma/prisma.service';

const guestRecord = {
  id: 'guest-1',
  email: 'guest-abc@guest.monevo.app',
  name: 'Guest',
  password: null,
};

describe('AuthService.guestLogin', () => {
  let service: AuthService;
  let createGuest: jest.Mock;

  async function build(guestEnabled: string | undefined) {
    createGuest = jest.fn().mockResolvedValue(guestRecord);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: { createGuest } },
        {
          provide: JwtService,
          useValue: { signAsync: jest.fn().mockResolvedValue('guest_token') },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) =>
              key === 'GUEST_ACCESS_ENABLED' ? guestEnabled : undefined,
            ),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  }

  it('returns a token and marks the session as guest', async () => {
    await build(undefined);

    await expect(service.guestLogin()).resolves.toEqual({
      user: {
        id: 'guest-1',
        email: 'guest-abc@guest.monevo.app',
        name: 'Guest',
        isGuest: true,
      },
      accessToken: 'guest_token',
    });
    expect(createGuest).toHaveBeenCalledTimes(1);
  });

  it('refuses to mint sessions when guest access is disabled', async () => {
    await build('false');

    await expect(service.guestLogin()).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(createGuest).not.toHaveBeenCalled();
  });
});

describe('UsersService.createGuest', () => {
  it('creates an isolated user with a starter wallet and categories', async () => {
    const create = jest.fn().mockResolvedValue(guestRecord);
    const service = new UsersService(
      { user: { create } } as unknown as PrismaService,
      { get: jest.fn() } as unknown as ConfigService,
    );

    const result = await service.createGuest();

    expect(result).toEqual({
      id: guestRecord.id,
      email: guestRecord.email,
      name: guestRecord.name,
    });
    const data = create.mock.calls[0][0].data;
    expect(data.email).toMatch(/^guest-[0-9a-f-]{36}@guest\.monevo\.app$/);
    expect(data.name).toBe('Guest');
    expect(data.wallets.create).toEqual([
      { name: 'Cash', type: 'CASH', balance: '0.00' },
    ]);
    expect(data.categories.create.length).toBeGreaterThan(0);
  });
});
