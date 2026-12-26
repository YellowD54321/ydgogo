import { BOARD_CONFIG } from '@/constants/gameConfig';
import { Point } from '@/types/point';

// 圍棋慣用座標：橫排 A–T（跳過 I），直排由下往上 1–19
const COLUMN_LETTERS = 'ABCDEFGHJKLMNOPQRST';

export const toBoardCoordinate = (
  point: Point,
  size: number = BOARD_CONFIG.SIZE
): string => `${COLUMN_LETTERS[point.x]}${size - point.y}`;

export type BoardKeyAction =
  | { type: 'move'; point: Point }
  | { type: 'place' }
  | { type: 'leave' }
  | null;

/**
 * 鍵盤操作棋盤：方向鍵移動游標（停在邊上），Home/End 到該列頭尾，
 * Enter 或空白鍵落子，Escape 離開。
 */
export const getBoardKeyAction = (
  key: string,
  cursor: Point,
  size: number = BOARD_CONFIG.SIZE
): BoardKeyAction => {
  const clamp = (n: number) => Math.min(size - 1, Math.max(0, n));
  switch (key) {
    case 'ArrowUp':
      return { type: 'move', point: { x: cursor.x, y: clamp(cursor.y - 1) } };
    case 'ArrowDown':
      return { type: 'move', point: { x: cursor.x, y: clamp(cursor.y + 1) } };
    case 'ArrowLeft':
      return { type: 'move', point: { x: clamp(cursor.x - 1), y: cursor.y } };
    case 'ArrowRight':
      return { type: 'move', point: { x: clamp(cursor.x + 1), y: cursor.y } };
    case 'Home':
      return { type: 'move', point: { x: 0, y: cursor.y } };
    case 'End':
      return { type: 'move', point: { x: size - 1, y: cursor.y } };
    case 'Enter':
    case ' ':
      return { type: 'place' };
    case 'Escape':
      return { type: 'leave' };
    default:
      return null;
  }
};
