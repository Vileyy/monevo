import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppVersionInfo, AppVersionService } from './app-version.service';

@ApiTags('app')
@Controller('app')
export class AppVersionController {
  constructor(private readonly appVersionService: AppVersionService) {}

  /** Public: the login screen must be able to warn about a required update. */
  @Get('version')
  @ApiOperation({
    summary: 'Get the newest published Android build (in-app update prompt)',
  })
  @ApiOkResponse({
    description: 'Latest and minimum supported build numbers for the app.',
  })
  getVersion(): Promise<AppVersionInfo> {
    return this.appVersionService.getVersion();
  }
}
