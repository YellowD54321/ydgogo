import { getTokenExpiry, isTokenExpired } from '../jwt';

function base64Url(value: object): string {
  return btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fakeJwt(payload: object): string {
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url(payload)}.signature`;
}

describe('jwt utils', () => {
  const now = Date.UTC(2026, 11, 22, 0, 0, 0);

  it('reads exp in milliseconds', () => {
    const exp = Math.floor(now / 1000) + 60;
    expect(getTokenExpiry(fakeJwt({ userId: 'u1', exp }))).toBe(exp * 1000);
  });

  it('decodes base64url payloads that contain - or _', () => {
    // 這個 email 編碼後會出現 base64url 專用字元
    const exp = Math.floor(now / 1000) + 60;
    const token = fakeJwt({ email: '???>>>@example.com', exp });
    expect(getTokenExpiry(token)).toBe(exp * 1000);
  });

  it('returns null for tokens that are not JWTs or have no exp', () => {
    expect(getTokenExpiry('e2e-mock-token')).toBeNull();
    expect(getTokenExpiry('a.not-base64!.c')).toBeNull();
    expect(getTokenExpiry(fakeJwt({ userId: 'u1' }))).toBeNull();
  });

  it('isTokenExpired compares exp with now', () => {
    const past = fakeJwt({ exp: Math.floor(now / 1000) - 1 });
    const future = fakeJwt({ exp: Math.floor(now / 1000) + 3600 });
    expect(isTokenExpired(past, now)).toBe(true);
    expect(isTokenExpired(future, now)).toBe(false);
  });

  it('treats unreadable tokens as not expired (the API decides)', () => {
    expect(isTokenExpired('e2e-mock-token', now)).toBe(false);
  });
});
