"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { User } from "@/lib/auth";
import { formatScore, type Game } from "@/lib/games";
import { saveScore } from "@/lib/storage";

const SAVED_TEXT = "PUNTUACIÓN GUARDADA";

type Props = {
  game: Game;
  score: number;
  user: User | null;
  onReplay: () => void;
};

export default function GameOverModal({ game, score, user, onReplay }: Props) {
  const [saved, setSaved] = useState(false);
  const [typed, setTyped] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

  const onSave = () => {
    if (saved) return;
    setSaved(true);
    saveScore(game.id, score, user);
    let i = 0;
    timer.current = setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= SAVED_TEXT.length && timer.current) clearInterval(timer.current);
    }, 70);
  };

  const text =
    SAVED_TEXT.slice(0, typed) +
    (saved && typed < SAVED_TEXT.length ? "_" : "");

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <div className="pnl">
        <h2 id="game-over-title">FIN DEL JUEGO</h2>
        <div
          style={{
            fontFamily: "var(--font-pixel)",
            fontSize: 9,
            color: "var(--cy)",
          }}
        >
          PUNTUACIÓN FINAL
        </div>
        <div className="score-big">{formatScore(score)}</div>
        <div className="typewriter" aria-live="polite">
          {text}
        </div>
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-y"
            disabled={saved}
            onClick={onSave}
            autoFocus
          >
            GUARDAR PUNTUACIÓN
          </button>
          <button type="button" className="btn" onClick={onReplay}>
            JUGAR DE NUEVO
          </button>
          <Link className="btn btn-m" href={`/juegos/${game.id}`}>
            VOLVER AL VAULT
          </Link>
        </div>
        {!user && (
          <p style={{ fontSize: 12, color: "var(--dim)" }}>
            Como invitado, tu marca solo se guarda en este navegador.
          </p>
        )}
      </div>
    </div>
  );
}
