/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  existsSync,
  readdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ConfigService } from '@nestjs/config';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { TransactionsService } from '../../src/transactions/transactions.service';
import { PrismaService } from '../../src/prisma/prisma.service';
import {
  detectReceiptImage,
  isValidReceiptKey,
  MAX_RECEIPT_BYTES,
  openReceiptImage,
  receiptsRoot,
  removeReceiptImage,
  removeUserReceipts,
  saveReceiptImage,
} from '../../src/transactions/receipt-storage';
import { UsersService } from '../../src/users/users.service';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBP'),
]);

const USER_ID = '11111111-1111-4111-8111-111111111111';
const TX_ID = '22222222-2222-4222-8222-222222222222';

describe('receipt storage', () => {
  let root: string;
  const previousDir = process.env.RECEIPTS_DIR;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'monevo-receipts-'));
    process.env.RECEIPTS_DIR = root;
  });

  afterEach(() => {
    if (previousDir === undefined) delete process.env.RECEIPTS_DIR;
    else process.env.RECEIPTS_DIR = previousDir;
    rmSync(root, { recursive: true, force: true });
  });

  it('detects only JPEG, PNG and WebP signatures', () => {
    expect(detectReceiptImage(JPEG)).toEqual({
      ext: 'jpg',
      mime: 'image/jpeg',
    });
    expect(detectReceiptImage(PNG)).toEqual({
      ext: 'png',
      mime: 'image/png',
    });
    expect(detectReceiptImage(WEBP)).toEqual({
      ext: 'webp',
      mime: 'image/webp',
    });
    expect(
      detectReceiptImage(Buffer.from('<html>not an image</html>')),
    ).toBeNull();
    expect(detectReceiptImage(Buffer.from('GIF89a000000'))).toBeNull();
    expect(detectReceiptImage(Buffer.alloc(0))).toBeNull();
  });

  it('stores files under the configured root with an unguessable key', async () => {
    const key = await saveReceiptImage(USER_ID, JPEG, {
      ext: 'jpg',
      mime: 'image/jpeg',
    });

    expect(key).toMatch(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.jpg$/);
    expect(isValidReceiptKey(key)).toBe(true);
    expect(receiptsRoot()).toBe(root);
    expect(readFileSync(join(root, key))).toEqual(JPEG);
  });

  it('reads back a stored image and treats a missing delete as success', async () => {
    const key = await saveReceiptImage(USER_ID, PNG, {
      ext: 'png',
      mime: 'image/png',
    });
    const stream = await openReceiptImage(key);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    expect(Buffer.concat(chunks)).toEqual(PNG);

    await removeReceiptImage(key);
    await expect(removeReceiptImage(key)).resolves.toBeUndefined();
    expect(existsSync(join(root, key))).toBe(false);
  });

  it('rejects keys that could escape the storage root', () => {
    expect(isValidReceiptKey('../etc/passwd')).toBe(false);
    expect(isValidReceiptKey(`${USER_ID}/../x.jpg`)).toBe(false);
    expect(isValidReceiptKey(`${USER_ID}/key.txt`)).toBe(false);
  });

  it('removes only the target user directory', async () => {
    const otherUser = '33333333-3333-4333-8333-333333333333';
    await saveReceiptImage(USER_ID, JPEG, { ext: 'jpg', mime: 'image/jpeg' });
    await saveReceiptImage(otherUser, JPEG, { ext: 'jpg', mime: 'image/jpeg' });

    await removeUserReceipts(USER_ID);

    expect(existsSync(join(root, USER_ID))).toBe(false);
    expect(readdirSync(root)).toEqual([otherUser]);
  });
});

