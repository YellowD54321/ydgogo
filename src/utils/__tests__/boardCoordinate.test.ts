import { getBoardKeyAction, toBoardCoordinate } from '../boardCoordinate';

describe('toBoardCoordinate', () => {
  it('uses A–T without I and counts rows from the bottom', () => {
    expect(toBoardCoordinate({ x: 0, y: 18 })).toBe('A1');
    expect(toBoardCoordinate({ x: 0, y: 0 })).toBe('A19');
    expect(toBoardCoordinate({ x: 8, y: 9 })).toBe('J10');
    expect(toBoardCoordinate({ x: 18, y: 0 })).toBe('T19');
    expect(toBoardCoordinate({ x: 3, y: 15 })).toBe('D4');
  });
});

describe('getBoardKeyAction', () => {
  const center = { x: 9, y: 9 };

  it('moves with arrow keys', () => {
    expect(getBoardKeyAction('ArrowUp', center)).toEqual({
      type: 'move',
      point: { x: 9, y: 8 },
    });
    expect(getBoardKeyAction('ArrowDown', center)).toEqual({
      type: 'move',
      point: { x: 9, y: 10 },
    });
    expect(getBoardKeyAction('ArrowLeft', center)).toEqual({
      type: 'move',
      point: { x: 8, y: 9 },
    });
    expect(getBoardKeyAction('ArrowRight', center)).toEqual({
      type: 'move',
      point: { x: 10, y: 9 },
    });
  });

  it('stays on the board at the edges', () => {
    expect(getBoardKeyAction('ArrowUp', { x: 0, y: 0 })).toEqual({
      type: 'move',
      point: { x: 0, y: 0 },
    });
    expect(getBoardKeyAction('ArrowRight', { x: 18, y: 18 })).toEqual({
      type: 'move',
      point: { x: 18, y: 18 },
    });
  });

  it('jumps to row ends with Home and End', () => {
    expect(getBoardKeyAction('Home', center)).toEqual({
      type: 'move',
      point: { x: 0, y: 9 },
    });
    expect(getBoardKeyAction('End', center)).toEqual({
      type: 'move',
      point: { x: 18, y: 9 },
    });
  });

  it('places with Enter or Space, leaves with Escape, ignores others', () => {
    expect(getBoardKeyAction('Enter', center)).toEqual({ type: 'place' });
    expect(getBoardKeyAction(' ', center)).toEqual({ type: 'place' });
    expect(getBoardKeyAction('Escape', center)).toEqual({ type: 'leave' });
    expect(getBoardKeyAction('a', center)).toBeNull();
    expect(getBoardKeyAction('Tab', center)).toBeNull();
  });
});
