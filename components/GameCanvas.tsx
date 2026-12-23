"use client";

import {
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
} from "react";
import type { GameCallbacks, GameEngine, GameModule } from "@/games/types";

export type GameCanvasHandle = Pick<
  GameEngine,
  "start" | "pause" | "resume"
> & {
  focus: () => void;
};

type Props = GameCallbacks & {
  module: GameModule;
  label: string;
  /** Cambiarla no recrea el motor: la partida sigue. */
  skinId?: string;
  ref: Ref<GameCanvasHandle>;
};

export default function GameCanvas({
  module,
  label,
  skinId,
  ref,
  onHud,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const handleHud = useEffectEvent(onHud);
  const handleGameOver = useEffectEvent(onGameOver);
  // Lee la skin sin que cambiarla vuelva a crear el motor
  const createEngine = useEffectEvent((canvas: HTMLCanvasElement) =>
    module.create(
      canvas,
      {
        onHud: (hud) => handleHud(hud),
        onGameOver: (score) => handleGameOver(score),
      },
      skinId,
    ),
  );

  // Layout: al ocultar la página el motor se destruye antes de otro cuadro,
  // así no llegan callbacks después de que el reproductor se reinicie.
  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    const engine = createEngine(canvasRef.current);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [module]);

  useLayoutEffect(() => {
    if (skinId) engineRef.current?.setSkin?.(skinId);
  }, [skinId]);

  useImperativeHandle(ref, () => {
    const focus = () => canvasRef.current?.focus({ preventScroll: true });
    return {
      focus,
      start() {
        engineRef.current?.start();
        focus();
      },
      pause() {
        engineRef.current?.pause();
      },
      resume() {
        engineRef.current?.resume();
        focus();
      },
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={module.width}
      height={module.height}
      aria-label={label}
      tabIndex={-1}
    />
  );
}
