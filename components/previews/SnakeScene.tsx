const CELL = 8;
const ORIGIN = { x: 24, y: 20 };

/** Esquinas del recorrido, en celdas. Son las mismas de @keyframes pv-snake. */
const CORNERS = [
  [0, 0],
  [10, 0],
  [10, 3],
  [5, 3],
  [5, 6],
  [13, 6],
  [13, 9],
  [0, 9],
  [0, 0],
];

/** Todas las celdas del recorrido, en orden. */
const PATH = CORNERS.slice(1).flatMap(([x2, y2], i) => {
  const [x1, y1] = CORNERS[i];
  const steps = Math.abs(x2 - x1) + Math.abs(y2 - y1);
  return Array.from({ length: steps }, (_, n) => ({
    x: (x1 + ((x2 - x1) * n) / steps) * CELL,
    y: (y1 + ((y2 - y1) * n) / steps) * CELL,
  }));
});

const STEP_S = 0.13;
const LENGTH = 9;
/** Posición de la cabeza en el cuadro fijo, justo antes de la manzana. */
const STILL_HEAD = 26;
const APPLE = PATH[30];

export default function SnakeScene() {
  return (
    <>
      <g fill="#00f5ff" opacity="0.16">
        {Array.from({ length: 20 * 15 }, (_, i) => (
          <rect
            key={i}
            x={(i % 20) * CELL + 3.5}
            y={Math.floor(i / 20) * CELL + 3.5}
            width="1"
            height="1"
          />
        ))}
      </g>
      <g transform={`translate(${ORIGIN.x} ${ORIGIN.y})`}>
        <g transform={`translate(${APPLE.x} ${APPLE.y})`}>
          <g className="pv-apple">
            <rect x="1" y="2" width="6" height="5" fill="#ff006e" />
            <rect x="4" y="0" width="2" height="2" fill="#00ff88" />
          </g>
          <text className="pv-pop" x="12" y="7" opacity="0">
            +10
          </text>
        </g>
        {Array.from({ length: LENGTH }, (_, i) => {
          const still = PATH[STILL_HEAD - i];
          return (
            <g
              key={i}
              className="pv-snake"
              transform={`translate(${still.x} ${still.y})`}
              style={{
                animationDelay: `${((i - PATH.length) * STEP_S).toFixed(2)}s`,
              }}
            >
              <rect
                x="0.5"
                y="0.5"
                width="7"
                height="7"
                fill={i === 0 ? "#d8f6ff" : "#00f5ff"}
                opacity={1 - i * 0.07}
              />
              {i === 0 && (
                <rect x="3" y="3" width="2" height="2" fill="#0a0a0f" />
              )}
            </g>
          );
        })}
      </g>
    </>
  );
}