describe('TransactionsService receipts', () => {
  let service: TransactionsService;
  let prismaService: PrismaService;
  let root: string;
  const previousDir = process.env.RECEIPTS_DIR;

  beforeEach(async () => {
    root = mkdtempSync(join(tmpdir(), 'monevo-receipts-'));
    process.env.RECEIPTS_DIR = root;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: PrismaService,
          useValue: {
            transaction: {
              create: jest.fn(),
              findMany: jest.fn(),
              findUnique: jest.fn(),
              update: jest.fn(),
              delete: jest.fn(),
              count: jest.fn(),
              aggregate: jest.fn(),
            },
            wallet: { findUnique: jest.fn(), update: jest.fn() },
            category: { findUnique: jest.fn() },
            $transaction: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    if (previousDir === undefined) delete process.env.RECEIPTS_DIR;
    else process.env.RECEIPTS_DIR = previousDir;
    rmSync(root, { recursive: true, force: true });
  });

  it('rejects a missing, oversized or non-image upload', async () => {
    await expect(service.attachReceipt(USER_ID, TX_ID)).rejects.toMatchObject({
      response: { code: 'RECEIPT_INVALID' },
    });
    await expect(
      service.attachReceipt(USER_ID, TX_ID, {
        buffer: Buffer.from('plain text'),
        size: 10,
      }),
    ).rejects.toMatchObject({ response: { code: 'RECEIPT_INVALID' } });

    const big = Buffer.concat([JPEG, Buffer.alloc(MAX_RECEIPT_BYTES)]);
    await expect(
      service.attachReceipt(USER_ID, TX_ID, {
        buffer: big,
        size: big.length,
      }),
    ).rejects.toMatchObject({ response: { code: 'RECEIPT_INVALID' } });

    expect(prismaService.transaction.findUnique).not.toHaveBeenCalled();
  });

  it('refuses to attach a receipt to another user transaction', async () => {
    (
      prismaService.transaction.findUnique as unknown as jest.Mock
    ).mockResolvedValue({
      id: TX_ID,
      userId: 'someone-else',
      receiptKey: null,
    });

    await expect(
      service.attachReceipt(USER_ID, TX_ID, {
        buffer: JPEG,
        size: JPEG.length,
      }),
    ).rejects.toMatchObject({
      response: { code: 'TRANSACTION_NOT_FOUND' },
    });
    expect(
      prismaService.transaction.update as unknown as jest.Mock,
    ).not.toHaveBeenCalled();
  });

  it('stores the image, saves the key and hides it from responses', async () => {
    (
      prismaService.transaction.findUnique as unknown as jest.Mock
    ).mockResolvedValue({ id: TX_ID, userId: USER_ID, receiptKey: null });
    const update = prismaService.transaction.update as unknown as jest.Mock;
    update.mockImplementation(({ data }: { data: { receiptKey: string } }) =>
      Promise.resolve({ id: TX_ID, userId: USER_ID, ...data }),
    );

    const result = await service.attachReceipt(USER_ID, TX_ID, {
      buffer: JPEG,
      size: JPEG.length,
    });

    expect(result).toMatchObject({ id: TX_ID, hasReceipt: true });
    expect(result).not.toHaveProperty('receiptKey');
    const savedKey = (
      update.mock.calls[0] as [{ data: { receiptKey: string } }]
    )[0].data.receiptKey;
    expect(existsSync(join(root, savedKey))).toBe(true);
  });

  it('replacing a receipt deletes the previous file', async () => {
    const oldKey = await saveReceiptImage(USER_ID, PNG, {
      ext: 'png',
      mime: 'image/png',
    });
    (
      prismaService.transaction.findUnique as unknown as jest.Mock
    ).mockResolvedValue({ id: TX_ID, userId: USER_ID, receiptKey: oldKey });
    const update = prismaService.transaction.update as unknown as jest.Mock;
    update.mockResolvedValue({
      id: TX_ID,
      userId: USER_ID,
      receiptKey: 'placeholder',
    });

    await service.attachReceipt(USER_ID, TX_ID, {
      buffer: JPEG,
      size: JPEG.length,
    });

    expect(existsSync(join(root, oldKey))).toBe(false);
  });

  it('removes the new file when the database update fails', async () => {
    (
      prismaService.transaction.findUnique as unknown as jest.Mock
    ).mockResolvedValue({ id: TX_ID, userId: USER_ID, receiptKey: null });
    const update = prismaService.transaction.update as unknown as jest.Mock;
    update.mockRejectedValue(new Error('db down'));

    await expect(
      service.attachReceipt(USER_ID, TX_ID, {
        buffer: JPEG,
        size: JPEG.length,
      }),
    ).rejects.toThrow('db down');

    expect(readdirSync(join(root, USER_ID))).toEqual([]);
  });

  it('serves a receipt only to its owner and maps missing files to 404', async () => {
    await expect(service.getReceipt(USER_ID, TX_ID)).rejects.toMatchObject({
      response: { code: 'TRANSACTION_NOT_FOUND' },
    });

    const findUnique = prismaService.transaction
      .findUnique as unknown as jest.Mock;
    findUnique.mockResolvedValue({ userId: USER_ID, receiptKey: null });
    await expect(service.getReceipt(USER_ID, TX_ID)).rejects.toMatchObject({
      response: { code: 'RECEIPT_NOT_FOUND' },
    });

    const key = await saveReceiptImage(USER_ID, WEBP, {
      ext: 'webp',
      mime: 'image/webp',
    });
    findUnique.mockResolvedValue({ userId: USER_ID, receiptKey: key });
    const { stream, mime } = await service.getReceipt(USER_ID, TX_ID);
    expect(mime).toBe('image/webp');
    stream.destroy();

    findUnique.mockResolvedValue({
      userId: USER_ID,
      receiptKey: `${USER_ID}/00000000-0000-4000-8000-000000000000.jpg`,
    });
    await expect(service.getReceipt(USER_ID, TX_ID)).rejects.toMatchObject({
      response: { code: 'RECEIPT_NOT_FOUND' },
    });
  });

  it('returns hasReceipt without receiptKey in findOne', async () => {
    (
      prismaService.transaction.findUnique as unknown as jest.Mock
    ).mockResolvedValue({
      id: TX_ID,
      userId: USER_ID,
      receiptKey: `${USER_ID}/00000000-0000-4000-8000-000000000000.jpg`,
    });

    const result = await service.findOne(USER_ID, TX_ID);
    expect(result).toMatchObject({ id: TX_ID, hasReceipt: true });
    expect(result).not.toHaveProperty('receiptKey');
  });

  it('deletes the receipt file when the transaction is removed', async () => {
    const key = await saveReceiptImage(USER_ID, JPEG, {
      ext: 'jpg',
      mime: 'image/jpeg',
    });
    const tx = {
      transaction: {
        findUnique: jest.fn().mockResolvedValue({
          id: TX_ID,
          userId: USER_ID,
          type: 'EXPENSE',
          amount: '100',
          walletId: 'w1',
          receiptKey: key,
        }),
        delete: jest.fn().mockResolvedValue({
          id: TX_ID,
          userId: USER_ID,
          receiptKey: key,
        }),
      },
      wallet: { update: jest.fn() },
    };
    (prismaService.$transaction as unknown as jest.Mock).mockImplementation(
      (cb: (client: typeof tx) => unknown) => cb(tx),
    );

    const result = await service.remove(USER_ID, TX_ID);

    expect(result).toMatchObject({ id: TX_ID, hasReceipt: true });
    expect(existsSync(join(root, key))).toBe(false);
  });
});

describe('UsersService receipt cleanup', () => {
  let root: string;
  const previousDir = process.env.RECEIPTS_DIR;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'monevo-receipts-'));
    process.env.RECEIPTS_DIR = root;
  });

  afterEach(() => {
    if (previousDir === undefined) delete process.env.RECEIPTS_DIR;
    else process.env.RECEIPTS_DIR = previousDir;
    rmSync(root, { recursive: true, force: true });
  });

  it('removes the user receipt directory on account deletion', async () => {
    const key = await saveReceiptImage(USER_ID, JPEG, {
      ext: 'jpg',
      mime: 'image/jpeg',
    });
    const config = {
      get: jest.fn().mockReturnValue(undefined),
    } as unknown as ConfigService;
    const service = new UsersService(
      {
        user: {
          findUnique: jest.fn().mockResolvedValue({
            id: USER_ID,
            email: 'user@example.com',
          }),
          delete: jest.fn().mockResolvedValue({ id: USER_ID }),
        },
      } as never,
      config,
    );

    await expect(service.deleteAccount(USER_ID)).resolves.toEqual({
      deleted: true,
    });
    expect(existsSync(join(root, key))).toBe(false);
  });
});
