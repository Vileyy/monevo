import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { RecurringService } from './recurring.service';

const STARTUP_DELAY_MS = 10_000;
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Generates due recurring transactions shortly after boot and every five
 * minutes, like the guest cleanup sweep. Catch-up on read is not needed: this
 * container is the only writer and keeps running between requests.
 */
@Injectable()
export class RecurringSchedulerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RecurringSchedulerService.name);
  private startupTimer: NodeJS.Timeout | null = null;
  private intervalTimer: NodeJS.Timeout | null = null;

  constructor(private readonly recurringService: RecurringService) {}

  onModuleInit(): void {
    this.startupTimer = setTimeout(() => {
      this.startupTimer = null;
      void this.sweep();
      this.intervalTimer = setInterval(
        () => void this.sweep(),
        SWEEP_INTERVAL_MS,
      );
      this.intervalTimer.unref?.();
    }, STARTUP_DELAY_MS);
    this.startupTimer.unref?.();
  }

  onModuleDestroy(): void {
    if (this.startupTimer) clearTimeout(this.startupTimer);
    if (this.intervalTimer) clearInterval(this.intervalTimer);
    this.startupTimer = null;
    this.intervalTimer = null;
  }

  async sweep(now: Date = new Date()): Promise<number> {
    try {
      const generated = await this.recurringService.processDue(now);
      if (generated > 0) {
        this.logger.log(`Generated ${generated} recurring transaction(s).`);
      }
      return generated;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Recurring sweep failed: ${message}`);
      return 0;
    }
  }
}
