// Kepris (c) 2026 Guillermo Perez
import { Board } from "./board.js";
import { Piece, TYPES } from "./piece.js";
import { Renderer } from "./renderer.js";
import { TEXTS, DEFAULT_LANG } from "./lang.js";

const STATE = { START: "start", PLAYING: "playing", PAUSED: "paused", OVER: "over" };
const LINE_POINTS = [0, 100, 300, 500, 800];
const KEY_LANG = "kepris-lang";
const KEY_BEST = "kepris-best";
const KICKS = [0, -1, 1, -2, 2];
const REPEAT_MS = 110;

// Lee y escribe en localStorage sin romper si no esta disponible
function readStorage(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // sin almacenamiento: se sigue en memoria
  }
}

class Game {
  #board = new Board();
  #renderer;
  #state = STATE.START;
  #piece = null;
  #next = null;
  #bag = [];
  #score = 0;
  #level = 1;
  #lines = 0;
  #best = 0;
  #lang = DEFAULT_LANG;
  #accumulator = 0;
  #lastTime = 0;
  #holdTimer = null;

  constructor() {
    this.#renderer = new Renderer(document.getElementById("board"), document.getElementById("next"));
    this.#best = Number(readStorage(KEY_BEST, 0)) || 0;
    const savedLang = readStorage(KEY_LANG, DEFAULT_LANG);
    this.#lang = TEXTS[savedLang] ? savedLang : DEFAULT_LANG;
  }

  start() {
    this.#bindKeyboard();
    this.#bindTouch();
    this.#bindLang();
    this.#applyLang();
    this.#updateHud();
    requestAnimationFrame((time) => this.#loop(time));
  }

  // Bucle principal: acumula el tiempo y baja la pieza cuando se cumple el intervalo
  #loop(time) {
    const delta = time - this.#lastTime;
    this.#lastTime = time;

    if (this.#state === STATE.PLAYING) {
      this.#accumulator += delta;
      if (this.#accumulator >= this.#interval()) {
        this.#accumulator = 0;
        this.#stepDown();
      }
    }

    this.#renderer.draw(this.#board, this.#piece, this.#ghost(), this.#next, this.#message());
    requestAnimationFrame((t) => this.#loop(t));
  }

  #interval() {
    return Math.max(100, 800 - (this.#level - 1) * 70);
  }

  // Bolsa 7-bag: cada ronda entrega los 7 tipos mezclados antes de repetir
  #nextFromBag() {
    if (this.#bag.length === 0) {
      this.#bag = [...TYPES];
      for (let i = this.#bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.#bag[i], this.#bag[j]] = [this.#bag[j], this.#bag[i]];
      }
    }
    return new Piece(this.#bag.pop());
  }

  #newGame() {
    this.#board.reset();
    this.#bag = [];
    this.#score = 0;
    this.#level = 1;
    this.#lines = 0;
    this.#accumulator = 0;
    this.#next = this.#nextFromBag();
    this.#spawn();
    this.#state = STATE.PLAYING;
    this.#updateHud();
  }

  #spawn() {
    this.#piece = this.#next;
    this.#next = this.#nextFromBag();
    if (!this.#board.isValid(this.#piece)) this.#gameOver();
  }

  #gameOver() {
    this.#state = STATE.OVER;
    if (this.#score > this.#best) {
      this.#best = this.#score;
      writeStorage(KEY_BEST, this.#best);
    }
    this.#updateHud();
  }

  // Intenta bajar una fila. Si no puede, fija la pieza. Devuelve true si bajo
  #stepDown() {
    this.#piece.move(0, 1);
    if (this.#board.isValid(this.#piece)) return true;
    this.#piece.move(0, -1);
    this.#lockPiece();
    return false;
  }

  #lockPiece() {
    this.#board.lock(this.#piece);
    const cleared = this.#board.clearLines();
    this.#score += LINE_POINTS[cleared] * this.#level;
    this.#lines += cleared;
    this.#level = 1 + Math.floor(this.#lines / 10);
    this.#spawn();
    this.#updateHud();
  }

  #move(dx) {
    this.#piece.move(dx, 0);
    if (!this.#board.isValid(this.#piece)) this.#piece.move(-dx, 0);
  }

