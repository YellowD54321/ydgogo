import { Board } from '../Board';
import { StoneColor } from '@/constants/gameConfig';

describe('Board', () => {
  it('starts empty at the given size', () => {
    const board = Board.empty(9);

    expect(board.size).toBe(9);
    expect(board.getStones()).toEqual([]);
    expect(board.getStone({ x: 8, y: 8 })).toBe(StoneColor.Empty);
  });

  it('reads and writes by { x, y }, not by row index', () => {
    const board = Board.empty(19).withStone({ x: 2, y: 5 }, StoneColor.Black);

    expect(board.getStone({ x: 2, y: 5 })).toBe(StoneColor.Black);
    expect(board.getStone({ x: 5, y: 2 })).toBe(StoneColor.Empty);
  });

  it('never changes the original board', () => {
    const empty = Board.empty(19);
    const withStone = empty.withStone({ x: 3, y: 3 }, StoneColor.White);

    expect(empty.isEmpty({ x: 3, y: 3 })).toBe(true);
    expect(withStone.isEmpty({ x: 3, y: 3 })).toBe(false);
    expect(withStone).not.toBe(empty);
  });

  it('places several stones and clears points', () => {
    const board = Board.empty(19)
      .withStones([
        { x: 0, y: 0, color: StoneColor.Black },
        { x: 1, y: 0, color: StoneColor.White },
        { x: 0, y: 1, color: StoneColor.Black },
      ])
      .withoutStones([{ x: 1, y: 0 }]);

    expect(board.getStones()).toEqual([
      { x: 0, y: 0, color: StoneColor.Black },
      { x: 0, y: 1, color: StoneColor.Black },
    ]);
  });

  it('builds from rows where rows[y][x] is the point', () => {
    const board = Board.fromRows([
      [StoneColor.Empty, StoneColor.Black],
      [StoneColor.White, StoneColor.Empty],
    ]);

    expect(board.getStone({ x: 1, y: 0 })).toBe(StoneColor.Black);
    expect(board.getStone({ x: 0, y: 1 })).toBe(StoneColor.White);
  });

  it('rejects rows that are not square', () => {
    expect(() => Board.fromRows([[StoneColor.Empty, StoneColor.Empty]])).toThrow(
      RangeError
    );
  });

  it('knows which points are on the board', () => {
    const board = Board.empty(19);

    expect(board.isOnBoard({ x: 0, y: 0 })).toBe(true);
    expect(board.isOnBoard({ x: 18, y: 18 })).toBe(true);
    expect(board.isOnBoard({ x: 19, y: 0 })).toBe(false);
    expect(board.isOnBoard({ x: 0, y: -1 })).toBe(false);
    expect(board.isOnBoard({ x: 1.5, y: 0 })).toBe(false);
  });

  it('throws for points off the board', () => {
    const board = Board.empty(19);

    expect(() => board.getStone({ x: 19, y: 0 })).toThrow(RangeError);
    expect(() => board.withStone({ x: -1, y: 0 }, StoneColor.Black)).toThrow(
      RangeError
    );
  });
});
