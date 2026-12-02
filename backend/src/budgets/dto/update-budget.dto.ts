import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsPositive, Max } from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';

export class UpdateBudgetDto {
  @ApiPropertyOptional({ example: 2500000, description: 'Budget limit amount' })
  @IsNumber()
  @IsPositive({ message: 'Budget amount must be greater than 0' })
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  @IsOptional()
  @Type(() => Number)
  amount?: number;
}
