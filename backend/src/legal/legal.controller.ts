import { Controller, Get, Header, Headers, Query } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DEFAULT_LEGAL_OPTIONS,
  LegalLanguage,
  LegalPageOptions,
  renderAccountDeletion,
  renderPrivacyPolicy,
  renderTermsOfService,
} from './legal.content';

const HTML_CONTENT_TYPE = 'text/html; charset=utf-8';

/**
 * The app and every Play Console link are Vietnamese-first, but English must
 * stay one URL away: `?lang=en`. The `Accept-Language` header is only a hint.
 */
export function resolveLegalLanguage(
  queryLanguage?: string,
  acceptLanguage?: string,
): LegalLanguage {
  const explicit = queryLanguage?.trim().toLowerCase();
  if (explicit) return explicit.startsWith('en') ? 'en' : 'vi';

  const header = acceptLanguage?.split(',')[0]?.split('-')[0]?.trim();
  if (header?.toLowerCase() === 'en') return 'en';

  return 'vi';
}

@Controller('legal')
export class LegalController {
  constructor(private readonly configService: ConfigService) {}

  private getOptions(language: LegalLanguage): LegalPageOptions {
    return {
      appName:
        this.configService.get<string>('LEGAL_APP_NAME') ||
        DEFAULT_LEGAL_OPTIONS.appName,
      operatorName:
        this.configService.get<string>('LEGAL_OPERATOR_NAME') ||
        DEFAULT_LEGAL_OPTIONS.operatorName,
      contactEmail:
        this.configService.get<string>('LEGAL_CONTACT_EMAIL') ||
        DEFAULT_LEGAL_OPTIONS.contactEmail,
      country:
        this.configService.get<string>('LEGAL_COUNTRY') ||
        DEFAULT_LEGAL_OPTIONS.country,
      lastUpdated:
        this.configService.get<string>('LEGAL_LAST_UPDATED') ||
        DEFAULT_LEGAL_OPTIONS.lastUpdated,
      language,
    };
  }

  private options(
    language: string | undefined,
    acceptLanguage: string | undefined,
  ): LegalPageOptions {
    return this.getOptions(resolveLegalLanguage(language, acceptLanguage));
  }

  @Get()
  @Header('Content-Type', HTML_CONTENT_TYPE)
  index(
    @Query('lang') language?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ): string {
    return renderPrivacyPolicy(this.options(language, acceptLanguage));
  }

  @Get('privacy')
  @Header('Content-Type', HTML_CONTENT_TYPE)
  privacy(
    @Query('lang') language?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ): string {
    return renderPrivacyPolicy(this.options(language, acceptLanguage));
  }

  @Get('terms')
  @Header('Content-Type', HTML_CONTENT_TYPE)
  terms(
    @Query('lang') language?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ): string {
    return renderTermsOfService(this.options(language, acceptLanguage));
  }

  @Get('account-deletion')
  @Header('Content-Type', HTML_CONTENT_TYPE)
  accountDeletion(
    @Query('lang') language?: string,
    @Headers('accept-language') acceptLanguage?: string,
  ): string {
    return renderAccountDeletion(this.options(language, acceptLanguage));
  }
}
