import type { ComponentType, CSSProperties } from "react";
import ArkanoidScene from "@/components/previews/ArkanoidScene";
import InvadersScene from "@/components/previews/InvadersScene";
import PacmanScene from "@/components/previews/PacmanScene";
import SnakeScene from "@/components/previews/SnakeScene";
import TetrisScene from "@/components/previews/TetrisScene";
import type { Game, GameId } from "@/lib/games";

const SCENES: Partial<Record<GameId, ComponentType>> = {
  snake: SnakeScene,
  arkanoid: ArkanoidScene,
  tetris: TetrisScene,
  pacman: PacmanScene,
  invaders: InvadersScene,
};

/**
 * Demo animada de un juego que aún no tiene motor, en un monitor CRT.
 *
 * Cada escena dibuja en atributos SVG un cuadro fijo que se entiende solo, y las
 * clases `pv-*` de globals.css lo animan. Sin animaciones (prefers-reduced-motion)
 * queda ese cuadro.
 */
export default function GamePreview({ game }: { game: Game }) {
  const Scene = SCENES[game.id];
  if (!Scene) return null;

  return (
    <div
      className="crt-bezel preview"
      style={{ "--c": game.color } as CSSProperties}
    >
      <div className="crt-screen">
        <svg
          viewBox="0 0 160 120"
          role="img"
          aria-label={`Demostración animada de ${game.title}`}
          shapeRendering="crispEdges"
        >
          <Scene />
        </svg>
      </div>
    </div>
  );
}
