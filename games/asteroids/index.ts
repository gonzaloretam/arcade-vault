import type { GameModule } from "@/games/types";
import { HEIGHT, INITIAL_LIVES, WIDTH } from "./constants";
import { createEngine } from "./engine";
import { SKINS } from "./skins";

export const asteroids: GameModule = {
  width: WIDTH,
  height: HEIGHT,
  initialHud: { score: 0, lives: INITIAL_LIVES, level: 1 },
  controls: [
    { keys: "← →", action: "Girar" },
    { keys: "↑", action: "Propulsar" },
    { keys: "ESPACIO", action: "Disparar" },
    { keys: "P", action: "Pausar y reanudar" },
  ],
  skins: SKINS,
  create: createEngine,
};
