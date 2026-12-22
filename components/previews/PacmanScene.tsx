const LOOP_S = 6;
/** Recorrido horizontal de Pac-Man, igual que en @keyframes pv-run. */
const FROM = -12;
const TO = 212;
const STILL_X = 84;

const DOTS = Array.from({ length: 11 }, (_, i) => 10 + i * 14);
const WALL = { fill: "none", stroke: "#3d5bff", strokeWidth: 2 } as const;

export default function PacmanScene() {
  return (
    <g shapeRendering="auto">
      {/* Pasillo y bloques del laberinto */}
      <path d="M0 44H160M0 76H160" {...WALL} />
      {[8, 60, 112].map((x) => (
        <g key={x} {...WALL}>
          <rect x={x} y="10" width="40" height="22" rx="6" />
          <rect x={x} y="88" width="40" height="22" rx="6" />
        </g>
      ))}
      {DOTS.map((x) => (
        <rect
          key={x}
          className="pv-dot"
          x={x - 1.5}
          y="58.5"
          width="3"
          height="3"
          fill="#ffd9b0"
          opacity={x < STILL_X ? 0 : 1}
          style={{
            animationDelay: `${(((x - FROM) / (TO - FROM) - 1) * LOOP_S).toFixed(2)}s`,
          }}
        />
      ))}
      <g className="pv-run" transform={`translate(${STILL_X} 60)`}>
        <g fill="#ffe100">
          <path
            className="pv-jaw-top"
            d="M-10 0A10 10 0 0 1 10 0Z"
            transform="rotate(-32)"
          />
          <path
            className="pv-jaw-bottom"
            d="M-10 0A10 10 0 0 0 10 0Z"
            transform="rotate(32)"
          />
          {/* Tapa el hueco que dejan las mandíbulas en la nuca */}
          <path d="M0 0L-8.5 -5.3A10 10 0 0 0 -8.5 5.3Z" />
        </g>
        <g transform="translate(-34 0)">
          <path
            d="M-10 10V0A10 10 0 0 1 10 0V10L6.7 6.5L3.3 10L0 6.5L-3.3 10L-6.7 6.5Z"
            fill="#ff3b5c"
          />
          <circle cx="-2" cy="-2" r="3" fill="#fff" />
          <circle cx="6" cy="-2" r="3" fill="#fff" />
          <circle cx="-0.7" cy="-2" r="1.5" fill="#1a2bff" />
          <circle cx="7.3" cy="-2" r="1.5" fill="#1a2bff" />
        </g>
      </g>
    </g>
  );
}
