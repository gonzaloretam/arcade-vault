"use client";

import { formatScore, getGame } from "@/lib/games";
import { relativeDay } from "@/lib/format";
import { useRecentScores, useToday } from "@/lib/storage";

/** 7 puntuaciones más recientes de todos los juegos. */
export default function RecentScores() {
  const rows = useRecentScores(7);
  const today = useToday();
  return (
    <ul className="ticker">
      {rows.map((r, i) => {
        const game = getGame(r.gameId);
        return (
          <li
            key={`${r.gameId}-${r.name}-${r.date}-${r.score}-${i}`}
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
