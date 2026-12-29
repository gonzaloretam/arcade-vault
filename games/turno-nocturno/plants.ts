import { BLINK, CELL, trafficFactor } from "./constants";

/** Hacia la derecha o hacia la izquierda. */
export type Sense = 1 | -1;
export type Vehicle = "cart" | "forklift" | "train";

/** Objetos que recorren el circuito de una fila. `speed` en px/s, en el turno 1. */
type Traffic = { starts: readonly number[]; sense: Sense; speed: number };

export type LaneRow = Traffic & { type: "lane"; vehicle: Vehicle };
export type PitRow = Traffic & {
  type: "pit";
  width: number;
  blinking: boolean;
};
export type BeltRow = { type: "belt"; sense: Sense; speed: number };
export type Row =
  LaneRow | PitRow | BeltRow | { type: "docks" | "floor" | "shelf" };

export type Plant = {
  /** De la fila 0 a la 12. */
  rows: readonly Row[];
  /** Columna izquierda de cada muelle. */
  docks: readonly number[];
  station: { col: number; row: number };
};

/** Columnas del circuito, que empieza `CIRCUIT_MARGIN` columnas antes del tablero. */
const CIRCUIT = 24;
const CIRCUIT_MARGIN = 4;

/** En columnas. */
export const VEHICLE_WIDTH: Record<Vehicle, number> = {
  cart: 1,
  forklift: 2,
  train: 4,
};

const docks: Row = { type: "docks" };
const floor: Row = { type: "floor" };
const shelf: Row = { type: "shelf" };

const lane = (
  vehicle: Vehicle,
  starts: readonly number[],
  sense: Sense,
  speed: number,
): Row => ({ type: "lane", vehicle, starts, sense, speed });

const pit = (
  kind: "stable" | "blinking",
  width: number,
  starts: readonly number[],
  sense: Sense,
  speed: number,
): Row => ({
  type: "pit",
  width,
  blinking: kind === "blinking",
  starts,
  sense,
  speed,
});

const belt = (sense: Sense, speed: number): Row => ({
  type: "belt",
  sense,
  speed,
});

const RECEPTION: Plant = {
  docks: [2, 8, 14],
  station: { col: 4, row: 7 },
  rows: [
    docks,
    floor,
    lane("forklift", [0, 8, 16], -1, 95),
    lane("cart", [0, 5, 12, 17], 1, 130),
    belt(1, 50),
    pit("stable", 4, [0, 8, 16], -1, 70),
    pit("blinking", 3, [0, 6, 12, 18], 1, 85),
    floor,
    lane("train", [0, 12], 1, 110),
    belt(-1, 60),
    lane("cart", [0, 4, 11, 15, 20], -1, 100),
    lane("forklift", [0, 7, 15], 1, 80),
    shelf,
  ],
};

const COLD_ROOM: Plant = {
  docks: [0, 6, 15],
  station: { col: 13, row: 4 },
  rows: [
    docks,
    floor,
    pit("blinking", 3, [0, 6, 12, 18], -1, 75),
    pit("stable", 3, [0, 7, 15], 1, 95),
    floor,
    lane("cart", [0, 3, 12, 15], 1, 170),
    belt(-1, 70),
    lane("train", [0, 13], -1, 120),
    floor,
    pit("stable", 4, [0, 9, 17], 1, 60),
    lane("forklift", [0, 6, 12, 18], -1, 90),
    belt(1, 45),
    shelf,
  ],
};

const DISPATCH: Plant = {
  docks: [4, 10, 16],
  station: { col: 1, row: 6 },
  rows: [
    docks,
    floor,
    lane("train", [0, 9, 17], 1, 90),
    pit("stable", 3, [0, 6, 13, 18], -1, 110),
    belt(1, 80),
    pit("blinking", 4, [0, 8, 16], -1, 65),
    floor,
    lane("cart", [0, 2, 10, 12, 19], -1, 140),
    lane("forklift", [0, 9, 16], 1, 115),
    belt(-1, 55),
    pit("stable", 4, [0, 8, 16], 1, 75),
    lane("cart", [0, 6, 13, 18], -1, 125),
    shelf,
  ],
};

const PLANTS = [RECEPTION, COLD_ROOM, DISPATCH] as const;

export const plantForShift = (shift: number): Plant =>
  PLANTS[(shift - 1) % PLANTS.length];

const mod = (value: number, size: number) => ((value % size) + size) % size;

/** Velocidad de la fila en px/s, sin signo; 0 si no se mueve. */
export function rowSpeed(row: Row, shift: number): number {
  switch (row.type) {
    case "lane":
    case "pit":
      return row.speed * trafficFactor(shift);
    case "belt":
      return row.speed;
    default:
      return 0;
  }
}

/** Borde izquierdo de cada objeto, en columnas del tablero, a los `elapsed` segundos. */
export function objectColumns(
  row: LaneRow | PitRow,
  shift: number,
  elapsed: number,
): number[] {
  const travelled = (row.sense * rowSpeed(row, shift) * elapsed) / CELL;
  return row.starts.map(
    (start) => mod(start + travelled, CIRCUIT) - CIRCUIT_MARGIN,
  );
}

export type PlatformState = "on" | "warning" | "off";

/** Estado de la plataforma `index` de la fila. En aviso todavía sostiene. */
export function platformState(
  row: PitRow,
  index: number,
  elapsed: number,
): PlatformState {
  if (!row.blinking) return "on";
  const cycle = BLINK.on + BLINK.off;
  const phase = mod(elapsed + (index * cycle) / row.starts.length, cycle);
  if (phase >= BLINK.on) return "off";
  return phase >= BLINK.on - BLINK.warning ? "warning" : "on";
}
