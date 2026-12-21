import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';
import { RECURRING_FREQUENCIES } from '../schedule';

export const MAX_RECURRING_INTERVAL = 365;
export const MAX_REMINDER_LEAD_DAYS = 30;

export class CreateRecurringRuleDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'walletId must be a valid UUID' })
  @IsNotEmpty({ message: 'walletId is required' })
  walletId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  @IsNotEmpty({ message: 'categoryId is required' })
  categoryId: string;

  @ApiProperty({ example: 'EXPENSE', enum: ['INCOME', 'EXPENSE'] })
  @IsString()
  @IsNotEmpty({ message: 'Type is required' })
  @IsIn(['INCOME', 'EXPENSE'], {
    message: 'Type must be either INCOME or EXPENSE',
  })
  type: string;

  @ApiProperty({ example: 5000000, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber()
  @Min(0.01, { message: 'Amount must be greater than 0' })
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  amount: number;

  @ApiPropertyOptional({ example: 'Monthly rent' })
  @IsString()
  @MaxLength(500)
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({
    example: 'MONTHLY',
    enum: RECURRING_FREQUENCIES,
    default: 'MONTHLY',
  })
  @IsString()
  @IsIn(RECURRING_FREQUENCIES, {
    message: `frequency must be one of ${RECURRING_FREQUENCIES.join(', ')}`,
  })
  @IsOptional()
  frequency?: string;

  @ApiPropertyOptional({ example: 1, minimum: 1, maximum: 365, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'interval must be at least 1' })
  @Max(MAX_RECURRING_INTERVAL, {
    message: `interval must be at most ${MAX_RECURRING_INTERVAL}`,
  })
  @IsOptional()
  interval?: number;

  @ApiProperty({ example: '2026-12-25' })
  @IsDateString({}, { message: 'Invalid startDate format' })
  @IsNotEmpty({ message: 'startDate is required' })
  startDate: string;

  @ApiPropertyOptional({
    example: '2026-12-25',
    description: 'Defaults to startDate; must not be before startDate.',
  })
  @IsDateString({}, { message: 'Invalid nextOccurrence format' })
  @IsOptional()
  nextOccurrence?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @ApiPropertyOptional({ example: 1, minimum: 0, maximum: 30, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(0, { message: 'reminderLeadDays cannot be negative' })
  @Max(MAX_REMINDER_LEAD_DAYS, {
    message: `reminderLeadDays must be at most ${MAX_REMINDER_LEAD_DAYS}`,
  })
  @IsOptional()
  reminderLeadDays?: number;
}
