"use client";

import { formatScore } from "@/lib/games";
import { useTopPlayers } from "@/lib/storage";

const RANK_CLASS = ["top1", "top2", "top3"];

/** Top 5: suma de la mejor marca de cada jugador en cada juego. */
export default function TopPlayers() {
  const rows = useTopPlayers(5);
  const max = rows[0]?.total || 1;
  return (
    <ol className="top-list">
      {rows.map((r, i) => (
        <li key={r.name} className={`top-row ${RANK_CLASS[i] ?? ""}`}>
          <span
            className="tp-bar"
            style={{ width: `calc((100% - 36px) * ${r.total / max})` }}
          />
          <span className="tp-rk">#{String(i + 1).padStart(2, "0")}</span>
          <span className="tp-p">{r.name}</span>
          <span className="tp-s">{formatScore(r.total)}</span>
        </li>
      ))}
    </ol>
  );
}
