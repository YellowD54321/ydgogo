import { StoneColor } from '@/constants/gameConfig';
import { Point, Stone } from '@/types/point';

/**
 * An immutable Go board.
 *
 * Every read and write takes a Point ({ x, y }), so callers never index the
 * underlying grid directly and can't mix up the row/column order.
 * Internally the grid is stored row by row: cells[y][x].
 */
export class Board {
  public readonly size: number;
  private readonly cells: ReadonlyArray<ReadonlyArray<StoneColor>>;

  private constructor(cells: StoneColor[][]) {
    this.size = cells.length;
    this.cells = cells;
  }

  /** An empty board of the given size */
  public static empty(size: number): Board {
    return new Board(
      Array.from({ length: size }, () =>
        Array<StoneColor>(size).fill(StoneColor.Empty)
      )
    );
  }

  /**
   * Build a board from rows, where rows[y][x] is the point at (x, y).
   * Mainly for tests and fixtures.
   */
  public static fromRows(rows: StoneColor[][]): Board {
    const size = rows.length;
    if (rows.some((row) => row.length !== size)) {
      throw new RangeError('Board rows must form a square grid');
    }
    return new Board(rows.map((row) => [...row]));
  }

  public isOnBoard(point: Point): boolean {
    const { x, y } = point;
    return (
      Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      x < this.size &&
      y >= 0 &&
      y < this.size
    );
  }

  /** The stone at a point. Throws if the point is off the board. */
  public getStone(point: Point): StoneColor {
    this.assertOnBoard(point);
    return this.cells[point.y][point.x];
  }

  public isEmpty(point: Point): boolean {
    return this.getStone(point) === StoneColor.Empty;
  }

  /** A new board with one stone placed (or removed with StoneColor.Empty) */
  public withStone(point: Point, color: StoneColor): Board {
    return this.withStones([{ x: point.x, y: point.y, color }]);
  }

  /** A new board with several stones placed, applied in order */
  public withStones(stones: Stone[]): Board {
    stones.forEach((stone) => this.assertOnBoard(stone));
    const cells = this.cells.map((row) => [...row]);
    stones.forEach(({ x, y, color }) => {
      cells[y][x] = color;
    });
    return new Board(cells);
  }

  /** A new board with the given points cleared */
  public withoutStones(points: Point[]): Board {
    return this.withStones(
      points.map(({ x, y }) => ({ x, y, color: StoneColor.Empty }))
    );
  }

  /** Every stone on the board, empty points left out */
  public getStones(): Stone[] {
    const stones: Stone[] = [];
    this.cells.forEach((row, y) =>
      row.forEach((color, x) => {
        if (color !== StoneColor.Empty) {
          stones.push({ x, y, color });
        }
      })
    );
    return stones;
  }

  private assertOnBoard(point: Point): void {
    if (!this.isOnBoard(point)) {
      throw new RangeError(
        `Point (${point.x}, ${point.y}) is off a ${this.size}x${this.size} board`
      );
    }
  }
}
