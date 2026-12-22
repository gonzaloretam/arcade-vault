"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { formatScore, type Game } from "@/lib/games";
import { useRanking } from "@/lib/storage";

export default function GameCard({ game }: { game: Game }) {
  const top = useRanking(game.id)[0]?.score ?? 0;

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
      <div className="hiscore">
        MEJOR PUNTUACIÓN
        <br />
        {formatScore(top)}
      </div>
      <span className="btn">JUGAR</span>
    </Link>
  );
}
