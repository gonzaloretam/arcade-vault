const COLUMNS = 9;
const ROW_COLORS = ["#ff006e", "#f5ff00", "#00f5ff"];

/** Ladrillos que rompe la pelota ("fila-columna") y la animación de cada uno. */
const BROKEN = new Map([
  ["2-3", "pv-brick-1"],
  ["2-6", "pv-brick-2"],
  ["1-6", "pv-brick-3"],
  ["1-3", "pv-brick-4"],
]);

export default function ArkanoidScene() {
  return (
    <>
      <path d="M4 120V6H156V120" fill="none" stroke="#6f8a99" strokeWidth="2" />
      {ROW_COLORS.flatMap((color, row) =>
        Array.from({ length: COLUMNS }, (_, column) => (
          <rect
            key={`${row}-${column}`}
            className={BROKEN.get(`${row}-${column}`)}
            x={9 + column * 16}
            y={14 + row * 8}
            width="14"
            height="6"
            fill={color}
          />
        )),
      )}
      <g className="pv-paddle" transform="translate(87 0)">
        <rect x="-13" y="104" width="26" height="4" fill="#d8f6ff" />
        <rect x="-13" y="104" width="5" height="4" fill="#ff006e" />
        <rect x="8" y="104" width="5" height="4" fill="#ff006e" />
      </g>
      <g className="pv-ball" transform="translate(75 70)">
        <rect x="-2" y="-2" width="4" height="4" fill="#fff" />
      </g>
    </>
  );
}
