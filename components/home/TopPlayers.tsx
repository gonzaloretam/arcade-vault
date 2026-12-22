"use client";

import ScoresNotice from "@/components/ScoresNotice";
import { formatScore } from "@/lib/games";
import { fetchTopPlayers } from "@/lib/scores";
import { useRemote } from "@/lib/use-remote";

const load = () => fetchTopPlayers(5);

const RANK_CLASS = ["top1", "top2", "top3"];

/** Top 5: suma de la mejor marca de cada jugador en cada juego. */
export default function TopPlayers() {
  const rows = useRemote(load);

  if (rows.status !== "ready") return <ScoresNotice state={rows} />;
  if (!rows.data.length) return <ScoresNotice state={{ status: "empty" }} />;

  const max = rows.data[0].total;
  return (
    <ol className="top-list">
      {rows.data.map((r, i) => (
        <li key={r.userId} className={`top-row ${RANK_CLASS[i] ?? ""}`}>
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
