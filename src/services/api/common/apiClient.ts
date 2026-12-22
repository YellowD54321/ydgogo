import { notifyUnauthorized } from './authEvents';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function fetchJson<T>(
  method: string,
  endpoint: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<T> {
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: defaultHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    // 錯誤回應不一定是 JSON（例如 API Gateway 的預設錯誤），解析失敗也要保留 status
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(response.status, errorData.error ?? 'Unknown error');
  }

  const data = await response.json();

  return data as T;
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export async function fetchWithAuth<T>(
  method: string,
  endpoint: string,
  token: string,
  body?: unknown,
): Promise<T> {
  try {
    return await fetchJson<T>(method, endpoint, body, {
      Authorization: `Bearer ${token}`,
    });
  } catch (error) {
    // token 過期或失效：通知 AuthProvider 登出，錯誤照樣往外丟
    if (isUnauthorizedError(error)) {
      notifyUnauthorized(token);
    }
    throw error;
  }
}
