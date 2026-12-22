"use client";

import ScoresNotice from "@/components/ScoresNotice";
import { formatScore, getGame } from "@/lib/games";
import { relativeDay } from "@/lib/format";
import { fetchRecentScores } from "@/lib/scores";
import { useToday } from "@/lib/storage";
import { useRemote } from "@/lib/use-remote";

const load = () => fetchRecentScores(7);

/** 7 puntuaciones más recientes de todos los juegos. */
export default function RecentScores() {
  const rows = useRemote(load);
  const today = useToday();

  if (rows.status !== "ready") return <ScoresNotice state={rows} />;
  if (!rows.data.length) return <ScoresNotice state={{ status: "empty" }} />;

  return (
    <ul className="ticker">
      {rows.data.map((r, i) => {
        const game = getGame(r.gameId);
        return (
          <li
            key={r.id}
            className="tick-row"
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <span className="tk-p" style={{ color: game?.color }}>
              {r.name}
            </span>
            <span className="tk-mid">▸ {game?.title}</span>
            <span className="tk-s">+{formatScore(r.score)}</span>
            <span className="tk-t">
              {today ? relativeDay(r.date, today) : r.date}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
