import type { GameModule } from "@/games/types";
import type { GameId } from "@/lib/games";

/** Carga diferida por juego. Un juego sin entrada sigue mostrando el placeholder. */
export const GAME_LOADERS: Partial<Record<GameId, () => Promise<GameModule>>> =
  {
    asteroids: () => import("@/games/asteroids").then((m) => m.asteroids),
  };
