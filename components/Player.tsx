"use client";

import Link from "next/link";
import { useState } from "react";
import GameOverModal from "@/components/GameOverModal";
import { formatScore, type Game } from "@/lib/games";
import { useUser } from "@/lib/use-user";

const INITIAL_HUD = { score: 0, lives: 3, level: 1 };

/** Entero aleatorio en [200, 5200). */
const simulatedScore = () => Math.floor(Math.random() * 5000) + 200;

export default function Player({ game }: { game: Game }) {
  const user = useUser();
  const [hud, setHud] = useState(INITIAL_HUD);
  const [paused, setPaused] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  const simulate = () => {
    const score = simulatedScore();
    setHud((h) => ({ ...h, score }));
    setFinalScore(score);
  };

  const replay = () => {
    setFinalScore(null);
    setPaused(false);
    setHud(INITIAL_HUD);
  };

  return (
    <>
      <div className="hud">
        <span>
          JUGADOR <b>{user ? user.name : "INVITADO"}</b>
        </span>
        <span>
          PUNTUACIÓN <b>{formatScore(hud.score)}</b>
        </span>
        <span>
          VIDAS <b>{hud.lives}</b>
        </span>
        <span>
          NIVEL <b>{hud.level}</b>
        </span>
        <span style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            className="btn"
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <Link className="btn btn-m" href={`/juegos/${game.id}`}>
            SALIR
          </Link>
        </span>
      </div>
      <div className="crt-bezel">
        <div className="crt-screen">
          <div className="crt-placeholder">
            <h2 style={{ fontSize: 12, color: "var(--ye)", margin: 0 }}>
              {game.title.toUpperCase()}
            </h2>
            <p>
              Este juego aún no está conectado al Vault. Simula una partida para
              probar el marcador.
            </p>
            <div>
              <button type="button" className="btn btn-y" onClick={simulate}>
                SIMULAR PARTIDA
              </button>
            </div>
          </div>
        </div>
      </div>
      {finalScore !== null && (
        <GameOverModal
          game={game}
          score={finalScore}
          user={user}
          onReplay={replay}
        />
      )}
    </>
  );
}
