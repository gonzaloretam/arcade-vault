import Link from "next/link";
import type { CSSProperties } from "react";
import { isPlayable } from "@/games/registry";
import { GAMES } from "@/lib/games";

/** Rail con los juegos del catálogo: emoji + color de cada juego. */
export default function GamesRail() {
  return (
    <div className="mini-rail">
      {GAMES.map((g) => (
        <Link
          key={g.id}
          href={`/juegos/${g.id}`}
          className="mini-card"
          style={{ "--c": g.color } as CSSProperties}
        >
          <div className="mini-cover">
            <span aria-hidden="true">{g.icon}</span>
          </div>
          <div className="mini-meta">
            <div className="mini-title">{g.title}</div>
            <div className="mini-cat">{g.category}</div>
            {!isPlayable(g.id) && <div className="mini-soon">PRÓXIMAMENTE</div>}
          </div>
        </Link>
      ))}
    </div>
  );
}
