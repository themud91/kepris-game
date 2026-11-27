export const COLS = 10;
export const ROWS = 20;

export class Board {
  #grid;

  constructor() {
    this.reset();
  }

  get grid() {
    return this.#grid;
  }

  reset() {
    this.#grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  // Valida limites y choques. Las celdas sobre el borde superior (y < 0) se aceptan
  isValid(piece) {
    return piece.cells().every(({ x, y }) => {
      if (x < 0 || x >= COLS || y >= ROWS) return false;
      return y < 0 || this.#grid[y][x] === null;
    });
  }

  // Fija la pieza guardando su color en cada celda que ocupa
  lock(piece) {
    for (const { x, y } of piece.cells()) {
      if (y >= 0) this.#grid[y][x] = piece.color;
    }
  }

  // Quita las filas completas, agrega filas vacias arriba y devuelve cuantas quito
  clearLines() {
    const remaining = this.#grid.filter((row) => row.some((cell) => cell === null));
    const cleared = ROWS - remaining.length;
    const empty = Array.from({ length: cleared }, () => Array(COLS).fill(null));
    this.#grid = [...empty, ...remaining];
    return cleared;
  }
}
