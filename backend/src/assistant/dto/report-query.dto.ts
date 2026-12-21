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
  Min,
} from 'class-validator';
import { DISPLAY_CURRENCIES } from '../../common/money';

export class ReportQueryDto {
  @ApiPropertyOptional({
    example: '2026-12',
    description:
      'Month to report on in YYYY-MM; defaults to the current UTC month.',
  })
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'month must use the YYYY-MM format',
  })
  @IsOptional()
  month?: string;

  @ApiPropertyOptional({
    example: 'VND',
    description: 'Currency used to format the answer text.',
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
      'Units of `currency` per 1 VND for the answer text. Ignored for VND; defaults to 1.',
  })
  @Type(() => Number)
  @IsNumber({}, { message: 'rate must be a number' })
  @Min(0.0000001)
  @Max(1000000)
  @IsOptional()
  rate?: number;
}
