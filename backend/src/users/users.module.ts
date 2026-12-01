import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { GuestCleanupService } from './guest-cleanup.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [UsersService, GuestCleanupService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
