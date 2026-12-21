import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppLocale } from '../common/locale';
import { PrismaService } from '../prisma/prisma.service';
import { phraseMonthlyReport, readAiConfig } from './ai-phrasing';
import {
  buildMonthlyReport,
  currentMonthKey,
  monthBounds,
  type MonthlyReport,
} from './monthly-report';
import { buildDeterministicSummary, reportMoneyFormat } from './report-summary';

export interface MonthlyReportOptions {
  month?: string;
  locale: AppLocale;
  currency?: string;
  rate?: number;
}

export interface AssistantReportResponse extends MonthlyReport {
  summary: string;
  answer: string;
  aiGenerated: boolean;
}

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async getMonthlyReport(
    userId: string,
    options: MonthlyReportOptions,
  ): Promise<AssistantReportResponse> {
    const month = options.month ?? currentMonthKey();
    const bounds = monthBounds(month);
    if (!bounds) {
      throw new BadRequestException('month must use the YYYY-MM format');
    }
    const rows = await this.prisma.transaction.findMany({
      where: {
        userId,
        date: { gte: bounds.previousStart, lt: bounds.end },
      },
      select: {
        amount: true,
        type: true,
        date: true,
        categoryId: true,
        category: { select: { name: true, icon: true } },
      },
    });

    const report = buildMonthlyReport(month, rows);
    const format = reportMoneyFormat(
      options.currency,
      options.rate,
      options.locale,
    );
    const summary = buildDeterministicSummary(report, format);

    let answer = summary;
    let aiGenerated = false;
    const aiConfig = readAiConfig((key) => this.configService.get<string>(key));
    if (aiConfig) {
      const outcome = await phraseMonthlyReport({
        report,
        summary,
        locale: options.locale,
        format,
        config: aiConfig,
      });
      if (outcome.ok) {
        answer = outcome.text;
        aiGenerated = true;
      } else {
        this.logger.warn(`AI phrasing fallback: ${outcome.reason}`);
      }
    }

    return { ...report, summary, answer, aiGenerated };
  }
}
