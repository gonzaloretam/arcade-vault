import { BLOCK, BLOCKS_ORIGIN, type BlockColor } from "./constants";

export type Block = { x: number; y: number; color: BlockColor };

type Pattern = {
  /** "#" es un bloque y "." un hueco. */
  rows: string[];
  colorAt: (row: number, col: number) => BlockColor;
};

const byRow =
  (...colors: BlockColor[]) =>
  (row: number) =>
    colors[row];

const PATTERNS: Pattern[] = [
  {
    rows: [
      "##########",
      "##########",
      "##########",
      "##########",
      "##########",
      "##########",
    ],
    colorAt: byRow("red", "yellow", "cyan", "violet", "orange", "green"),
  },
  {
    rows: [
      "....##....",
      "...####...",
      "..######..",
      ".########.",
      "##########",
      "##########",
    ],
    colorAt: byRow("gray", "cyan", "orange", "yellow", "violet", "green"),
  },
  {
    rows: [
      "#.#.#.#.#.",
      ".#.#.#.#.#",
      "#.#.#.#.#.",
      ".#.#.#.#.#",
      "#.#.#.#.#.",
      ".#.#.#.#.#",
    ],
    colorAt: (row) => (row < 3 ? "yellow" : "violet"),
  },
  {
    rows: [
      "##.##.##.#",
      ".###.##.#.",
      "#.#.##.###",
      "##.##.##..",
      ".###.##.##",
      "#.#.##.##.",
    ],
    colorAt: byRow("cyan", "violet", "green", "yellow", "orange", "red"),
  },
  {
    rows: [
      "##########",
      "#...#....#",
      "##########",
      "#...#....#",
      "#...#....#",
      "##########",
    ],
    colorAt: (row, col) =>
      row === 0 || row === 5 || col === 0 || col === 9 ? "cyan" : "orange",
  },
];

/** Bloques del nivel; después del 5 los patrones se repiten. */
export function blocksForLevel(level: number): Block[] {
  const { rows, colorAt } = PATTERNS[(level - 1) % PATTERNS.length];
  return rows.flatMap((cells, row) =>
    [...cells].flatMap((cell, col) =>
      cell === "#"
        ? [
            {
              x: BLOCKS_ORIGIN.x + col * BLOCK.width,
              y: BLOCKS_ORIGIN.y + row * BLOCK.height,
              color: colorAt(row, col),
            },
          ]
        : [],
    ),
  );
}
