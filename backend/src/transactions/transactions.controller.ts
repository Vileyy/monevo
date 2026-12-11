import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionDto } from './dto/query-transaction.dto';
import { ExportTransactionsDto } from './dto/export-transactions.dto';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('transactions')
@ApiBearerAuth()
@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  create(
    @GetUser('id') userId: string,
    @Body() createDto: CreateTransactionDto,
  ) {
    return this.transactionsService.create(userId, createDto);
  }

  @Get()
  findAll(
    @GetUser('id') userId: string,
    @Query() queryDto: QueryTransactionDto,
  ) {
    return this.transactionsService.findAll(userId, queryDto);
  }

  @Get('summary')
  getSummary(
    @GetUser('id') userId: string,
    @Query() queryDto: QueryTransactionDto,
  ) {
    return this.transactionsService.getSummary(userId, queryDto);
  }

  @Get('export')
  @ApiOperation({
    summary: "Stream the current user's transactions as a CSV file",
  })
  exportCsv(
    @GetUser('id') userId: string,
    @Query() queryDto: ExportTransactionsDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const fileName = `transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Cache-Control', 'no-store');

    return new StreamableFile(
      this.transactionsService.exportCsvStream(userId, queryDto),
      { type: 'text/csv; charset=utf-8' },
    );
  }

  @Get(':id')
  findOne(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.transactionsService.findOne(userId, id);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() updateDto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(userId, id, updateDto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.transactionsService.remove(userId, id);
  }
}
