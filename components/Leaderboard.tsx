"use client";

import { formatScore, type GameId } from "@/lib/games";
import { useRanking } from "@/lib/storage";
import { useUser } from "@/lib/use-user";

type Props = {
  gameId: GameId;
  animate?: boolean;
  highlightMe?: boolean;
  variant?: "compact" | "full";
};

const MEDALS = ["🥇", "🥈", "🥉"];

export default function Leaderboard({
  gameId,
  animate = false,
  highlightMe = false,
  variant = "compact",
}: Props) {
  const ranking = useRanking(gameId);
  const user = useUser();
  const full = variant === "full";
  const delay = full ? 80 : 70;

  return (
    <table className="lb">
      <thead>
        <tr>
          <th scope="col">{full ? "RANGO" : "#"}</th>
          <th scope="col">JUGADOR</th>
          <th scope="col">{full ? "PUNTUACIÓN" : "PUNTOS"}</th>
          <th scope="col">FECHA</th>
        </tr>
      </thead>
      <tbody>
        {ranking.map((entry, i) => {
          const classes = [
            i < 3 ? `r${i + 1}` : "",
            highlightMe && user && entry.name === user.name ? "me" : "",
            animate ? "ani" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <tr
              key={`${gameId}-${i}-${entry.name}-${entry.score}`}
              className={classes || undefined}
              style={animate ? { animationDelay: `${i * delay}ms` } : undefined}
            >
              <td>{full ? (MEDALS[i] ?? i + 1) : i + 1}</td>
              <td>{entry.name}</td>
              <td>{formatScore(entry.score)}</td>
              <td>{full ? entry.date : entry.date.slice(5)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
