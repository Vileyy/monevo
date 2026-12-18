import { randomUUID } from 'node:crypto';
import { createReadStream, type ReadStream } from 'node:fs';
import { access, mkdir, rm, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export interface ReceiptImageType {
  ext: 'jpg' | 'png' | 'webp';
  mime: 'image/jpeg' | 'image/png' | 'image/webp';
}

const RECEIPT_TYPES: ReceiptImageType[] = [
  { ext: 'jpg', mime: 'image/jpeg' },
  { ext: 'png', mime: 'image/png' },
  { ext: 'webp', mime: 'image/webp' },
];

const KEY_PATTERN = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

/** Root directory holding receipt images; overridden in Docker via RECEIPTS_DIR. */
export function receiptsRoot(): string {
  return resolve(
    process.env.RECEIPTS_DIR?.trim() || join(process.cwd(), 'data', 'receipts'),
  );
}

/**
 * Trusts the file bytes, not the client's Content-Type header: only JPEG, PNG
 * and WebP signatures are accepted, so renamed scripts or HTML never land on
 * disk. Returns null for anything else.
 */
export function detectReceiptImage(buffer: Buffer): ReceiptImageType | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return RECEIPT_TYPES[0];
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return RECEIPT_TYPES[1];
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return RECEIPT_TYPES[2];
  }
  return null;
}

export function isValidReceiptKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

export function receiptMimeType(key: string): string {
  if (key.endsWith('.png')) return 'image/png';
  if (key.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function receiptPath(key: string): string {
  if (!isValidReceiptKey(key)) {
    throw new Error('Invalid receipt key');
  }
  const root = receiptsRoot();
  const target = resolve(root, key);
  // Defense in depth: a valid key never escapes the receipt root.
  if (!target.startsWith(`${root}/`)) {
    throw new Error('Invalid receipt key');
  }
  return target;
}

export async function saveReceiptImage(
  userId: string,
  buffer: Buffer,
  type: ReceiptImageType,
): Promise<string> {
  const key = `${userId}/${randomUUID()}.${type.ext}`;
  const target = receiptPath(key);
  await mkdir(join(receiptsRoot(), userId), { recursive: true, mode: 0o700 });
  await writeFile(target, buffer, { mode: 0o600 });
  return key;
}

export async function openReceiptImage(key: string): Promise<ReadStream> {
  const path = receiptPath(key);
  await access(path);
  return createReadStream(path);
}

/** Best-effort delete: a missing file is already the desired state. */
export async function removeReceiptImage(key: string): Promise<void> {
  try {
    await unlink(receiptPath(key));
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException)?.code !== 'ENOENT') {
      throw error;
    }
  }
}

/** Removes every receipt owned by a user, e.g. after account deletion. */
export async function removeUserReceipts(userId: string): Promise<void> {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return;
  await rm(join(receiptsRoot(), userId), { recursive: true, force: true });
}
