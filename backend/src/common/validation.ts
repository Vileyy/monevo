import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { API_ERROR_CODES } from './api-error';
import { MAX_MONEY_AMOUNT_MESSAGE } from './money';

/** Flattens class-validator output into the `string[]` the app already reads. */
export function collectValidationMessages(
  errors: ValidationError[],
  parent = '',
): string[] {
  return errors.flatMap((error) => {
    const path = parent ? `${parent}.${error.property}` : error.property;
    const own = error.constraints
      ? Object.values(error.constraints).map((message) =>
          parent ? `${path}: ${message}` : message,
        )
      : [];
    return [...own, ...collectValidationMessages(error.children ?? [], path)];
  });
}

/**
 * DTO validation errors are English by default. When the failed rule is the
 * money ceiling we know exactly which message the app should show, so attach a
 * code; everything else keeps the stock Nest shape.
 */
export function validationExceptionFactory(
  errors: ValidationError[],
): BadRequestException {
  const messages = collectValidationMessages(errors);

  if (messages.some((message) => message === MAX_MONEY_AMOUNT_MESSAGE)) {
    return new BadRequestException({
      code: API_ERROR_CODES.AMOUNT_TOO_LARGE,
      message: messages,
    });
  }

  return new BadRequestException(messages);
}
