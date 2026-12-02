import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';

export class UpdateWalletDto {
  @ApiPropertyOptional({ example: 'Cash' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Balance cannot be negative' })
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  balance?: number;

  @ApiPropertyOptional({
    example: 'CASH',
    enum: ['CASH', 'BANK', 'CREDIT_CARD'],
  })
  @IsString()
  @IsOptional()
  type?: string;
}
