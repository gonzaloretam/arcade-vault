import type { GameModule } from "@/games/types";
import type { GameId } from "@/lib/games";

/** Carga diferida por juego. Un juego sin entrada se muestra como PRÓXIMAMENTE. */
export const GAME_LOADERS: Partial<Record<GameId, () => Promise<GameModule>>> =
  {
    snake: () => import("@/games/snake").then((m) => m.loadSnake()),
    asteroids: () => import("@/games/asteroids").then((m) => m.asteroids),
    arkanoid: () => import("@/games/arkanoid").then((m) => m.arkanoid),
    tetris: () => import("@/games/tetris").then((m) => m.tetris),
    "turno-nocturno": () =>
      import("@/games/turno-nocturno").then((m) => m.turnoNocturno),
  };

/** true si el juego tiene motor y, por lo tanto, ranking. */
export function isPlayable(id: GameId): boolean {
  return GAME_LOADERS[id] !== undefined;
}
