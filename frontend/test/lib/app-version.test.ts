import { formatAppVersion } from '@/lib/app-version';

describe('formatAppVersion', () => {
  it('shows version and build number', () => {
    expect(formatAppVersion({ version: '1.0.4', build: 6 })).toBe('v1.0.4 (6)');
    expect(formatAppVersion({ version: '1.0.4', build: '6' })).toBe(
      'v1.0.4 (6)',
    );
  });

  it('omits the build when it is missing', () => {
    expect(formatAppVersion({ version: '1.0.4' })).toBe('v1.0.4');
    expect(formatAppVersion({ version: '1.0.4', build: null })).toBe('v1.0.4');
    expect(formatAppVersion({ version: '1.0.4', build: '  ' })).toBe('v1.0.4');
  });

  it('never doubles the v prefix', () => {
    expect(formatAppVersion({ version: 'v1.0.4', build: 6 })).toBe(
      'v1.0.4 (6)',
    );
  });

  it('falls back to a version when app.json is unavailable', () => {
    expect(formatAppVersion({})).toBe('v1.0.0');
    expect(formatAppVersion({ version: '  ', build: 3 })).toBe('v1.0.0 (3)');
  });
});
