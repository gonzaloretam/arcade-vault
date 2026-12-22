const CELL = 8;
const ROWS = 14;

type Cell = readonly [column: number, row: number, color: string];

const [CY, MG, YE, GR, VI, OR] = [
  "#00f5ff",
  "#ff006e",
  "#f5ff00",
  "#00ff88",
  "#b48aff",
  "#ff9a4a",
];

/** Fila que se completa: solo le faltan las columnas 8 y 9. */
const BOTTOM: Cell[] = [CY, CY, CY, CY, VI, OR, OR, OR].map(
  (color, column) => [column, 13, color] as const,
);
const ABOVE: Cell[] = [
  [0, 12, GR],
  [1, 12, GR],
  [2, 12, VI],
  [5, 12, VI],
  [6, 12, OR],
];
const Z_PIECE: Cell[] = [
  [2, 11, MG],
  [3, 11, MG],
  [3, 12, MG],
  [4, 12, MG],
];
/** La pieza O va partida: la mitad inferior desaparece con la fila completa. */
const O_TOP: Cell[] = [
  [8, 12, YE],
  [9, 12, YE],
];
const O_BOTTOM: Cell[] = [
  [8, 13, YE],
  [9, 13, YE],
];

function Cells({ cells }: { cells: Cell[] }) {
  return cells.map(([column, row, color]) => (
    <rect
      key={`${column}-${row}`}
      x={column * CELL + 0.5}
      y={row * CELL + 0.5}
      width={CELL - 1}
      height={CELL - 1}
      fill={color}
    />
  ));
}

const STILL_O = "translate(0 -48)";

export default function TetrisScene() {
  return (
    <g transform="translate(40 3)">
      <path
        d={`M-1 0V${ROWS * CELL + 1}H81V0`}
        fill="none"
        stroke="#6f8a99"
        strokeWidth="2"
      />
      <g className="pv-board">
        <g className="pv-line">
          <Cells cells={BOTTOM} />
          <g className="pv-o" transform={STILL_O}>
            <Cells cells={O_BOTTOM} />
          </g>
        </g>
        <g className="pv-drop">
          <Cells cells={ABOVE} />
          <g className="pv-z">
            <Cells cells={Z_PIECE} />
          </g>
          <g className="pv-o" transform={STILL_O}>
            <Cells cells={O_TOP} />
          </g>
        </g>
      </g>
    </g>
  );
}
