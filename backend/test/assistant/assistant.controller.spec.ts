import { Test, TestingModule } from '@nestjs/testing';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { AssistantController } from '../../src/assistant/assistant.controller';
import { AssistantService } from '../../src/assistant/assistant.service';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { ReportQueryDto } from '../../src/assistant/dto/report-query.dto';

describe('AssistantController', () => {
  let controller: AssistantController;
  let service: { getMonthlyReport: jest.Mock };

  beforeEach(async () => {
    service = {
      getMonthlyReport: jest
        .fn()
        .mockResolvedValue({ month: '2026-12', answer: 'ok' }),
    };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AssistantController],
      providers: [{ provide: AssistantService, useValue: service }],
    }).compile();

    controller = module.get<AssistantController>(AssistantController);
  });

  it('is JWT-guarded at the controller level', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      AssistantController,
    ) as unknown[];
    expect(guards).toContain(JwtAuthGuard);
  });

  it('passes the authenticated user id, locale and report options', async () => {
    const query: ReportQueryDto = {
      month: '2026-12',
      currency: 'USD',
      rate: 0.00004,
    };

    const result = await controller.getReport(
      'user-1',
      query,
      'vi-VN,vi;q=0.9',
    );

    expect(service.getMonthlyReport).toHaveBeenCalledWith('user-1', {
      month: '2026-12',
      locale: 'vi',
      currency: 'USD',
      rate: 0.00004,
    });
    expect(result).toEqual({ month: '2026-12', answer: 'ok' });
  });

  it('defaults the locale to English without Accept-Language', async () => {
    await controller.getReport('user-1', {});
    expect(service.getMonthlyReport).toHaveBeenCalledWith('user-1', {
      month: undefined,
      locale: 'en',
      currency: undefined,
      rate: undefined,
    });
  });
});
