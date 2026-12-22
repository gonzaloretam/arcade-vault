import Link from "next/link";
import type { CSSProperties } from "react";
import { formatScore, type Game } from "@/lib/games";

type Props = {
  game: Game;
  playable: boolean;
  /** Mejor puntuación global; undefined si no hay o no se pudo cargar. */
  highScore?: number;
};

export default function GameCard({ game, playable, highScore }: Props) {
  return (
    // Toda la card es el enlace: el click funciona en cualquier punto, no solo en el texto de JUGAR
    <Link
      href={`/juegos/${game.id}`}
      className="card"
      style={{ "--c": game.color } as CSSProperties}
    >
      <div className="card-art" aria-hidden="true">
        {game.icon}
      </div>
      <span className="tag">{game.category}</span>
      <h3>{game.title}</h3>
      <p>{game.short}</p>
      {playable ? (
        <>
          <div className="hiscore">
            MEJOR PUNTUACIÓN
            <br />
            {highScore === undefined ? "—" : formatScore(highScore)}
          </div>
          <span className="btn">JUGAR</span>
        </>
      ) : (
        <span className="tag soon">PRÓXIMAMENTE</span>
      )}
    </Link>
  );
}
