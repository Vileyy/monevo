import {
  buildReceiptUploadFile,
  isReceiptTooLarge,
  MAX_RECEIPT_BYTES,
  receiptImageSource,
} from '@/features/transactions/utils/receipt-image';

jest.mock('@/services/api/client', () => ({
  apiClient: { defaults: { baseURL: 'https://api.example.test' } },
}));

describe('receipt image helpers', () => {
  it('keeps the picker name and image MIME type when present', () => {
    expect(
      buildReceiptUploadFile({
        uri: 'file:///tmp/photo',
        fileName: 'hoa-don.jpg',
        mimeType: 'image/jpeg',
      }),
    ).toEqual({
      uri: 'file:///tmp/photo',
      name: 'hoa-don.jpg',
      type: 'image/jpeg',
    });
  });

  it('infers a safe name and type from the uri when the picker omits them', () => {
    expect(
      buildReceiptUploadFile({ uri: 'file:///cache/abc.png?x=1' }),
    ).toEqual({
      uri: 'file:///cache/abc.png?x=1',
      name: 'receipt.png',
      type: 'image/png',
    });
    expect(
      buildReceiptUploadFile({ uri: 'file:///cache/abc.heic', fileName: '  ' }),
    ).toEqual({
      uri: 'file:///cache/abc.heic',
      name: 'receipt.jpg',
      type: 'image/jpeg',
    });
  });

  it('flags files over the server limit but accepts files without a size', () => {
    expect(isReceiptTooLarge({ fileSize: MAX_RECEIPT_BYTES })).toBe(false);
    expect(isReceiptTooLarge({ fileSize: MAX_RECEIPT_BYTES + 1 })).toBe(true);
    expect(isReceiptTooLarge({ fileSize: undefined })).toBe(false);
  });

  it('builds an authenticated source and refuses to without a token', () => {
    expect(receiptImageSource('t1', null)).toBeNull();
    expect(receiptImageSource('t1', 'tok')).toEqual({
      uri: 'https://api.example.test/transactions/t1/receipt',
      headers: { Authorization: 'Bearer tok' },
    });
  });
});
