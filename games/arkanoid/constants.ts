/** Área lógica; el CSS escala el canvas. */
export const WIDTH = 800;
export const HEIGHT = 600;

/** Paleta de app/globals.css, fija aquí porque el canvas no resuelve variables CSS. */
export const BLOCK_COLORS = {
  red: "#ff006e",
  yellow: "#f5ff00",
  cyan: "#00f5ff",
  violet: "#b48aff",
  orange: "#ff9a4a",
  green: "#00ff88",
  gray: "#d8e4ee",
} as const;

export type BlockColor = keyof typeof BLOCK_COLORS;

export const COLORS = {
  background: "#000000",
  edge: "#24505a",
  paddle: "#d8f6ff",
  paddleTip: "#ff006e",
  ball: "#d8f6ff",
} as const;

export const PADDLE = {
  width: 81,
  height: 14,
  y: 560,
  tip: 14,
  /** px/s en el nivel 1, con teclado. */
  speed: 400,
  /** Margen bajo la paleta en el que la pelota todavía rebota. */
  catchMargin: 8,
  /** Desde la vertical, con un golpe en el borde. */
  maxAngle: Math.PI / 3,
} as const;

export const BALL_SIZE = 16;

/** Dirección del saque; su módulo es la velocidad en el nivel 1, en px/s. */
const LAUNCH = { x: 200, y: -300 } as const;
export const BALL_SPEED = Math.hypot(LAUNCH.x, LAUNCH.y);
export const LAUNCH_DIRECTION = {
  x: LAUNCH.x / BALL_SPEED,
  y: LAUNCH.y / BALL_SPEED,
} as const;

/** Avance máximo entre comprobaciones de choque, en px. */
export const MAX_STEP = 8;

export const BLOCK = { width: 64, height: 24, margin: 2 } as const;
/** Esquina superior izquierda de la cuadrícula de bloques. */
export const BLOCKS_ORIGIN = { x: 80, y: 80 } as const;

export const INITIAL_LIVES = 3;
/** Por bloque; se multiplican por el nivel. */
export const BLOCK_POINTS = 10;

/** Tiempos en segundos. */
export const MAX_DT = 0.05;
export const BREAK_DURATION = 0.15;
export const GAME_OVER_DELAY = 1.2;

/** Opacidad del negro sobre la escena al terminar. */
export const GAME_OVER_DIM = 0.6;

const LEVEL_SPEEDS = [1, 1.1, 1.21, 1.33, 1.46];
const SPEED_GROWTH = 1.05;

/** Multiplicador de velocidad: tabla hasta el nivel 5 y +5 % por nivel después. */
export const speedForLevel = (level: number) =>
  LEVEL_SPEEDS[level - 1] ??
  LEVEL_SPEEDS[LEVEL_SPEEDS.length - 1] *
    SPEED_GROWTH ** (level - LEVEL_SPEEDS.length);
