"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import type { User } from "@/lib/auth";
import { formatScore, type Game } from "@/lib/games";
import { submitScore } from "@/lib/scores";
import { saveScore } from "@/lib/storage";

const SAVED_TEXT = "PUNTUACIÓN GUARDADA";
/** Tiempo sin aceptar Espacio, Enter ni clics al abrir, por si el jugador seguía disparando. */
const KEY_GUARD_MS = 600;

type Status = "idle" | "saving" | "saved" | "error";

const SAVE_LABELS: Record<Status, string> = {
  idle: "GUARDAR PUNTUACIÓN",
  saving: "GUARDANDO…",
  saved: "GUARDAR PUNTUACIÓN",
  error: "REINTENTAR",
};

type Props = {
  game: Game;
  score: number;
  user: User | null;
  onReplay: () => void;
  /** Sin definir en juegos sin skins: no se muestra el botón. */
  onChangeSkin?: () => void;
};

export default function GameOverModal({
  game,
  score,
  user,
  onReplay,
  onChangeSkin,
}: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [typed, setTyped] = useState(0);
  const saveButton = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);
  const saved = status === "saved";
  const canSave = score > 0;

  useEffect(() => {
    openedAt.current = performance.now();
  }, []);

  const inGuard = () => performance.now() - openedAt.current < KEY_GUARD_MS;

  // También descarta la repetición de una tecla que quedó pulsada desde la partida.
  const guardKeys = (e: KeyboardEvent) => {
    if (e.key !== " " && e.key !== "Enter") return;
    if (e.repeat || inGuard()) e.preventDefault();
  };

  // Un dedo que seguía jugando puede caer justo donde aparece un botón.
  const guardClicks = (e: MouseEvent) => {
    if (!inGuard()) return;
    e.preventDefault();
    e.stopPropagation();
  };

  // Efecto de máquina de escribir de la confirmación.
  useEffect(() => {
    if (!saved) return;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= SAVED_TEXT.length) clearInterval(timer);
    }, 70);
    return () => clearInterval(timer);
  }, [saved]);

  // El botón pierde el foco al deshabilitarse durante el envío.
  useEffect(() => {
    if (status === "error") saveButton.current?.focus();
  }, [status]);

  const onSave = async () => {
    if (!user) {
      saveScore(game.id, score);
      setStatus("saved");
      return;
    }
    setStatus("saving");
    try {
      await submitScore(game.id, score);
      setStatus("saved");
    } catch {
      setStatus("error");
    }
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
      onKeyDownCapture={guardKeys}
      onKeyUpCapture={guardKeys}
      onClickCapture={guardClicks}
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
          {status === "error" ? (
            <span style={{ color: "var(--mg)" }}>
              NO PUDIMOS GUARDAR TU PUNTUACIÓN.
            </span>
          ) : (
            text
          )}
        </div>
        <div className="btn-row" style={{ justifyContent: "center" }}>
          <button
            type="button"
            className="btn btn-y"
            ref={saveButton}
            disabled={!canSave || status === "saving" || saved}
            onClick={onSave}
            autoFocus={canSave}
          >
            {SAVE_LABELS[status]}
          </button>
          <button
            type="button"
            className="btn"
            onClick={onReplay}
            autoFocus={!canSave}
          >
            JUGAR DE NUEVO
          </button>
          {onChangeSkin && (
            <button type="button" className="btn" onClick={onChangeSkin}>
              CAMBIAR SKIN
            </button>
          )}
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
