import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { UserInfo } from '@/types/apis/authApi.types';
import { AUTH_STORAGE_KEYS } from '@/constants/authConfig';
import { onUnauthorized } from '@/services/api/common/authEvents';
import { getTokenExpiry, isTokenExpired } from '@/utils/jwt';
import { AuthContext } from './AuthContext';

// setTimeout 的上限約 24.8 天，超過會立刻觸發
const MAX_TIMEOUT_MS = 2_147_483_647;

interface StoredAuth {
  token: string | null;
  user: UserInfo | null;
  expired: boolean;
}

function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_STORAGE_KEYS.TOKEN);
  localStorage.removeItem(AUTH_STORAGE_KEYS.USER);
}

function loadStoredAuth(): StoredAuth {
  try {
    const token = localStorage.getItem(AUTH_STORAGE_KEYS.TOKEN);
    const userJson = localStorage.getItem(AUTH_STORAGE_KEYS.USER);

    if (token && isTokenExpired(token)) {
      clearStoredAuth();
      return { token: null, user: null, expired: true };
    }

    const user = userJson ? (JSON.parse(userJson) as UserInfo) : null;
    return { token, user, expired: false };
  } catch {
    return { token: null, user: null, expired: false };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [initial] = useState(loadStoredAuth);
  const [token, setToken] = useState<string | null>(initial.token);
  const [user, setUser] = useState<UserInfo | null>(initial.user);
  const [sessionExpired, setSessionExpired] = useState(initial.expired);

  const tokenRef = useRef(token);
  tokenRef.current = token;

  const login = useCallback((newToken: string, newUser: UserInfo) => {
    localStorage.setItem(AUTH_STORAGE_KEYS.TOKEN, newToken);
    localStorage.setItem(AUTH_STORAGE_KEYS.USER, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setSessionExpired(false);
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    setSessionExpired(false);
  }, []);

  const expireSession = useCallback(() => {
    clearStoredAuth();
    setToken(null);
    setUser(null);
    setSessionExpired(true);
  }, []);

  // API 回 401：只有仍是目前這組 token 才登出，避免舊請求把新登入踢掉
  useEffect(
    () =>
      onUnauthorized((rejectedToken) => {
        if (rejectedToken === tokenRef.current) {
          expireSession();
        }
      }),
    [expireSession],
  );

  // 頁面開著時 token 到期，也要自動登出
  useEffect(() => {
    if (!token) return;
    const expiry = getTokenExpiry(token);
    if (expiry === null) return;

    const delay = expiry - Date.now();
    if (delay <= 0) {
      expireSession();
      return;
    }
    if (delay > MAX_TIMEOUT_MS) return;

    const timer = setTimeout(expireSession, delay);
    return () => clearTimeout(timer);
  }, [token, expireSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: !!token,
      sessionExpired,
      login,
      logout,
    }),
    [user, token, sessionExpired, login, logout],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
