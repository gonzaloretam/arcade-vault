"use client";

import {
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type Ref,
} from "react";
import type { GameCallbacks, GameEngine, GameModule } from "@/games/types";

export type GameCanvasHandle = Pick<GameEngine, "start" | "pause" | "resume">;

type Props = GameCallbacks & {
  module: GameModule;
  label: string;
  ref: Ref<GameCanvasHandle>;
};

export default function GameCanvas({
  module,
  label,
  ref,
  onHud,
  onGameOver,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const handleHud = useEffectEvent(onHud);
  const handleGameOver = useEffectEvent(onGameOver);

  // Layout: al ocultar la página el motor se destruye antes de otro cuadro,
  // así no llegan callbacks después de que el reproductor se reinicie.
  useLayoutEffect(() => {
    if (!canvasRef.current) return;
    const engine = module.create(canvasRef.current, {
      onHud: (hud) => handleHud(hud),
      onGameOver: (score) => handleGameOver(score),
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [module]);

  useImperativeHandle(ref, () => {
    const focus = () => canvasRef.current?.focus({ preventScroll: true });
    return {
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
