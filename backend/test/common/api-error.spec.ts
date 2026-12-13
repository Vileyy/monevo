import { BadRequestException } from '@nestjs/common';
import {
  API_ERROR_CODES,
  apiErrorBody,
  badRequestWithCode,
  conflictWithCode,
  notFoundWithCode,
} from '../../src/common/api-error';
import {
  collectValidationMessages,
  validationExceptionFactory,
} from '../../src/common/validation';
import {
  MAX_MONEY_AMOUNT,
  MAX_MONEY_AMOUNT_MESSAGE,
} from '../../src/common/money';

describe('api error codes', () => {
  it('builds the { code, message } payload the app reads', () => {
    expect(apiErrorBody(API_ERROR_CODES.WALLET_NOT_FOUND, 'Wallet')).toEqual({
      code: 'WALLET_NOT_FOUND',
      message: 'Wallet',
    });
  });

  it('keeps the English message for logs and Swagger', () => {
    const response = badRequestWithCode(
      API_ERROR_CODES.INSUFFICIENT_BALANCE,
      'Insufficient wallet balance for this transaction',
    ).getResponse();

    expect(response).toEqual({
      code: 'INSUFFICIENT_BALANCE',
      message: 'Insufficient wallet balance for this transaction',
    });
  });

  it('wraps not-found and conflict exceptions the same way', () => {
    expect(
      notFoundWithCode(
        API_ERROR_CODES.REMINDER_NOT_FOUND,
        'Reminder not found',
      ).getResponse(),
    ).toMatchObject({ code: 'REMINDER_NOT_FOUND' });
    expect(
      conflictWithCode(
        API_ERROR_CODES.EMAIL_ALREADY_EXISTS,
        'Email exists',
      ).getResponse(),
    ).toMatchObject({ code: 'EMAIL_ALREADY_EXISTS' });
  });
});

describe('validationExceptionFactory', () => {
  it('tags the money ceiling with its own code', () => {
    const exception = validationExceptionFactory([
      {
        property: 'amount',
        constraints: { max: MAX_MONEY_AMOUNT_MESSAGE },
        children: [],
      },
    ]);

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.getResponse()).toEqual({
      code: API_ERROR_CODES.AMOUNT_TOO_LARGE,
      message: [MAX_MONEY_AMOUNT_MESSAGE],
    });
  });

  it('leaves every other validation error in the stock shape', () => {
    const exception = validationExceptionFactory([
      {
        property: 'amount',
        constraints: { isNumber: 'amount must be a number' },
        children: [],
      },
    ]);

    expect(exception.getResponse()).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: ['amount must be a number'],
    });
  });

  it('flattens nested validation errors', () => {
    expect(
      collectValidationMessages([
        {
          property: 'wallet',
          children: [
            {
              property: 'id',
              constraints: { isUuid: 'id must be a UUID' },
              children: [],
            },
          ],
        },
      ]),
    ).toEqual(['wallet.id: id must be a UUID']);
  });

  it('does not react to unrelated messages that merely mention amounts', () => {
    const exception = validationExceptionFactory([
      {
        property: 'amount',
        constraints: { min: 'Amount must be at least 1' },
        children: [],
      },
    ]);

    expect(exception.getResponse()).not.toMatchObject({
      code: API_ERROR_CODES.AMOUNT_TOO_LARGE,
    });
    expect(MAX_MONEY_AMOUNT).toBeGreaterThan(0);
  });
});
