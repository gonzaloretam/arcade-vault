"use client";

import { GAMES, formatScore } from "@/lib/games";
import { fetchTotalPlays } from "@/lib/scores";
import { useRemote } from "@/lib/use-remote";

export default function HomeStats() {
  const plays = useRemote(fetchTotalPlays);
  const stats = [
    { n: String(GAMES.length), u: "JUEGOS", s: "Y CONTANDO" },
    {
      n: plays.status === "ready" ? formatScore(plays.data) : "—",
      u: "PARTIDAS",
      s: "REGISTRADAS",
    },
    { n: "GLOBAL", u: "RANKING", s: "COMPITE CON EL MUNDO" },
  ];
  return (
    <div className="stats-inner">
      {stats.map((st) => (
        <div key={st.u} className="stat-block">
          <div className="stat-n neon-yellow">{st.n}</div>
          <div className="stat-u pixel">{st.u}</div>
          <div className="stat-s">{st.s}</div>
        </div>
      ))}
    </div>
  );
}
