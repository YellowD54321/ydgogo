/**
 * 帶 token 的請求收到 401 時通知登入狀態（AuthProvider）。
 * 獨立成一個模組，讓 apiClient 不必直接依賴 React context。
 */
type UnauthorizedListener = (token: string) => void;

const listeners = new Set<UnauthorizedListener>();

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyUnauthorized(token: string): void {
  listeners.forEach((listener) => listener(token));
}
