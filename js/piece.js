import { COLS } from "./board.js";

// Formas de los 7 tetrominos en matrices cuadradas
export const SHAPES = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
};

export const COLORS = {
  I: "#4dd0e1",
  O: "#ffd54f",
  T: "#ba68c8",
  S: "#81c784",
  Z: "#e57373",
  J: "#64b5f6",
  L: "#ffb74d",
};

export const TYPES = Object.keys(SHAPES);

export class Piece {
  constructor(type) {
    this.type = type;
    this.shape = SHAPES[type].map((row) => [...row]);
    this.color = COLORS[type];
    this.x = Math.floor((COLS - this.shape.length) / 2);
    this.y = 0;
  }

  move(dx, dy) {
    this.x += dx;
    this.y += dy;
  }

  // Giro horario: la fila r de la nueva matriz sale de la columna r de la vieja, leida de abajo hacia arriba
  rotate() {
    const n = this.shape.length;
    this.shape = this.shape.map((row, r) => row.map((_, c) => this.shape[n - 1 - c][r]));
  }

  clone() {
    const copy = new Piece(this.type);
    copy.shape = this.shape.map((row) => [...row]);
    copy.x = this.x;
    copy.y = this.y;
    return copy;
  }

  // Recorre solo las celdas ocupadas, entrega sus coordenadas absolutas en el tablero
  cells() {
    const result = [];
    this.shape.forEach((row, r) => {
      row.forEach((filled, c) => {
        if (filled) result.push({ x: this.x + c, y: this.y + r });
      });
    });
    return result;
  }
}
