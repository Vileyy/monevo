import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';

export class CreateWalletDto {
  @ApiProperty({ example: 'Cash' })
  @IsString()
  @IsNotEmpty({ message: 'Wallet name is required' })
  name: string;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsNumber()
  @IsOptional()
  @Min(0, { message: 'Initial balance cannot be negative' })
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  balance?: number;

  @ApiProperty({ example: 'CASH', enum: ['CASH', 'BANK', 'CREDIT_CARD'] })
  @IsString()
  @IsNotEmpty({ message: 'Wallet type is required' })
  type: string;
}