  #softDrop() {
    if (this.#stepDown()) {
      this.#score += 1;
      this.#accumulator = 0;
      this.#updateHud();
    }
  }

  #hardDrop() {
    let rows = 0;
    while (this.#stepDownNoLock()) rows++;
    this.#score += rows * 2;
    this.#lockPiece();
  }

  #stepDownNoLock() {
    this.#piece.move(0, 1);
    if (this.#board.isValid(this.#piece)) return true;
    this.#piece.move(0, -1);
    return false;
  }

  // Gira una copia y prueba desplazamientos laterales cortos (wall kicks) antes de rechazar
  #rotate() {
    const test = this.#piece.clone();
    test.rotate();
    for (const dx of KICKS) {
      test.x = this.#piece.x + dx;
      if (this.#board.isValid(test)) {
        this.#piece = test;
        return;
      }
    }
  }

  // Pieza fantasma: copia que cae hasta donde chocaria
  #ghost() {
    if (this.#state !== STATE.PLAYING || !this.#piece) return null;
    const ghost = this.#piece.clone();
    do {
      ghost.move(0, 1);
    } while (this.#board.isValid(ghost));
    ghost.move(0, -1);
    return ghost;
  }

  #message() {
    const t = TEXTS[this.#lang];
    if (this.#state === STATE.START) return ["KEPRIS", t.pressStart];
    if (this.#state === STATE.PAUSED) return [t.paused, t.resume];
    if (this.#state === STATE.OVER) return [t.gameOver, t.pressStart];
    return null;
  }

  #togglePause() {
    if (this.#state === STATE.PLAYING) this.#state = STATE.PAUSED;
    else if (this.#state === STATE.PAUSED) this.#state = STATE.PLAYING;
  }

  // Enter o toque: inicia, reinicia o reanuda segun el estado
  #primaryAction() {
    if (this.#state === STATE.PLAYING) return;
    if (this.#state === STATE.PAUSED) this.#togglePause();
    else this.#newGame();
  }

  #act(action) {
    if (this.#state !== STATE.PLAYING) return;
    if (action === "left") this.#move(-1);
    else if (action === "right") this.#move(1);
    else if (action === "down") this.#softDrop();
    else if (action === "rotate") this.#rotate();
    else if (action === "drop") this.#hardDrop();
  }

  #bindKeyboard() {
    const keys = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowDown: "down",
      ArrowUp: "rotate",
      x: "rotate",
      " ": "drop",
    };

    document.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        this.#primaryAction();
      } else if (event.key === "p" || event.key === "P") {
        this.#togglePause();
      } else if (keys[event.key]) {
        event.preventDefault();
        this.#act(keys[event.key]);
      }
    });

    // Pausa automatica si la pestana pierde el foco
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.#state === STATE.PLAYING) this.#state = STATE.PAUSED;
    });
  }

  #bindTouch() {
    const stopHold = () => {
      clearInterval(this.#holdTimer);
      this.#holdTimer = null;
    };

    document.querySelectorAll("#touch-controls button").forEach((button) => {
      const action = button.dataset.action;
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        if (action === "pause") {
          this.#togglePause();
          return;
        }
        this.#act(action);
        if (["left", "right", "down"].includes(action)) {
          stopHold();
          this.#holdTimer = setInterval(() => this.#act(action), REPEAT_MS);
        }
      });
      button.addEventListener("pointerup", stopHold);
      button.addEventListener("pointerleave", stopHold);
      button.addEventListener("pointercancel", stopHold);
    });

    // Tocar el tablero inicia, reinicia o reanuda
    document.getElementById("board").addEventListener("pointerdown", () => this.#primaryAction());
  }

  #bindLang() {
    const select = document.getElementById("lang");
    select.value = this.#lang;
    select.addEventListener("change", () => {
      this.#lang = select.value;
      writeStorage(KEY_LANG, this.#lang);
      this.#applyLang();
    });
  }

  #applyLang() {
    document.documentElement.lang = this.#lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = TEXTS[this.#lang][el.dataset.i18n];
    });
  }

  #updateHud() {
    document.getElementById("score").textContent = this.#score;
    document.getElementById("level").textContent = this.#level;
    document.getElementById("lines").textContent = this.#lines;
    document.getElementById("best").textContent = Math.max(this.#best, this.#score);
  }
}

new Game().start();
