import { apiClient } from '@/services/api/client';

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export interface PickedReceipt {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
}

export interface ReceiptUploadFile {
  uri: string;
  name: string;
  type: string;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

export function isReceiptTooLarge(asset: Pick<PickedReceipt, 'fileSize'>) {
  return (
    typeof asset.fileSize === 'number' && asset.fileSize > MAX_RECEIPT_BYTES
  );
}

/**
 * The server checks the bytes itself; this only gives the multipart part a
 * truthful filename and MIME type so the request is well-formed.
 */
export function buildReceiptUploadFile(
  asset: Pick<PickedReceipt, 'uri' | 'fileName' | 'mimeType'>,
): ReceiptUploadFile {
  const extension = asset.uri.split('?')[0].split('.').pop()?.toLowerCase();
  const fallbackName = `receipt.${extension && MIME_BY_EXTENSION[extension] ? extension : 'jpg'}`;
  const name = asset.fileName?.trim() || fallbackName;
  const type = asset.mimeType?.startsWith('image/')
    ? asset.mimeType
    : (MIME_BY_EXTENSION[extension ?? ''] ?? 'image/jpeg');
  return { uri: asset.uri, name, type };
}

/** Authenticated image source: receipts are never exposed on a public URL. */
export function receiptImageSource(
  transactionId: string,
  token: string | null,
) {
  if (!token) return null;
  return {
    uri: `${apiClient.defaults.baseURL}/transactions/${transactionId}/receipt`,
    headers: { Authorization: `Bearer ${token}` },
  };
}
