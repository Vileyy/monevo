import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';
import { resolveGuestRetentionDays } from './guest-retention';

const STARTUP_DELAY_MS = 30_000;
const SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000;

/**
 * Deletes guest accounts once they pass their retention window. Runs shortly
 * after boot and every six hours after that; the API runs as a single
 * container, so no coordination between instances is needed.
 */
@Injectable()
export class GuestCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(GuestCleanupService.name);
  private startupTimer: NodeJS.Timeout | null = null;
  private intervalTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly usersService: UsersService,
    private readonly configService: ConfigService,
  ) {}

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
    const retentionDays = resolveGuestRetentionDays(this.configService);

    try {
      const deleted = await this.usersService.deleteExpiredGuests(
        retentionDays,
        now,
      );
      if (deleted > 0) {
        this.logger.log(
          `Deleted ${deleted} guest account(s) older than ${retentionDays} day(s).`,
        );
      }
      return deleted;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Guest cleanup failed: ${message}`);
      return 0;
    }
  }
}
