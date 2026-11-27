# Kepris, analisis del codigo

Documento para preparar el code review. Explica la arquitectura, cada archivo, las decisiones y su justificacion, y las preguntas probables.

## 1. Vision general

Tetris propio en JavaScript vanilla, clases ES6 y modulos ES, sobre Canvas 2D. Sin frameworks, sin dependencias, sin build. Se despliega como sitio estatico en GitHub Pages.

Diseno de arriba hacia abajo. El padre es `Game` (orquesta), los hijos son `Board` (el tablero), `Piece` (la pieza) y `Renderer` (el dibujo). `lang.js` solo guarda textos.

```
index.html
  carga js/game.js (type="module")
    game.js   importa Board, Piece, Renderer, lang
    board.js  exporta COLS, ROWS, Board
    piece.js  exporta SHAPES, COLORS, TYPES, Piece  (importa COLS de board.js)
    renderer.js, lang.js
```

Regla de dependencias. `Board` y `Piece` no saben nada del canvas ni del DOM, son logica pura. Solo `Renderer` dibuja y solo `Game` toca el DOM y el teclado. Por eso la logica se probo en Node sin navegador.

## 2. `piece.js`

- `SHAPES`: cada tetromino es una matriz cuadrada de 0 y 1 (4x4 para I, 2x2 para O, 3x3 para el resto). Matriz cuadrada porque permite rotar con una formula unica.
- `Piece.rotate()`: giro horario. La celda `[r][c]` de la nueva matriz sale de `[n-1-c][r]` de la vieja. Se verifico que 4 giros devuelven la forma original en los 7 tipos.
- `Piece.cells()`: devuelve las coordenadas absolutas solo de las celdas ocupadas. Evita repetir en `Board` y `Renderer` el doble bucle sobre la matriz.
- `clone()`: copia profunda de la forma. Se usa para probar giros y para la pieza fantasma sin tocar la real.
- Aparece centrada: `x = floor((COLS - ancho) / 2)`, `y = 0`.

## 3. `board.js`

- Grilla 10x20 en un campo privado `#grid`, filas de `null` o del color de la celda fijada. Guardar el color simplifica el dibujo: no hace falta saber de que pieza vino cada celda.
- `isValid(piece)`: falso si alguna celda sale por izquierda, derecha o abajo, o choca con una fijada. Las celdas con `y < 0` se aceptan, para que una pieza pueda existir parcialmente sobre el borde al aparecer o girar.
- `lock(piece)`: copia el color de la pieza a la grilla.
- `clearLines()`: filtra las filas que aun tienen algun `null`, cuenta cuantas faltan y agrega filas vacias arriba. Es un solo paso, sin bajar fila por fila. Devuelve el numero de lineas borradas, que `Game` usa para el puntaje.

## 4. `renderer.js`

Solo dibuja. Recibe tablero, pieza, fantasma, siguiente y mensaje. Dibuja cuadricula, celdas fijadas, fantasma (solo contorno con transparencia), pieza actual, vista previa centrada y un velo con texto para los estados. Esta separado para que cambiar el aspecto no toque la logica y para que `Board` y `Piece` queden puros.

## 5. `game.js`

- **Estados**: `start`, `playing`, `paused`, `over`.
- **Bucle**: `requestAnimationFrame`. Acumula el tiempo entre cuadros (`#accumulator`) y baja la pieza cuando supera el intervalo. El dibujo ocurre en cada cuadro, la caida solo cada intervalo. Asi la velocidad no depende de la tasa de refresco del monitor.
- **Velocidad**: `max(100, 800 - (nivel - 1) * 70)` ms. Nivel = `1 + floor(lineas / 10)`.
- **7-bag**: se llena la bolsa con los 7 tipos, se mezcla con Fisher-Yates y se saca de a una. Garantiza que ningun tipo falte mas de 12 piezas seguidas, a diferencia de un aleatorio puro.
- **Puntaje**: `[0, 100, 300, 500, 800][lineas] * nivel`, mas 1 por celda en caida suave y 2 por celda en caida dura.
- **Rotacion con kicks**: se gira una copia y se prueban desplazamientos horizontales `[0, -1, 1, -2, 2]`. Si ninguno es valido, se rechaza el giro. Es un sistema simple, no el SRS oficial.
- **Fantasma**: copia de la pieza que baja hasta chocar.
- **Entrada**: teclado (flechas, X, espacio, P, Enter) y botones tactiles. Izquierda, derecha y abajo se repiten con `setInterval` mientras el dedo esta apoyado. Tocar el tablero inicia, reinicia o reanuda.
- **Pausa automatica** al perder el foco la pestana (`visibilitychange`).
- **Persistencia**: record e idioma en `localStorage`, con `try/catch` por si el almacenamiento no esta disponible.
- **Idioma**: elementos con `data-i18n`, mismo patron que PortfolioSite. Los textos viven en `lang.js` como objeto JS.

## 6. Decisiones y justificacion

| Decision | Justificacion |
|---|---|
| Vanilla, sin framework | Es un juego de canvas 2D, un framework no aporta. Muestra dominio del lenguaje base. |
| Modulos ES | Separa responsabilidades en archivos. Funciona en GitHub Pages. En local exige servidor. |
| Clases con campos privados (`#`) | Encapsulan el estado, mismo enfoque que Pac-Monk. |
| `Board` y `Piece` sin DOM | Se prueban en Node, sin navegador. |
| `Renderer` aparte | Una clase, una responsabilidad. |
| 7-bag | Reparto justo de piezas, es el estandar moderno. |
| Kicks simples en vez de SRS | Alcance acotado, suficiente para jugar bien. SRS queda como mejora. |
| Textos en `lang.js` y no en JSON | `fetch` de JSON falla desde `file://` y agrega una peticion. Mismo criterio que Pac-Monk. |
| Sin lock delay | Simplicidad. La pieza se fija al tocar el fondo. |

## 7. Pruebas realizadas

- Node, 25 comprobaciones sobre `Board` y `Piece` (giros, limites, choques, borrado de lineas, clon). Todas pasan.
- Edge headless con teclado simulado: inicio, movimiento, rotacion, caida dura, pausa, game over, record guardado, cambio de idioma. Sin errores de consola.
- No probado en un telefono real. Los botones tactiles quedan por verificar en un movil.

## 8. Preguntas probables y respuestas

- **Por que `rotate()` usa la formula `[n-1-c][r]`?** Es la transpuesta con las filas invertidas, que equivale a un giro de 90 grados horario en una matriz cuadrada.
- **Por que el bucle acumula tiempo?** Para que la caida dependa del reloj y no de los cuadros por segundo.
- **Que pasa si una pieza aparece sobre otra?** `#spawn()` comprueba `isValid` y llama a `#gameOver()`.
- **Como evita rotar atravesando una pared?** Gira una copia y solo la acepta si `isValid`, probando kicks.
- **Que mejoraria?** SRS oficial, retencion de pieza (hold), lock delay, sonido, tabla de records, TypeScript.
- **Que limitaciones tiene?** Kicks no estandar, sin hold, probado solo con navegador de escritorio.
