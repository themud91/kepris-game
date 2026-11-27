const CELL = 30;
const NEXT_CELL = 24;
const GRID_COLOR = "rgba(255, 255, 255, 0.05)";

// Solo dibuja. No decide nada del juego
export class Renderer {
  #ctx;
  #nextCtx;
  #nextCanvas;
  #canvas;

  constructor(boardCanvas, nextCanvas) {
    this.#canvas = boardCanvas;
    this.#ctx = boardCanvas.getContext("2d");
    this.#nextCanvas = nextCanvas;
    this.#nextCtx = nextCanvas.getContext("2d");
  }

  draw(board, piece, ghost, next, message) {
    this.#ctx.clearRect(0, 0, this.#canvas.width, this.#canvas.height);
    this.#drawGrid();
    this.#drawLocked(board);
    if (ghost) this.#drawPiece(ghost, true);
    if (piece) this.#drawPiece(piece, false);
    this.#drawNext(next);
    if (message) this.#drawMessage(message);
  }

  #drawGrid() {
    const ctx = this.#ctx;
    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    for (let x = 1; x < 10; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, this.#canvas.height);
      ctx.stroke();
    }
    for (let y = 1; y < 20; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(this.#canvas.width, y * CELL);
      ctx.stroke();
    }
  }

  #drawLocked(board) {
    board.grid.forEach((row, y) => {
      row.forEach((color, x) => {
        if (color) this.#drawCell(this.#ctx, x * CELL, y * CELL, CELL, color, false);
      });
    });
  }

  #drawPiece(piece, isGhost) {
    for (const { x, y } of piece.cells()) {
      if (y >= 0) this.#drawCell(this.#ctx, x * CELL, y * CELL, CELL, piece.color, isGhost);
    }
  }

  #drawNext(next) {
    const ctx = this.#nextCtx;
    ctx.clearRect(0, 0, this.#nextCanvas.width, this.#nextCanvas.height);
    if (!next) return;

    const cells = next.cells().map(({ x, y }) => ({ x: x - next.x, y: y - next.y }));
    const minX = Math.min(...cells.map((c) => c.x));
    const maxX = Math.max(...cells.map((c) => c.x));
    const minY = Math.min(...cells.map((c) => c.y));
    const maxY = Math.max(...cells.map((c) => c.y));
    const offsetX = (this.#nextCanvas.width - (maxX - minX + 1) * NEXT_CELL) / 2;
    const offsetY = (this.#nextCanvas.height - (maxY - minY + 1) * NEXT_CELL) / 2;

    for (const { x, y } of cells) {
      this.#drawCell(ctx, offsetX + (x - minX) * NEXT_CELL, offsetY + (y - minY) * NEXT_CELL, NEXT_CELL, next.color, false);
    }
  }

  #drawCell(ctx, px, py, size, color, isGhost) {
    if (isGhost) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, size - 4, size - 4);
      ctx.globalAlpha = 1;
      return;
    }
    ctx.fillStyle = color;
    ctx.fillRect(px + 1, py + 1, size - 2, size - 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(px + 1, py + 1, size - 2, 4);
  }

  // Velo oscuro con texto centrado. La primera linea es el titulo, las demas son secundarias
  #drawMessage(lines) {
    const ctx = this.#ctx;
    const { width, height } = this.#canvas;
    ctx.fillStyle = "rgba(10, 4, 20, 0.75)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ece4f7";
    lines.forEach((line, i) => {
      ctx.font = i === 0 ? "bold 28px 'Courier New', monospace" : "14px 'Courier New', monospace";
      ctx.fillText(line, width / 2, height / 2 + i * 32);
    });
  }
}
