import { apiErrorCodeMessage, apiErrorMessage } from '../../src/lib/api-error';
import { setI18nLanguage } from '../../src/i18n/core';

function axiosError(data: Record<string, unknown>) {
  return { response: { status: 400, data } };
}

describe('apiErrorMessage', () => {
  afterEach(() => {
    setI18nLanguage('en');
  });

  it('translates a known code instead of echoing the English message', () => {
    setI18nLanguage('vi');

    expect(
      apiErrorMessage(
        axiosError({
          code: 'INSUFFICIENT_BALANCE',
          message: 'Insufficient wallet balance for this transaction',
        }),
        'fallback',
      ),
    ).toBe('Ví này không đủ tiền cho giao dịch này.');
  });

  it('matches the tester screenshot case: the bill reminder dialog', () => {
    setI18nLanguage('vi');
    const error = axiosError({
      statusCode: 400,
      code: 'INSUFFICIENT_BALANCE',
      message: 'Insufficient wallet balance for this transaction',
    });

    const text = apiErrorMessage(error, 'Không ghi nhận được thanh toán');

    expect(text).not.toContain('Insufficient');
    expect(text).not.toMatch(/[a-z]{4,}\s+[a-z]{4,}/);
  });

  it('keeps English when the app language is English', () => {
    setI18nLanguage('en');

    expect(
      apiErrorMessage(
        axiosError({ code: 'INSUFFICIENT_BALANCE', message: 'raw' }),
        'fallback',
      ),
    ).toBe('This wallet does not have enough money for this transaction.');
  });

  it('falls back to the server message for an unknown code', () => {
    setI18nLanguage('vi');

    expect(
      apiErrorMessage(
        axiosError({ code: 'SOMETHING_NEW', message: 'Server said no' }),
        'fallback',
      ),
    ).toBe('Server said no');
  });

  it('colors the amount ceiling error', () => {
    setI18nLanguage('vi');

    expect(
      apiErrorMessage(
        axiosError({
          code: 'AMOUNT_TOO_LARGE',
          message: ['Amount is too large. The maximum is 10,000,000,000,000.'],
        }),
        'fallback',
      ),
    ).toBe('Số tiền quá lớn. Vui lòng nhập số nhỏ hơn.');
  });

  it('still joins plain validation message arrays', () => {
    setI18nLanguage('vi');

    expect(
      apiErrorMessage(axiosError({ message: ['a bad', 'b bad'] }), 'fallback'),
    ).toBe('a bad, b bad');
  });

  it('uses the caller fallback when nothing usable is present', () => {
    expect(apiErrorMessage(new Error('boom'), 'fallback')).toBe('fallback');
    expect(apiErrorMessage(undefined, 'fallback')).toBe('fallback');
  });

  it('ignores codes it has no translation for', () => {
    expect(apiErrorCodeMessage('NOPE')).toBeNull();
    expect(apiErrorCodeMessage(42)).toBeNull();
    expect(apiErrorCodeMessage(undefined)).toBeNull();
  });
});
