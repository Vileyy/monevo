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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { TransactionsService } from './transactions.service';
import type { ReceiptUpload } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionDto } from './dto/query-transaction.dto';
import { ExportTransactionsDto } from './dto/export-transactions.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { MAX_RECEIPT_BYTES } from './receipt-storage';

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

  @Post(':id/receipt')
  @ApiOperation({
    summary: 'Attach or replace the receipt photo of a transaction',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_RECEIPT_BYTES, files: 1 },
    }),
  )
  attachReceipt(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @UploadedFile() file?: ReceiptUpload,
  ) {
    return this.transactionsService.attachReceipt(userId, id, file);
  }

  @Get(':id/receipt')
  @ApiOperation({ summary: 'Stream the receipt photo of a transaction' })
  async getReceipt(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { stream, mime } = await this.transactionsService.getReceipt(
      userId,
      id,
    );
    res.setHeader('Content-Type', mime);
    // Receipts are private: never cache on shared proxies.
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', 'inline');
    return new StreamableFile(stream, { type: mime });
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
