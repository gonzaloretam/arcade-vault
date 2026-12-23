/** Área lógica; el CSS escala el canvas. */
export const WIDTH = 800;
export const HEIGHT = 600;

export const COLS = 20;
export const ROWS = 15;
export const CELL = 36;

/** Esquina superior izquierda del tablero. */
export const BOARD = { x: 40, y: 30 } as const;

export type Cell = { col: number; row: number };

/** De la cabeza a la cola. */
export const INITIAL_SNAKE: readonly Readonly<Cell>[] = [
  { col: 4, row: 7 },
  { col: 3, row: 7 },
  { col: 2, row: 7 },
];

/** Giros que se guardan entre un paso y el siguiente. */
export const MAX_TURNS = 2;

/** Paleta de app/globals.css, fija aquí porque el canvas no resuelve variables CSS. */
export const COLORS = {
  background: "#000000",
  grid: "#12121c",
  frame: "#24505a",
  body: "#00f5ff",
  head: "#d8f6ff",
  eyes: "#0a0a0f",
  crashed: "#4a5a70",
} as const;

/** Tiempos en milisegundos. */
export const MAX_DT = 50;
export const GAME_OVER_DELAY = 1200;

/**
 * Se multiplican por el nivel. Cambiar los puntos, el tablero o las frutas por
 * nivel cambia la puntuación máxima: hay que actualizar `max_score` en `games`.
 */
export const FRUIT_POINTS = 10;
export const FRUITS_PER_LEVEL = 5;

export const levelForFruits = (fruits: number) =>
  Math.floor(fruits / FRUITS_PER_LEVEL) + 1;

/** Milisegundos por celda: 150 en el nivel 1 y 70 desde el 17. */
export const stepInterval = (level: number) =>
  Math.max(70, 150 - (level - 1) * 5);
