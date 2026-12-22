"use client";

import { GAMES, formatScore } from "@/lib/games";
import { useTotalPlays } from "@/lib/storage";

export default function HomeStats() {
  const plays = useTotalPlays();
  const stats = [
    { n: String(GAMES.length), u: "JUEGOS", s: "Y CONTANDO" },
    { n: formatScore(plays), u: "PARTIDAS", s: "REGISTRADAS" },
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
