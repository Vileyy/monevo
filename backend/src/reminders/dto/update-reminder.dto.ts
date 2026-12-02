import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';

export class UpdateReminderDto {
  @ApiPropertyOptional({ example: 'Prescription Medicine' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ example: 400000 })
  @IsNumber()
  @IsPositive()
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  @IsOptional()
  @Type(() => Number)
  amount?: number;

  @ApiPropertyOptional({ example: 15, minimum: 1, maximum: 31 })
  @IsInt()
  @Min(1)
  @Max(31)
  @IsOptional()
  @Type(() => Number)
  dueDate?: number;

  @ApiPropertyOptional({ example: 'MONTHLY' })
  @IsString()
  @IsOptional()
  frequency?: string;

  @ApiPropertyOptional({ example: 'MEDICINE' })
  @IsString()
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsUUID('4')
  @IsOptional()
  walletId?: string;
}
