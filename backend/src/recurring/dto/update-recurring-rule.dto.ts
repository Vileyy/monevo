import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';
import {
  MAX_RECURRING_INTERVAL,
  MAX_REMINDER_LEAD_DAYS,
} from './create-recurring-rule.dto';
import { RECURRING_FREQUENCIES } from '../schedule';

export class UpdateRecurringRuleDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID('4', { message: 'walletId must be a valid UUID' })
  @IsOptional()
  walletId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'EXPENSE', enum: ['INCOME', 'EXPENSE'] })
  @IsString()
  @IsIn(['INCOME', 'EXPENSE'], {
    message: 'Type must be either INCOME or EXPENSE',
  })
  @IsOptional()
  type?: string;

  @ApiPropertyOptional({ example: 5000000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01, { message: 'Amount must be greater than 0' })
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  @IsOptional()
  amount?: number;

  @ApiPropertyOptional({ example: 'Monthly rent' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({ enum: RECURRING_FREQUENCIES })
  @IsString()
  @IsIn(RECURRING_FREQUENCIES, {
    message: `frequency must be one of ${RECURRING_FREQUENCIES.join(', ')}`,
  })
  @IsOptional()
  frequency?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1, maximum: 365 })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'interval must be at least 1' })
  @Max(MAX_RECURRING_INTERVAL, {
    message: `interval must be at most ${MAX_RECURRING_INTERVAL}`,
  })
  @IsOptional()
  interval?: number;

  @ApiPropertyOptional({ example: '2026-12-25' })
  @IsDateString({}, { message: 'Invalid startDate format' })
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-12-25' })
  @IsDateString({}, { message: 'Invalid nextOccurrence format' })
  @IsOptional()
  nextOccurrence?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ minimum: 0, maximum: 30 })
  @Type(() => Number)
  @IsInt()
  @Min(0, { message: 'reminderLeadDays cannot be negative' })
  @Max(MAX_REMINDER_LEAD_DAYS, {
    message: `reminderLeadDays must be at most ${MAX_REMINDER_LEAD_DAYS}`,
  })
  @IsOptional()
  reminderLeadDays?: number;
}
