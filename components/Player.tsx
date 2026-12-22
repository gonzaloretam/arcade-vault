"use client";

import Link from "next/link";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import GameCanvas, { type GameCanvasHandle } from "@/components/GameCanvas";
import GameOverModal from "@/components/GameOverModal";
import { GAME_LOADERS } from "@/games/registry";
import type { GameHud, GameModule } from "@/games/types";
import type { User } from "@/lib/auth";
import { formatScore, type Game } from "@/lib/games";
import { useUser } from "@/lib/use-user";

const INITIAL_HUD: GameHud = { score: 0, lives: 3, level: 1 };

export default function Player({ game }: { game: Game }) {
  const load = GAME_LOADERS[game.id];
  return load ? (
    <EnginePlayer game={game} load={load} />
  ) : (
    <SimulatedPlayer game={game} />
  );
}

function HudBar({
  game,
  hud,
  user,
  children,
}: {
  game: Game;
  hud: GameHud;
  user: User | null;
  children: ReactNode;
}) {
  return (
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
        {children}
        <Link className="btn btn-m" href={`/juegos/${game.id}`}>
          SALIR
        </Link>
      </span>
    </div>
  );
}

/* ---------- Juegos registrados en games/registry.ts ---------- */

type Phase = "loading" | "ready" | "playing" | "paused" | "over" | "error";

function EnginePlayer({
  game,
  load,
}: {
  game: Game;
  load: () => Promise<GameModule>;
}) {
  const user = useUser();
  const canvas = useRef<GameCanvasHandle>(null);
  const [module, setModule] = useState<GameModule | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [hud, setHud] = useState(INITIAL_HUD);
  const [finalScore, setFinalScore] = useState(0);

  useEffect(() => {
    let active = true;
    load().then(
      (loaded) => {
        if (!active) return;
        setModule(loaded);
        setPhase((p) => (p === "loading" || p === "error" ? "ready" : p));
      },
      () => {
        if (active) setPhase((p) => (p === "loading" ? "error" : p));
      },
    );
    return () => {
      active = false;
    };
  }, [load]);

  // Next oculta la página al navegar en vez de desmontarla: se descarta la partida.
  useLayoutEffect(
    () => () => {
      setPhase((p) => (p === "loading" || p === "error" ? p : "ready"));
      setHud(INITIAL_HUD);
    },
    [],
  );

  const start = () => {
    canvas.current?.start();
    setPhase("playing");
  };
  const pause = () => {
    canvas.current?.pause();
    setPhase((p) => (p === "playing" ? "paused" : p));
  };
  const resume = () => {
    canvas.current?.resume();
    setPhase((p) => (p === "paused" ? "playing" : p));
  };

  useEffect(() => {
    if (phase !== "playing" && phase !== "paused") return;
    const playing = phase === "playing";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key.toLowerCase() !== "p") return;
      if (playing) pause();
      else resume();
    };
    const onVisibility = () => {
      if (document.hidden) pause();
    };

    window.addEventListener("keydown", onKeyDown);
    if (playing) {
      window.addEventListener("blur", pause);
      document.addEventListener("visibilitychange", onVisibility);
    }
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase]);

  const title = game.title.toUpperCase();

  return (
    <>
      <HudBar game={game} hud={hud} user={user}>
        <button
          type="button"
          className="btn"
          disabled={phase !== "playing" && phase !== "paused"}
          onClick={phase === "paused" ? resume : pause}
        >
          {phase === "paused" ? "REANUDAR" : "PAUSA"}
        </button>
      </HudBar>
      <div className="crt-bezel">
        <div className="crt-screen">
          {module && (
            <GameCanvas
              ref={canvas}
              module={module}
              label={`Área de juego de ${game.title}`}
              onHud={setHud}
              onGameOver={(score) => {
                setFinalScore(score);
                setPhase("over");
              }}
            />
          )}
          {phase === "loading" && (
            <div className="crt-placeholder" role="status">
              <p>CARGANDO…</p>
            </div>
          )}
          {phase === "error" && (
            <div className="crt-placeholder" role="alert">
              <p>NO PUDIMOS CARGAR EL JUEGO.</p>
              <div>
                <button
                  type="button"
                  className="btn btn-y"
                  onClick={() => window.location.reload()}
                >
                  RECARGAR
                </button>
              </div>
            </div>
          )}
          {phase === "ready" && module && (
            <div className="crt-placeholder crt-start">
              <h2 className="crt-title">{title}</h2>
              <dl className="crt-controls">
                {module.controls.map(({ keys, action }) => (
                  <div key={keys}>
                    <dt>
                      {keys.split(" ").map((key) => (
                        <kbd key={key}>{key}</kbd>
                      ))}
                    </dt>
                    <dd>{action}</dd>
                  </div>
                ))}
              </dl>
              <p className="crt-keyboard-note">ESTE JUEGO REQUIERE TECLADO.</p>
              <div>
                <button type="button" className="btn btn-y" onClick={start}>
                  JUGAR
                </button>
              </div>
            </div>
          )}
          {phase === "paused" && (
            <div className="crt-placeholder crt-pause">
              <h2 className="crt-title">PAUSA</h2>
              <div>
                <button type="button" className="btn btn-y" onClick={resume}>
                  REANUDAR
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {phase === "over" && (
        <GameOverModal
          game={game}
          score={finalScore}
          user={user}
          onReplay={start}
        />
      )}
    </>
  );
}

/* ---------- Juegos aún sin motor ---------- */

/** Entero aleatorio en [200, 5200). */
const simulatedScore = () => Math.floor(Math.random() * 5000) + 200;

function SimulatedPlayer({ game }: { game: Game }) {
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
      <HudBar game={game} hud={hud} user={user}>
        <button
          type="button"
          className="btn"
          aria-pressed={paused}
          onClick={() => setPaused((p) => !p)}
        >
          {paused ? "REANUDAR" : "PAUSA"}
        </button>
      </HudBar>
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
