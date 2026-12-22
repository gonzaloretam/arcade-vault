"use client";

import { useState } from "react";
import GameCard from "@/components/GameCard";
import { isPlayable } from "@/games/registry";
import { GAMES } from "@/lib/games";
import { fetchHighScores } from "@/lib/scores";
import { useRemote } from "@/lib/use-remote";

const CATEGORIES = [...new Set(GAMES.map((g) => g.category))];

export default function GameLibrary() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const highScores = useRemote(fetchHighScores);

  const q = query.toLowerCase();
  const games = GAMES.filter(
    (g) =>
      (g.title + g.category).toLowerCase().includes(q) &&
      (!category || g.category === category),
  );

  return (
    <>
      <div className="search-bar">
        <input
          type="search"
          placeholder="Buscar juego por nombre o categoría..."
          aria-label="Buscar juegos"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Categoría"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      {games.length ? (
        <div className="cards">
          {games.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              playable={isPlayable(g.id)}
              highScore={
                highScores.status === "ready"
                  ? highScores.data.get(g.id)
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <p>No se encontraron juegos. Prueba con otro nombre o categoría.</p>
      )}
    </>
  );
}
