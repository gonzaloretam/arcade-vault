/** Área lógica; el CSS escala el canvas. */
export const WIDTH = 800;
export const HEIGHT = 600;

export const CELL = 40;
export const COLS = 18;
export const ROWS = 13;
/** Esquina superior izquierda del tablero. */
export const BOARD = { x: 40, y: 56 } as const;
export const BATTERY_BAR = { x: 40, y: 24, width: 720, height: 14 } as const;

export const START = { col: 8, row: 12 } as const;
/** Desde esta fila se entrega. */
export const DELIVERY_ROW = 1;
/** Ancho del robot para choques, en columnas. */
export const BODY_WIDTH = 26 / CELL;
/** Ancho de un muelle, en columnas. */
export const DOCK_WIDTH = 2;

/* ---------- Tiempos, en segundos ---------- */

export const MAX_DT = 0.05;
/** Avance máximo de un objeto por subpaso, en píxeles. */
export const MAX_ADVANCE = 8;

export const STEP_LOADED = 0.14;
export const STEP_EMPTY = 0.1;

export const LOST_DELAY = 0.8;
export const SHIFT_DELAY = 1.2;
export const GAME_OVER_DELAY = 1.2;

/** Ciclo de una plataforma intermitente; el aviso es el final de `on`. */
export const BLINK = { on: 3.2, off: 1.2, warning: 0.6 } as const;

/* ---------- Reglas ---------- */

export const INITIAL_LIVES = 3;
export const DELIVERIES_PER_SHIFT = 4;

export const DELIVERY_RECHARGE = 15;
export const STATION_RECHARGE = 10;

export const POINTS = {
  delivery: 100,
  batterySecond: 5,
  pickup: 20,
  shift: 300,
} as const;

/** Batería máxima del turno, en segundos: 40, 38, 36… hasta 24. */
export const maxBattery = (shift: number) => Math.max(24, 40 - 2 * (shift - 1));

/** Multiplicador de vehículos y plataformas; las cintas no aceleran. */
export const trafficFactor = (shift: number) => 1 + 0.1 * (shift - 1);

/* ---------- Colores ---------- */

/** Fijos: el canvas no resuelve variables CSS. */
export const COLORS = {
  background: "#000000",
  floor: "#1b1b2e",
  lane: "#12121c",
  laneStripes: "#5a4a1a",
  pit: "#05050c",
  pitGrid: "#1d1740",
  belt: "#23303a",
  beltArrows: "#4a5a70",
  dockOff: "#2a2a40",
  dockOn: "#f5ff00",
  robot: "#ff7a59",
  visor: "#d8f6ff",
  tracks: "#4a5a70",
  broken: "#6f8a99",
  package: "#c99a5b",
  packageTape: "#f5e6c8",
  cart: "#00f5ff",
  forklift: "#ffd700",
  train: "#ff006e",
  platform: "#8b6bff",
  blinkingPlatform: "#00ff88",
  stationReady: "#00ff88",
  stationUsed: "#4a5a70",
  batteryHigh: "#00ff88",
  batteryMedium: "#f5ff00",
  batteryLow: "#ff006e",
} as const;
