let language = 'vi';

jest.mock('@/store/auth.store', () => ({
  useAuthStore: {
    getState: () => ({ token: 'token-1' }),
  },
}));

jest.mock('@/store/settings.store', () => ({
  useSettingsStore: {
    getState: () => ({ language }),
  },
}));

jest.mock('@/i18n/core', () => ({
  getLocaleTag: (value: string) => (value === 'vi' ? 'vi-VN' : 'en-US'),
}));

import { apiClient } from '@/services/api/client';

type Interceptor = (config: { headers: Record<string, string> }) => {
  headers: Record<string, string>;
};

function requestInterceptor(): Interceptor {
  const handlers = (
    apiClient.interceptors.request as unknown as {
      handlers: Array<{ fulfilled: Interceptor }>;
    }
  ).handlers;
  return handlers[0].fulfilled;
}

describe('apiClient request headers', () => {
  it('tells the API which language to seed a new account in', () => {
    language = 'vi';
    const config = requestInterceptor()({ headers: {} });
    expect(config.headers['Accept-Language']).toBe('vi-VN');
  });

  it('follows the current app language', () => {
    language = 'en';
    const config = requestInterceptor()({ headers: {} });
    expect(config.headers['Accept-Language']).toBe('en-US');
  });

  it('keeps sending the bearer token', () => {
    language = 'vi';
    const config = requestInterceptor()({ headers: {} });
    expect(config.headers.Authorization).toBe('Bearer token-1');
  });
});
