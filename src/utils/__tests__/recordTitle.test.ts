import {
  MAX_TITLE_LENGTH,
  INVALID_TITLE_ERROR,
  normalizeTitle,
  isInvalidTitleError,
} from '../recordTitle';
import { ApiError } from '@/services/api/common/apiClient';

// apiClient 用到 import.meta.env，jest 編不過，這裡換成只有 ApiError 的替身
jest.mock('@/services/api/common/apiClient', () => ({
  ApiError: class ApiError extends Error {
    constructor(
      public status: number,
      message: string,
    ) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

describe('normalizeTitle', () => {
  it('trims spaces around the title', () => {
    expect(normalizeTitle('  My game  ', 'Old')).toBe('My game');
  });

  it('falls back to the previous title when empty', () => {
    expect(normalizeTitle('', 'Old')).toBe('Old');
    expect(normalizeTitle('   \t\n', 'Old')).toBe('Old');
  });

  it('keeps a title of exactly 100 characters', () => {
    const title = 'a'.repeat(MAX_TITLE_LENGTH);
    expect(normalizeTitle(title, 'Old')).toBe(title);
  });

  it('cuts a longer title to 100 characters', () => {
    const title = 'a'.repeat(MAX_TITLE_LENGTH + 20);
    expect(normalizeTitle(title, 'Old')).toBe('a'.repeat(MAX_TITLE_LENGTH));
  });

  it('counts emoji and CJK as one character each, like the backend', () => {
    const title = '棋'.repeat(50) + '😀'.repeat(50);
    expect(normalizeTitle(title, 'Old')).toBe(title);
    expect([...normalizeTitle(title + '😀', 'Old')].length).toBe(
      MAX_TITLE_LENGTH,
    );
  });
});

describe('isInvalidTitleError', () => {
  it('is true for the backend invalid title 400', () => {
    expect(isInvalidTitleError(new ApiError(400, INVALID_TITLE_ERROR))).toBe(
      true,
    );
  });

  it('is false for other errors', () => {
    expect(isInvalidTitleError(new ApiError(400, 'Invalid JSON format'))).toBe(
      false,
    );
    expect(isInvalidTitleError(new ApiError(500, INVALID_TITLE_ERROR))).toBe(
      false,
    );
    expect(isInvalidTitleError(new Error(INVALID_TITLE_ERROR))).toBe(false);
  });
});
