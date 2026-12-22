import type { GameModule } from "@/games/types";
import { HEIGHT, WIDTH } from "./constants";
import { createEngine } from "./engine";

export const asteroids: GameModule = {
  width: WIDTH,
  height: HEIGHT,
  controls: [
    { keys: "← →", action: "Girar" },
    { keys: "↑", action: "Propulsar" },
    { keys: "ESPACIO", action: "Disparar" },
    { keys: "P", action: "Pausar y reanudar" },
  ],
  create: createEngine,
};
