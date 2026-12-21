import { Logger } from '@nestjs/common';
import { RecurringSchedulerService } from '../../src/recurring/recurring-scheduler.service';
import type { RecurringService } from '../../src/recurring/recurring.service';

describe('RecurringSchedulerService', () => {
  it('runs processDue and reports the generated count', async () => {
    const processDue = jest.fn().mockResolvedValue(2);
    const scheduler = new RecurringSchedulerService({
      processDue,
    } as unknown as RecurringService);
    const logSpy = jest
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    const now = new Date('2026-12-21T10:00:00.000Z');

    await expect(scheduler.sweep(now)).resolves.toBe(2);
    expect(processDue).toHaveBeenCalledWith(now);
    expect(logSpy).toHaveBeenCalledWith(
      'Generated 2 recurring transaction(s).',
    );
    logSpy.mockRestore();
  });

  it('contains sweep failures without throwing or logging rule data', async () => {
    const processDue = jest
      .fn()
      .mockRejectedValue(new Error('database offline'));
    const scheduler = new RecurringSchedulerService({
      processDue,
    } as unknown as RecurringService);
    const errorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await expect(scheduler.sweep()).resolves.toBe(0);
    expect(errorSpy).toHaveBeenCalledWith(
      'Recurring sweep failed: database offline',
    );
    errorSpy.mockRestore();
  });

  it('cleans up timers on module destroy', () => {
    const scheduler = new RecurringSchedulerService({
      processDue: jest.fn(),
    } as unknown as RecurringService);
    scheduler.onModuleInit();
    scheduler.onModuleDestroy();
    expect(() => scheduler.onModuleDestroy()).not.toThrow();
  });
});
