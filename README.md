# Kepris

A Tetris clone written from scratch in vanilla JavaScript (ES6 classes and ES modules) on a 2D canvas. No frameworks, no build step.

## Features

- 7 tetrominoes with the 7-bag randomizer
- Ghost piece, next piece preview, hard and soft drop
- Rotation with simple wall kicks
- Score by lines, level and speed progression, best score saved in the browser
- French, English and Spanish interface
- Keyboard and touch controls

## Controls

- Arrows: move, soft drop
- Up or X: rotate
- Space: hard drop
- P: pause
- Enter: start or restart

## Structure

- `index.html`: main page
- `css/style.css`: styles
- `js/game.js`: game loop, states, input, scoring
- `js/board.js`: grid, collisions, line clearing
- `js/piece.js`: tetromino shapes, movement, rotation
- `js/renderer.js`: canvas drawing
- `js/lang.js`: FR/EN/ES text

## Run locally

ES modules need a server, opening the file directly will not work:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

---

(c) 2026 Guillermo Perez
