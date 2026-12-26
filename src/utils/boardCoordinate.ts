import { BOARD_CONFIG } from '@/constants/gameConfig';
import { Point } from '@/types/point';

// Standard Go coordinates: columns A–T (no I), rows 1–19 from the bottom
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
 * Board keyboard controls: arrow keys move the cursor (stopping at the edge),
 * Home/End jump to the row ends, Enter or Space places a stone, Escape leaves.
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
