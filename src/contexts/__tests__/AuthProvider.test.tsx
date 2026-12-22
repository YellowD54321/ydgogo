import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { AuthProvider } from '../AuthProvider';
import { useAuth } from '@/hooks/useAuth';
import { AUTH_STORAGE_KEYS } from '@/constants/authConfig';
import { notifyUnauthorized } from '@/services/api/common/authEvents';

function base64Url(value: object): string {
  return btoa(JSON.stringify(value))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fakeJwt(expSeconds: number): string {
  return `${base64Url({ alg: 'HS256' })}.${base64Url({ userId: 'u1', exp: expSeconds })}.sig`;
}

const TEST_USER = { userId: 'u1', email: 'tester@example.com' };

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

function storeAuth(token: string) {
  localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, token);
  localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(TEST_USER));
}

describe('AuthProvider session expiry', () => {
  const nowSeconds = () => Math.floor(Date.now() / 1000);

  beforeEach(() => {
    localStorage.clear();
    jest.useRealTimers();
  });

  it('restores a valid stored session', () => {
    storeAuth(fakeJwt(nowSeconds() + 3600));
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toEqual(TEST_USER);
    expect(result.current.sessionExpired).toBe(false);
  });

  it('drops an expired stored token on load and flags the session as expired', () => {
    storeAuth(fakeJwt(nowSeconds() - 60));
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.sessionExpired).toBe(true);
    expect(localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN)).toBeNull();
    expect(localStorage.getItem(AUTH_STORAGE_KEYS.USER)).toBeNull();
  });

  it('keeps the expired flag under StrictMode (initializer runs twice)', () => {
    storeAuth(fakeJwt(nowSeconds() - 60));
    const strictWrapper = ({ children }: { children: React.ReactNode }) => (
      <StrictMode>
        <AuthProvider>{children}</AuthProvider>
      </StrictMode>
    );
    const { result } = renderHook(() => useAuth(), { wrapper: strictWrapper });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionExpired).toBe(true);
    expect(localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN)).toBeNull();
  });

  it('signs out when the API rejects the current token', () => {
    const token = 'opaque-token';
    storeAuth(token);
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.isAuthenticated).toBe(true);

    act(() => notifyUnauthorized(token));

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionExpired).toBe(true);
    expect(localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN)).toBeNull();
  });

  it('ignores a 401 for an older token after a new login', () => {
    storeAuth('old-token');
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => result.current.login('new-token', TEST_USER));
    act(() => notifyUnauthorized('old-token'));

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe('new-token');
  });

  it('signs out when the token expires while the page is open', () => {
    jest.useFakeTimers();
    storeAuth(fakeJwt(nowSeconds() + 5));
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.isAuthenticated).toBe(true);

    act(() => {
      jest.advanceTimersByTime(6000);
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionExpired).toBe(true);
  });

  it('logging in again clears the expired flag; manual logout does not set it', () => {
    storeAuth(fakeJwt(nowSeconds() - 60));
    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.sessionExpired).toBe(true);

    act(() => result.current.login('fresh-token', TEST_USER));
    expect(result.current.sessionExpired).toBe(false);

    act(() => result.current.logout());
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionExpired).toBe(false);
  });
});
