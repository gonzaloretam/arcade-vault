import { COLS, type PieceType } from "./constants";

/** Matriz cuadrada; true es una celda ocupada. */
export type Shape = readonly (readonly boolean[])[];

export type Piece = { type: PieceType; shape: Shape; x: number; y: number };

const parse = (...rows: string[]): Shape =>
  rows.map((row) => [...row].map((cell) => cell === "#"));

export const SHAPES: Record<PieceType, Shape> = {
  I: parse("....", "####", "....", "...."),
  O: parse("##", "##"),
  T: parse(".#.", "###", "..."),
  S: parse(".##", "##.", "..."),
  Z: parse("##.", ".##", "..."),
  J: parse("#..", "###", "..."),
  L: parse("..#", "###", "..."),
};

export function createPiece(type: PieceType): Piece {
  const shape = SHAPES[type];
  return {
    type,
    shape,
    x: Math.floor(COLS / 2) - Math.floor(shape.length / 2),
    y: 0,
  };
}

/** Giro horario. */
export const rotate = (shape: Shape): Shape =>
  shape.map((_, r) => shape.map((_, c) => shape[shape.length - 1 - c][r]));

/** Celdas ocupadas, relativas a la esquina de la matriz. */
export function cellsOf(shape: Shape): { col: number; row: number }[] {
  return shape.flatMap((cells, row) =>
    cells.flatMap((filled, col) => (filled ? [{ col, row }] : [])),
  );
}

/** Una pieza de cada tipo, mezcladas con Fisher-Yates. */
export function shuffledBag(): PieceType[] {
  const bag = Object.keys(SHAPES) as PieceType[];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}
