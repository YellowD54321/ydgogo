import { FC, useState } from 'react';
import {
  BOARD_CONFIG,
  BOARD_DIMENSIONS,
  StoneColor,
} from '@/constants/gameConfig';
import { useMove } from '@/hooks/useMove';
import { useTouchMagnifier } from '@/hooks/useTouchMagnifier';
import MagnifierOverlay from '@/components/MagnifierOverlay';
import { Point } from '@/types/point';
import {
  getBoardKeyAction,
  toBoardCoordinate,
} from '@/utils/boardCoordinate';

const CENTER = Math.floor(BOARD_CONFIG.SIZE / 2);

const STONE_LABEL: Record<StoneColor, string> = {
  [StoneColor.Empty]: 'empty',
  [StoneColor.Black]: 'black stone',
  [StoneColor.White]: 'white stone',
};

const GoBoard: FC = () => {
  const { boardState, hoverPosition, handleMouseMove, handleClick, nextColor } =
    useMove();

  // Keyboard cursor, kept apart from the mouse preview because it can
  // rest on an occupied point
  const [keyboardCursor, setKeyboardCursor] = useState<Point | null>(null);

  // 觸控放大鏡功能
  const { touchState, touchHandlers } = useTouchMagnifier({
    boardSize: BOARD_CONFIG.SIZE,
    cellSize: BOARD_CONFIG.CELL_SIZE,
    padding: BOARD_CONFIG.PADDING,
    boardWidth: BOARD_DIMENSIONS.WIDTH,
    boardHeight: BOARD_DIMENSIONS.HEIGHT,
    onPositionChange: handleMouseMove,
    onConfirmPosition: handleClick,
    isValidPosition: (position) =>
      boardState[position.y][position.x] === StoneColor.Empty,
  });

  const handleMouseMoveOnBoard = (e: React.MouseEvent<SVGElement>) => {
    // Hide the keyboard cursor once the mouse takes over
    if (keyboardCursor) setKeyboardCursor(null);
    const rect = e.currentTarget.getBoundingClientRect();

    // 計算SVG的縮放比例
    const scaleX = rect.width / BOARD_DIMENSIONS.WIDTH;
    const scaleY = rect.height / BOARD_DIMENSIONS.HEIGHT;

    // 調整滑鼠座標以考慮縮放
    const adjustedX = (e.clientX - rect.left) / scaleX;
    const adjustedY = (e.clientY - rect.top) / scaleY;

    const x = Math.round(
      (adjustedX - BOARD_CONFIG.PADDING) / BOARD_CONFIG.CELL_SIZE
    );
    const y = Math.round(
      (adjustedY - BOARD_CONFIG.PADDING) / BOARD_CONFIG.CELL_SIZE
    );

    if (x >= 0 && x < BOARD_CONFIG.SIZE && y >= 0 && y < BOARD_CONFIG.SIZE) {
      handleMouseMove({ x, y });
    } else {
      handleMouseMove(null);
    }
  };

  const moveKeyboardCursor = (point: Point) => {
    setKeyboardCursor(point);
    handleMouseMove(point);
  };

  const handleBoardBlur = () => {
    if (!keyboardCursor) return;
    setKeyboardCursor(null);
    handleMouseMove(null);
  };

  const handleBoardKeyDown = (e: React.KeyboardEvent<SVGElement>) => {
    const cursor = keyboardCursor ?? { x: CENTER, y: CENTER };
    const action = getBoardKeyAction(e.key, cursor);
    if (!action) return;
    e.preventDefault();

    // The first key press only places the cursor on the center point.
    // Not done on focus, because a mouse click also focuses the board.
    if (!keyboardCursor && action.type !== 'leave') {
      moveKeyboardCursor(cursor);
      return;
    }

    if (action.type === 'move') {
      moveKeyboardCursor(action.point);
    } else if (action.type === 'place') {
      if (boardState[cursor.y][cursor.x] === StoneColor.Empty) {
        handleClick(cursor);
      }
      setKeyboardCursor(cursor);
    } else {
      e.currentTarget.blur();
    }
  };

  const cursorAnnouncement = keyboardCursor
    ? `${toBoardCoordinate(keyboardCursor)}, ${
        STONE_LABEL[boardState[keyboardCursor.y][keyboardCursor.x]]
      }`
    : '';

  const handleBoardClick = (): void => {
    if (
      hoverPosition &&
      boardState[hoverPosition.y][hoverPosition.x] === StoneColor.Empty
    ) {
      handleClick(hoverPosition);
    }
  };

  return (
    <>
      <div className='overflow-hidden max-w-full max-h-full'>
        <svg
          data-testid='go-board'
          role='application'
          aria-label='Go board. Use arrow keys to move, Enter or Space to place a stone, Escape to leave the board'
          tabIndex={0}
          width={BOARD_DIMENSIONS.WIDTH}
          height={BOARD_DIMENSIONS.HEIGHT}
          viewBox={`0 0 ${BOARD_DIMENSIONS.WIDTH} ${BOARD_DIMENSIONS.HEIGHT}`}
          preserveAspectRatio='xMidYMid meet'
          className='max-w-full h-auto focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600'
          style={{ touchAction: 'none' }}
          onMouseMove={handleMouseMoveOnBoard}
          onMouseLeave={() => handleMouseMove(null)}
          onClick={handleBoardClick}
          onBlur={handleBoardBlur}
          onKeyDown={handleBoardKeyDown}
          {...touchHandlers}
        >
          {/* 木頭底色 */}
          <rect
            x='0'
            y='0'
            width='100%'
            height='100%'
            fill={BOARD_CONFIG.COLORS.BOARD}
          />

          {/* 棋盤格線 */}
          {Array.from({ length: BOARD_CONFIG.SIZE }).map((_, i) => (
            <g key={i}>
              <line
                x1={BOARD_CONFIG.PADDING + i * BOARD_CONFIG.CELL_SIZE}
                y1={BOARD_CONFIG.PADDING}
                x2={BOARD_CONFIG.PADDING + i * BOARD_CONFIG.CELL_SIZE}
                y2={
                  BOARD_CONFIG.PADDING +
                  (BOARD_CONFIG.SIZE - 1) * BOARD_CONFIG.CELL_SIZE
                }
                stroke={BOARD_CONFIG.COLORS.LINE}
                strokeWidth='0.8'
              />
              <line
                x1={BOARD_CONFIG.PADDING}
                y1={BOARD_CONFIG.PADDING + i * BOARD_CONFIG.CELL_SIZE}
                x2={
                  BOARD_CONFIG.PADDING +
                  (BOARD_CONFIG.SIZE - 1) * BOARD_CONFIG.CELL_SIZE
                }
                y2={BOARD_CONFIG.PADDING + i * BOARD_CONFIG.CELL_SIZE}
                stroke={BOARD_CONFIG.COLORS.LINE}
                strokeWidth='0.8'
              />
            </g>
          ))}

          {/* 星位 */}
          {BOARD_CONFIG.STAR_POINTS.map((point, index) => (
            <circle
              key={`star-${index}`}
              cx={BOARD_CONFIG.PADDING + point.x * BOARD_CONFIG.CELL_SIZE}
              cy={BOARD_CONFIG.PADDING + point.y * BOARD_CONFIG.CELL_SIZE}
              r={3}
              fill={BOARD_CONFIG.COLORS.STAR}
            />
          ))}

          {/* 繪製棋子 */}
          {boardState.map((row, y) =>
            row.map((cell, x) => {
              if (cell === StoneColor.Empty) return null;
              const stoneColor = cell === StoneColor.Black ? 'black' : 'white';
              const strokeColor = cell === StoneColor.White ? 'black' : 'none';
              return (
                <circle
                  key={`${x}-${y}`}
                  cx={BOARD_CONFIG.PADDING + x * BOARD_CONFIG.CELL_SIZE}
                  cy={BOARD_CONFIG.PADDING + y * BOARD_CONFIG.CELL_SIZE}
                  r={BOARD_CONFIG.CELL_SIZE / 2 - 1}
                  fill={stoneColor}
                  stroke={strokeColor}
                />
              );
            })
          )}

          {/* 預覽棋子 */}
          {hoverPosition &&
            hoverPosition.x >= 0 &&
            hoverPosition.x < BOARD_CONFIG.SIZE &&
            hoverPosition.y >= 0 &&
            hoverPosition.y < BOARD_CONFIG.SIZE &&
            boardState[hoverPosition.y][hoverPosition.x] ===
              StoneColor.Empty && (
              <circle
                cx={
                  BOARD_CONFIG.PADDING +
                  hoverPosition.x * BOARD_CONFIG.CELL_SIZE
                }
                cy={
                  BOARD_CONFIG.PADDING +
                  hoverPosition.y * BOARD_CONFIG.CELL_SIZE
                }
                r={BOARD_CONFIG.CELL_SIZE / 2 - 1}
                fill={nextColor === StoneColor.Black ? 'black' : 'white'}
                stroke={nextColor === StoneColor.White ? 'black' : 'none'}
                opacity={0.5}
              />
            )}

          {/* Keyboard cursor */}
          {keyboardCursor && (
            <rect
              data-testid='keyboard-cursor'
              x={
                BOARD_CONFIG.PADDING +
                keyboardCursor.x * BOARD_CONFIG.CELL_SIZE -
                BOARD_CONFIG.CELL_SIZE / 2
              }
              y={
                BOARD_CONFIG.PADDING +
                keyboardCursor.y * BOARD_CONFIG.CELL_SIZE -
                BOARD_CONFIG.CELL_SIZE / 2
              }
              width={BOARD_CONFIG.CELL_SIZE}
              height={BOARD_CONFIG.CELL_SIZE}
              fill='none'
              stroke='#1d4ed8'
              strokeWidth={2}
              pointerEvents='none'
            />
          )}
        </svg>
        {/* Announce the cursor position to screen readers */}
        <div className='sr-only' aria-live='polite' data-testid='board-announcer'>
          {cursorAnnouncement}
        </div>
      </div>

      {/* 觸控放大鏡 */}
      {touchState.isTouching &&
        touchState.touchPosition &&
        touchState.fingerPosition && (
          <MagnifierOverlay
            centerPosition={touchState.touchPosition}
            currentPosition={touchState.touchPosition}
            boardState={boardState}
            nextColor={nextColor}
            fingerPosition={touchState.fingerPosition}
          />
        )}
    </>
  );
};

export default GoBoard;
