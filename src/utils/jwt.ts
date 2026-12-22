/**
 * 從 JWT 讀出到期時間（毫秒）。
 * 只解碼 payload、不驗證簽章：驗證是後端的事，前端只需要知道何時該登出。
 * 無法解析或沒有 exp 時回傳 null。
 */
export function getTokenExpiry(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };

    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

/**
 * token 是否已過期。讀不出到期時間時視為未過期，交給後端的 401 判斷。
 */
export function isTokenExpired(token: string, now: number = Date.now()): boolean {
  const expiry = getTokenExpiry(token);
  return expiry !== null && expiry <= now;
}
