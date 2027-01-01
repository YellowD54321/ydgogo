import { ApiError } from '@/services/api/common/apiClient';

/** 棋譜標題的字數上限，跟後端（ydgogo-backend#49）一樣是 100 個字。 */
export const MAX_TITLE_LENGTH = 100;

/** 後端標題不合法時回的錯誤訊息（ydgogo-backend 的 INVALID_TITLE_ERROR）。 */
export const INVALID_TITLE_ERROR = 'Missing or invalid title';

/**
 * 整理使用者輸入的標題：去掉前後空白，超過上限就截到 MAX_TITLE_LENGTH 個字。
 * 字數以 Unicode 字元（code point）計算，跟後端一致。
 * 整理完是空的就回傳 fallback（通常是編輯前的標題）。
 */
export function normalizeTitle(input: string, fallback: string): string {
  const trimmed = [...input.trim()].slice(0, MAX_TITLE_LENGTH).join('').trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/** 判斷錯誤是不是後端因為標題不合法回的 400。 */
export function isInvalidTitleError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 400 &&
    error.message === INVALID_TITLE_ERROR
  );
}
