/** Área lógica; el CSS escala el canvas. */
export const WIDTH = 800;
export const HEIGHT = 600;

export const COLS = 10;
export const ROWS = 20;
export const CELL = 28;

/** Esquina superior izquierda del tablero. */
export const BOARD = { x: 260, y: 20 } as const;

/** Centro horizontal de cada lateral. */
export const LINES_X = 130;
export const NEXT_X = 670;
/** Lado del recuadro de SIGUIENTE, en celdas. */
export const NEXT_CELLS = 4;

export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

/** Paleta de app/globals.css, fija aquí porque el canvas no resuelve variables CSS. */
export const PIECE_COLORS: Record<PieceType, string> = {
  I: "#00f5ff",
  O: "#f5ff00",
  T: "#b48aff",
  S: "#00ff88",
  Z: "#ff006e",
  J: "#4d8bff",
  L: "#ff9a4a",
};

export const COLORS = {
  background: "#000000",
  grid: "#12121c",
  frame: "#24505a",
  label: "#6f8a99",
  lines: "#d8f6ff",
  gameOver: "#4a5a70",
} as const;

export const GHOST_ALPHA = 0.2;

/** Tiempos en milisegundos. */
export const MAX_DT = 50;
export const GAME_OVER_DELAY = 1200;
export const MOVE_DELAY = 170;
export const MOVE_REPEAT = 50;
export const SOFT_DROP_REPEAT = 50;

/** Puntos por líneas completadas a la vez; se multiplican por el nivel. */
export const LINE_POINTS = [0, 100, 300, 500, 800] as const;
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

export const levelForLines = (lines: number) => Math.floor(lines / 10) + 1;

/** Milisegundos por fila: 1000 en el nivel 1, 100 en el 11 y 20 desde el 27. */
export const dropInterval = (level: number) =>
  level <= 11 ? 1000 - (level - 1) * 90 : Math.max(20, 100 - (level - 11) * 5);
