import { describe, it, expect } from 'vitest';
import { safeRedirect, passwordSchema } from '@/lib/validation';
import { getAccessToken, setAccessToken } from '@/lib/token';

describe('safeRedirect (open-redirect protection)', () => {
  it('keeps same-site paths, including query strings', () => {
    expect(safeRedirect('/dashboard/requests?status=OPEN')).toBe('/dashboard/requests?status=OPEN');
    expect(safeRedirect('/advisor')).toBe('/advisor');
  });

  it.each([
    '//evil.com',
    '///evil.com',
    '/\\evil.com',
    '/\t/evil.com',
    '/\n/evil.com',
    '/\r/evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    'data:text/html,x',
    'evil.com',
    '',
  ])('falls back for %j', (target) => {
    expect(safeRedirect(target)).toBe('/dashboard');
  });

  it('never sends the user back to an auth page (login loops)', () => {
    for (const t of ['/login', '/login?from=/x', '/register', '/reset-password?token=abc']) {
      expect(safeRedirect(t)).toBe('/dashboard');
    }
  });

  it('handles null / undefined and a custom fallback', () => {
    expect(safeRedirect(null)).toBe('/dashboard');
    expect(safeRedirect(undefined, '/advisor')).toBe('/advisor');
  });
});

describe('passwordSchema mirrors the server policy', () => {
  it('accepts strong and rejects weak passwords', () => {
    expect(passwordSchema.safeParse('Abcdef@123').success).toBe(true);
    for (const weak of ['short1A!', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoDigits!!!!', 'NoSymbols1234']) {
      expect(passwordSchema.safeParse(weak).success).toBe(false);
    }
  });
});

describe('access token storage', () => {
  it('lives in memory only', () => {
    setAccessToken('abc');
    expect(getAccessToken()).toBe('abc');
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
    setAccessToken(null);
    expect(getAccessToken()).toBeNull();
  });
});
