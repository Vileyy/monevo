import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import {
  LegalController,
  resolveLegalLanguage,
} from '../../src/legal/legal.controller';

describe('LegalController', () => {
  let controller: LegalController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LegalController],
      providers: [
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              const values: Record<string, string> = {
                LEGAL_APP_NAME: 'Monevo',
                LEGAL_OPERATOR_NAME: 'Jane Doe',
                LEGAL_CONTACT_EMAIL: 'privacy@example.com',
                LEGAL_COUNTRY: 'Vietnam',
                LEGAL_LAST_UPDATED: '2026-10-25',
              };
              return values[key];
            }),
          },
        },
      ],
    }).compile();

    controller = module.get<LegalController>(LegalController);
  });

  it('serves the privacy policy in Vietnamese by default', () => {
    const html = controller.privacy();

    expect(html).toContain('<!doctype html>');
    expect(html).toContain('<html lang="vi">');
    expect(html).toContain('Chính sách quyền riêng tư');
    expect(html).toContain('privacy@example.com');
    expect(html).toContain('Jane Doe');
    expect(html).toContain('/legal/account-deletion');
  });

  it('serves the same page in English with ?lang=en', () => {
    const html = controller.privacy('en', undefined);

    expect(html).toContain('<html lang="en">');
    expect(html).toContain('Privacy Policy');
    expect(html).toContain('Last updated 25 October 2026');
  });

  it('discloses every third party required by the Play Data Safety form', () => {
    for (const html of [controller.privacy(), controller.privacy('en')]) {
      for (const provider of [
        'Clerk',
        'Google',
        'PostHog',
        'Sentry',
        'Amazon Web Services',
      ]) {
        expect(html).toContain(provider);
      }
    }
    expect(controller.privacy()).toContain('Phân tích');
    expect(controller.privacy('en')).toContain('analytics');
  });

  it('renders the terms of service with a governing law in both languages', () => {
    const vi = controller.terms();
    const en = controller.terms('en');

    expect(vi).toContain('Điều khoản dịch vụ');
    expect(vi).toContain('không phải ngân hàng');
    expect(vi).toContain('Luật áp dụng');
    expect(vi).toContain('Vietnam');
    expect(vi).toContain('/legal/privacy');

    expect(en).toContain('Terms of Service');
    expect(en).toContain('not a bank');
    expect(en).toContain('Governing law');
    expect(en).toContain('laws of Vietnam');
  });

  it('renders the account deletion instructions in Vietnamese', () => {
    const html = controller.accountDeletion();

    expect(html).toContain('Xóa tài khoản của bạn');
    expect(html).toContain('Hồ sơ');
    expect(html).toContain('privacy@example.com');
    expect(html).toContain('Account%20deletion%20request');
  });

  it('serves the privacy policy at the legal root', () => {
    expect(controller.index()).toBe(controller.privacy());
    expect(controller.index('en')).toBe(controller.privacy('en'));
  });
});

describe('resolveLegalLanguage', () => {
  it('defaults to Vietnamese', () => {
    expect(resolveLegalLanguage()).toBe('vi');
    expect(resolveLegalLanguage(undefined, undefined)).toBe('vi');
  });

  it('honours an explicit ?lang value', () => {
    expect(resolveLegalLanguage('en')).toBe('en');
    expect(resolveLegalLanguage('en-GB')).toBe('en');
    expect(resolveLegalLanguage('vi')).toBe('vi');
    expect(resolveLegalLanguage('fr')).toBe('vi');
  });

  it('treats the Accept-Language header as a hint only', () => {
    expect(resolveLegalLanguage(undefined, 'en-US,en;q=0.9')).toBe('en');
    expect(resolveLegalLanguage(undefined, 'vi-VN,vi;q=0.9')).toBe('vi');
    expect(resolveLegalLanguage(undefined, 'fr-FR')).toBe('vi');
    // An explicit query parameter wins over the header.
    expect(resolveLegalLanguage('vi', 'en-US')).toBe('vi');
  });
});
