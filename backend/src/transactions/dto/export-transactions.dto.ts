import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { DISPLAY_CURRENCIES } from '../../common/money';
import { QueryTransactionDto } from './query-transaction.dto';

/**
 * Same filters as the transaction list plus the currency the CSV should show.
 * Amounts are stored in VND, so a non-VND export also needs the display rate.
 */
export class ExportTransactionsDto extends QueryTransactionDto {
  @ApiPropertyOptional({
    example: 'VND',
    description: 'Currency label written into every CSV row.',
    default: 'VND',
  })
  @IsString()
  @Length(3, 3, { message: 'currency must be a 3-letter code' })
  @IsIn(DISPLAY_CURRENCIES, {
    message: 'currency must be a supported currency code',
  })
  @IsOptional()
  currency?: string;

  @ApiPropertyOptional({
    example: 0.0000391,
    description:
      'Units of `currency` per 1 VND. Ignored for VND; defaults to 1 (raw VND amounts).',
  })
  @Type(() => Number)
  @IsNumber({}, { message: 'rate must be a number' })
  @Min(0.0000001)
  @Max(1000000)
  @IsOptional()
  rate?: number;

  @ApiPropertyOptional({
    example: 'Asia/Ho_Chi_Minh',
    description:
      "IANA time zone used for the Date column so it matches the app's calendar day.",
  })
  @IsString()
  @MaxLength(64)
  @Matches(/^[A-Za-z0-9_+\-/]+$/, { message: 'timeZone is malformed' })
  @IsOptional()
  timeZone?: string;
}
