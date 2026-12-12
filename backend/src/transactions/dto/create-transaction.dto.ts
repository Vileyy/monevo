import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT_MESSAGE } from '../../common/money';

export class CreateTransactionDto {
  @ApiProperty({ example: 90000000, minimum: 0.01 })
  @IsNumber()
  @Min(0.01, { message: 'Amount must be greater than 0' })
  @Max(MAX_MONEY_AMOUNT, { message: MAX_MONEY_AMOUNT_MESSAGE })
  amount: number;

  @ApiProperty({ example: 'INCOME', enum: ['INCOME', 'EXPENSE'] })
  @IsString()
  @IsNotEmpty({ message: 'Transaction type is required' })
  @IsIn(['INCOME', 'EXPENSE'], {
    message: 'Type must be either INCOME or EXPENSE',
  })
  type: string;

  @ApiPropertyOptional({ example: 'August salary' })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({ example: '2026-08-15T00:00:00.000Z' })
  @IsDateString({}, { message: 'Invalid date format' })
  @IsOptional()
  date?: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'walletId must be a valid UUID' })
  @IsNotEmpty({ message: 'walletId is required' })
  walletId: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('4', { message: 'categoryId must be a valid UUID' })
  @IsNotEmpty({ message: 'categoryId is required' })
  categoryId: string;

  @ApiPropertyOptional({
    description:
      'Client-generated idempotency key used by offline-queued rows, so a retried replay never duplicates a transaction.',
    example: '8d0a3f04-1f7c-4b43-9d7b-offline00001',
  })
  @IsString()
  @IsOptional()
  clientId?: string;

  @ApiPropertyOptional({
    description:
      'Bank statement imports only: the wallet balance already reflects the imported rows, so do not reject them for a negative balance.',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  skipBalanceCheck?: boolean;
}
