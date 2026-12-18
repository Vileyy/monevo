/* eslint-disable @typescript-eslint/unbound-method */
import { Test, TestingModule } from '@nestjs/testing';
import { StreamableFile } from '@nestjs/common';
import { Readable } from 'stream';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import { TransactionsController } from '../../src/transactions/transactions.controller';
import { TransactionsService } from '../../src/transactions/transactions.service';
import { QueryTransactionDto } from '../../src/transactions/dto/query-transaction.dto';
import { ExportTransactionsDto } from '../../src/transactions/dto/export-transactions.dto';
import type { Response } from 'express';

describe('TransactionsController', () => {
  let controller: TransactionsController;
  let service: TransactionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [
        {
          provide: TransactionsService,
          useValue: {
            create: jest.fn().mockResolvedValue({ id: 't1', amount: 100 }),
            findAll: jest.fn().mockResolvedValue([{ id: 't1', amount: 100 }]),
            getSummary: jest.fn().mockResolvedValue({
              totalIncome: 500,
              totalExpense: 200,
              count: 5,
            }),
            findOne: jest.fn().mockResolvedValue({ id: 't1', amount: 100 }),
            update: jest.fn().mockResolvedValue({ id: 't1', amount: 120 }),
            remove: jest.fn().mockResolvedValue({ id: 't1' }),
            attachReceipt: jest
              .fn()
              .mockResolvedValue({ id: 't1', hasReceipt: true }),
            getReceipt: jest.fn().mockResolvedValue({
              stream: Readable.from([Buffer.from('img')]),
              mime: 'image/jpeg',
            }),
            exportCsvStream: jest
              .fn()
              .mockReturnValue(Readable.from(['Date,Type\n'])),
          },
        },
      ],
    }).compile();

    controller = module.get<TransactionsController>(TransactionsController);
    service = module.get<TransactionsService>(TransactionsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call transactionsService.create', async () => {
      const dto = {
        amount: 100,
        type: 'INCOME',
        walletId: 'w1',
        categoryId: 'c1',
      };
      const result = await controller.create('u1', dto);
      expect(service.create).toHaveBeenCalledWith('u1', dto);
      expect(result).toEqual({ id: 't1', amount: 100 });
    });
  });

  describe('findAll', () => {
    it('should pass query filters to the service', async () => {
      const query: QueryTransactionDto = {
        type: 'EXPENSE',
        page: 2,
        limit: 10,
      };
      await controller.findAll('u1', query);
      expect(service.findAll).toHaveBeenCalledWith('u1', query);
    });
  });

  describe('getSummary', () => {
    it('should return aggregated totals for the given filters', async () => {
      const query: QueryTransactionDto = { type: 'EXPENSE' };
      const result = await controller.getSummary('u1', query);
      expect(service.getSummary).toHaveBeenCalledWith('u1', query);
      expect(result).toEqual({
        totalIncome: 500,
        totalExpense: 200,
        count: 5,
      });
    });
  });

  describe('exportCsv', () => {
    it('sets CSV headers and streams the service export', () => {
      const setHeader = jest.fn();
      const res = { setHeader } as unknown as Response;
      const query: ExportTransactionsDto = {
        type: 'EXPENSE',
        currency: 'USD',
      };

      const result = controller.exportCsv('u1', query, res);

      expect(service.exportCsvStream).toHaveBeenCalledWith('u1', query);
      expect(setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/csv; charset=utf-8',
      );
      expect(setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        expect.stringMatching(
          /^attachment; filename="transactions-\d{4}-\d{2}-\d{2}\.csv"$/,
        ),
      );
      expect(setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
      expect(result).toBeInstanceOf(StreamableFile);
    });
  });
});
