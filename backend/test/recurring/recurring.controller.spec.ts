import { Test, TestingModule } from '@nestjs/testing';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { RecurringController } from '../../src/recurring/recurring.controller';
import { RecurringService } from '../../src/recurring/recurring.service';
import { JwtAuthGuard } from '../../src/auth/guards/jwt-auth.guard';
import { CreateRecurringRuleDto } from '../../src/recurring/dto/create-recurring-rule.dto';
import { UpdateRecurringRuleDto } from '../../src/recurring/dto/update-recurring-rule.dto';

describe('RecurringController', () => {
  let controller: RecurringController;
  let service: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      create: jest.fn().mockResolvedValue({ id: 'r1' }),
      findAll: jest.fn().mockResolvedValue([{ id: 'r1' }]),
      findOne: jest.fn().mockResolvedValue({ id: 'r1' }),
      update: jest.fn().mockResolvedValue({ id: 'r1', isActive: false }),
      remove: jest.fn().mockResolvedValue({ id: 'r1' }),
    };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RecurringController],
      providers: [{ provide: RecurringService, useValue: service }],
    }).compile();

    controller = module.get<RecurringController>(RecurringController);
  });

  it('is JWT-guarded at the controller level', () => {
    const guards = Reflect.getMetadata(
      GUARDS_METADATA,
      RecurringController,
    ) as unknown[];
    expect(guards).toContain(JwtAuthGuard);
  });

  it('delegates every CRUD route with the signed-in user id', async () => {
    const createDto = {
      walletId: 'w1',
      categoryId: 'c1',
      type: 'EXPENSE',
      amount: 100000,
      startDate: '2026-12-25',
    } as CreateRecurringRuleDto;
    const updateDto = { isActive: false } as UpdateRecurringRuleDto;

    await controller.create('u1', createDto);
    await controller.findAll('u1');
    await controller.findOne('u1', 'r1');
    await controller.update('u1', 'r1', updateDto);
    await controller.remove('u1', 'r1');

    expect(service.create).toHaveBeenCalledWith('u1', createDto);
    expect(service.findAll).toHaveBeenCalledWith('u1');
    expect(service.findOne).toHaveBeenCalledWith('u1', 'r1');
    expect(service.update).toHaveBeenCalledWith('u1', 'r1', updateDto);
    expect(service.remove).toHaveBeenCalledWith('u1', 'r1');
  });
});
