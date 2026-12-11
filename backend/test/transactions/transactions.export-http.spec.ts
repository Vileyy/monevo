/* eslint-disable @typescript-eslint/unbound-method */
import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { Server } from 'http';
import { Readable } from 'stream';
jest.mock(
  '../../generated/prisma/client',
  () => ({
    PrismaClient: class {},
  }),
  { virtual: true },
);
import request from 'supertest';
import { TransactionsController } from '../../src/transactions/transactions.controller';
import { TransactionsService } from '../../src/transactions/transactions.service';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { DecimalSerializerInterceptor } from '../../src/common/interceptors/decimal-serializer.interceptor';

describe('GET /transactions/export (HTTP)', () => {
  let app: INestApplication;
  let service: TransactionsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [TransactionsController],
      providers: [
        {
          provide: TransactionsService,
          useValue: {
            exportCsvStream: jest.fn().mockImplementation(
              () =>
                new Readable({
                  read() {
                    this.push(
                      '\uFEFFDate,Type,Amount,Currency,Wallet,Category,Note\n',
                    );
                    this.push('2026-12-01,EXPENSE,45000.00,VND,Cash,Food,\n');
                    this.push(null);
                  },
                }),
            ),
            findOne: jest.fn(),
          },
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: {
          switchToHttp: () => {
            getRequest: () => { user?: { id: string } };
          };
        }) => {
          context.switchToHttp().getRequest().user = { id: 'u1' };
          return true;
        },
      })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    // Mirrors main.ts; it must not turn the stream into a JSON body.
    app.useGlobalInterceptors(new DecimalSerializerInterceptor());
    await app.init();

    service = module.get<TransactionsService>(TransactionsService);
  });

  afterEach(async () => {
    await app.close();
  });

  it('streams the CSV with download headers instead of the :id route', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/transactions/export')
      .query({ startDate: '2026-12-01T00:00:00.000Z', currency: 'USD' })
      .expect(200);

    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.headers['content-disposition']).toMatch(
      /^attachment; filename="transactions-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    expect(response.text).toContain(
      '2026-12-01,EXPENSE,45000.00,VND,Cash,Food,',
    );
    expect(service.exportCsvStream).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        startDate: '2026-12-01T00:00:00.000Z',
        currency: 'USD',
      }),
    );
    expect(service.findOne).not.toHaveBeenCalled();
  });

  it('accepts every currency the app can display', async () => {
    for (const currency of [
      'VND',
      'USD',
      'EUR',
      'GBP',
      'JPY',
      'KRW',
      'AUD',
      'SGD',
    ]) {
      await request(app.getHttpServer() as Server)
        .get('/transactions/export')
        .query({ currency })
        .expect(200);
    }
  });

  it('rejects an unsupported currency before hitting the service', async () => {
    await request(app.getHttpServer() as Server)
      .get('/transactions/export')
      .query({ currency: 'XYZ' })
      .expect(400);

    expect(service.exportCsvStream).not.toHaveBeenCalled();
  });

  it('rejects a malformed time zone', async () => {
    await request(app.getHttpServer() as Server)
      .get('/transactions/export')
      .query({ timeZone: 'Not/A Zone!' })
      .expect(400);
  });
});
