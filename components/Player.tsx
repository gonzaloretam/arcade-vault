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
import SkinPicker from "@/components/SkinPicker";
import TouchDragArea from "@/components/TouchDragArea";
import TouchPad from "@/components/TouchPad";
import { GAME_LOADERS } from "@/games/registry";
import { DEFAULT_SKIN, type GameHud, type GameModule } from "@/games/types";
import type { User } from "@/lib/auth";
import { formatScore, type Game } from "@/lib/games";
import { saveSkin, useSkin } from "@/lib/storage";
import { useTouchDevice } from "@/lib/use-touch-device";
import { useUser } from "@/lib/use-user";

/** Mientras el módulo carga. */
const LOADING_HUD: GameHud = { score: 0, level: 1 };

export default function Player({ game }: { game: Game }) {
  const load = GAME_LOADERS[game.id];
  return load ? <EnginePlayer game={game} load={load} /> : null;
}

function HudBar({
  game,
  hud,
  user,
  skins,
  compact,
  children,
}: {
  game: Game;
  hud: GameHud;
  user: User | null;
  /** Selector de skins; ocupa su propia fila. */
  skins: ReactNode;
  /** Solo los datos de la partida y la pausa. */
  compact: boolean;
  children: ReactNode;
}) {
  return (
    <div className="hud">
      {!compact && (
        <span>
          JUGADOR <b>{user ? user.name : "INVITADO"}</b>
        </span>
      )}
      <span>
        PUNTUACIÓN <b>{formatScore(hud.score)}</b>
      </span>
      {hud.lives !== undefined && (
        <span>
          VIDAS <b>{hud.lives}</b>
        </span>
      )}
      <span>
        NIVEL <b>{hud.level}</b>
      </span>
      <span style={{ display: "flex", gap: 6 }}>
        {children}
        {!compact && (
          <Link className="btn btn-m" href={`/juegos/${game.id}`}>
            SALIR
          </Link>
        )}
      </span>
      {!compact && skins}
    </div>
  );
}

type Phase = "loading" | "ready" | "playing" | "paused" | "over" | "error";

function EnginePlayer({
  game,
  load,
}: {
  game: Game;
  load: () => Promise<GameModule>;
}) {
  const user = useUser();
  const touchDevice = useTouchDevice();
  const canvas = useRef<GameCanvasHandle>(null);
  const [module, setModule] = useState<GameModule | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [hud, setHud] = useState<GameHud | null>(null);
  const [finalScore, setFinalScore] = useState(0);
  const savedSkin = useSkin(game.id);
  const [lockedSkin, setLockedSkin] = useState<string>();
  /** El selector toma el foco al volver desde CAMBIAR SKIN. */
  const [focusSkins, setFocusSkins] = useState(false);

  // En partida solo la cambia el selector del HUD, no la preferencia de otra pestaña.
  const selectedSkin =
    module?.skins &&
    (module.skins.find((s) => s.id === savedSkin)?.id ?? DEFAULT_SKIN);
  const inGame = phase === "playing" || phase === "paused" || phase === "over";
  const skinId = inGame ? lockedSkin : selectedSkin;

  const touch = touchDevice ? module?.touch : undefined;
  /** El reproductor cubre la ventana y muestra los controles táctiles. */
  const compact =
    touch !== undefined && (phase === "playing" || phase === "paused");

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
      setHud(null);
    },
    [],
  );

  const start = () => {
    canvas.current?.start();
    setLockedSkin(skinId);
    setFocusSkins(false);
    setPhase("playing");
  };
  const selectSkin = (id: string) => {
    saveSkin(game.id, id);
    if (inGame) setLockedSkin(id);
    // El clic deja el foco en el selector; en pausa se queda para seguir con el teclado
    if (phase === "playing") canvas.current?.focus();
  };
  const changeSkin = () => {
    setHud(null);
    setFocusSkins(true);
    setPhase("ready");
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

  // Al girar, los controles cambian de lugar bajo los dedos.
  useEffect(() => {
    if (!compact || phase !== "playing") return;
    const portrait = window.matchMedia("(orientation: portrait)");
    portrait.addEventListener("change", pause);
    return () => portrait.removeEventListener("change", pause);
  }, [compact, phase]);

  // El cleanup también corre cuando Next oculta la página.
  useLayoutEffect(() => {
    if (!compact) return;
    const { style } = document.body;
    const previous = style.overflow;
    style.overflow = "hidden";
    return () => {
      style.overflow = previous;
    };
  }, [compact]);

  const press = (action: string) => canvas.current?.press(action);
  const release = (action: string) => canvas.current?.release(action);

  const skinPicker = module?.skins && skinId && (
    <SkinPicker
      skins={module.skins}
      value={skinId}
      onChange={selectSkin}
      disabled={phase === "over"}
    />
  );

  const title = game.title.toUpperCase();

  return (
    <div className="player" data-compact={compact || undefined}>
      <HudBar
        game={game}
        hud={hud ?? module?.initialHud ?? LOADING_HUD}
        user={user}
        skins={skinPicker}
        compact={compact}
      >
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
              skinId={skinId}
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
                {(touch?.hints ?? module.controls).map(({ keys, action }) => (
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
              {module.skins && selectedSkin && (
                <SkinPicker
                  skins={module.skins}
                  value={selectedSkin}
                  onChange={selectSkin}
                  autoFocus={focusSkins}
                />
              )}
              {touchDevice && !module.touch && (
                <p className="crt-keyboard-note">
                  ESTE JUEGO REQUIERE TECLADO.
                </p>
              )}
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
              <div className="crt-pause-actions">
                <button type="button" className="btn btn-y" onClick={resume}>
                  REANUDAR
                </button>
                {compact && (
                  <Link className="btn btn-m" href={`/juegos/${game.id}`}>
                    SALIR
                  </Link>
                )}
              </div>
              {compact && skinPicker}
            </div>
          )}
        </div>
      </div>
      {compact && touch.type === "buttons" && (
        <TouchPad
          buttons={touch.buttons}
          disabled={phase !== "playing"}
          onPress={press}
          onRelease={release}
        />
      )}
      {compact && touch.type === "drag" && (
        <TouchDragArea
          disabled={phase !== "playing"}
          onDrag={(dx) => canvas.current?.drag(dx)}
          onTap={() => {
            press(touch.tapAction);
            release(touch.tapAction);
          }}
        />
      )}
      {phase === "over" && (
        <GameOverModal
          game={game}
          score={finalScore}
          user={user}
          onReplay={start}
          onChangeSkin={module?.skins && changeSkin}
        />
      )}
    </div>
  );
}
