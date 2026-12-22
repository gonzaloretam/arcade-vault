/** Convierte un dibujo de texto en un path de píxeles de 1×1. */
function pixels(rows: string[]): string {
  return rows
    .flatMap((row, y) =>
      [...row].map((c, x) => (c === "#" ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");
}

const BODY = [
  "..#.....#..",
  "...#...#...",
  "..#######..",
  ".##.###.##.",
  "###########",
  "#.#######.#",
];
const LEGS_A = pixels([...BODY, "#.#.....#.#", "...##.##..."]);
const LEGS_B = pixels([...BODY, "..#.....#..", ".#.......#."]);
const SHIP = pixels([
  "......#......",
  ".....###.....",
  ".###########.",
  "#############",
  "#############",
]);
const BLAST = pixels([
  "#...#...#",
  ".#..#..#.",
  "..#...#..",
  "##.....##",
  "..#...#..",
  ".#..#..#.",
  "#...#...#",
]);

const COLUMNS = 5;
const ROW_COLORS = ["#ff006e", "#00f5ff", "#7dff4a"];

/** Invasores que destruye la nave ("fila-columna") y la animación de cada uno. */
const HIT = new Map([
  ["2-2", "pv-hit-1"],
  ["2-0", "pv-hit-2"],
]);

export default function InvadersScene() {
  return (
    <>
      <g className="pv-march" transform="translate(16 0)">
        {ROW_COLORS.flatMap((color, row) =>
          Array.from({ length: COLUMNS }, (_, column) => (
            <g
              key={`${row}-${column}`}
              transform={`translate(${20 + column * 18} ${14 + row * 14})`}
            >
              <g className={HIT.get(`${row}-${column}`)} fill={color}>
                <path className="pv-legs" d={LEGS_A} />
                <path className="pv-legs alt" d={LEGS_B} opacity="0" />
              </g>
            </g>
          )),
        )}
      </g>
      <g fill="#ffb000">
        <path
          className="pv-blast-1"
          d={BLAST}
          opacity="0"
          transform="translate(81 43)"
        />
        <path
          className="pv-blast-2"
          d={BLAST}
          opacity="0"
          transform="translate(29 51)"
        />
      </g>
      <g fill="#00ff88">
        <path d="M50 92V86L53 83H63L66 86V92H61V89H55V92Z" />
        <path d="M102 92V86L105 83H115L118 86V92H113V89H107V92Z" />
        <rect x="4" y="113" width="152" height="1" opacity="0.6" />
      </g>
      <g fill="#fff">
        <rect
          className="pv-shot-1"
          x="85"
          y="98"
          width="1"
          height="5"
          transform="translate(0 -24)"
        />
        <rect
          className="pv-shot-2"
          x="33"
          y="98"
          width="1"
          height="5"
          opacity="0"
        />
      </g>
      <g className="pv-ship" transform="translate(85.5 0)">
        <path d={SHIP} fill="#7dff4a" transform="translate(-6.5 105)" />
      </g>
    </>
  );
}
