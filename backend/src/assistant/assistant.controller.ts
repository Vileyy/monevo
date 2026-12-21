import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetUser } from '../auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { localeFromHeader } from '../common/locale';
import { AssistantService } from './assistant.service';
import { ReportQueryDto } from './dto/report-query.dto';

@ApiTags('assistant')
@ApiBearerAuth()
@Controller('assistant')
@UseGuards(JwtAuthGuard)
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Get('report')
  @ApiOperation({
    summary: "Get the signed-in user's monthly report with a phrased answer",
  })
  getReport(
    @GetUser('id') userId: string,
    @Query() query: ReportQueryDto,
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    return this.assistantService.getMonthlyReport(userId, {
      month: query.month,
      locale: localeFromHeader(acceptLanguage),
      currency: query.currency,
      rate: query.rate,
    });
  }
}
