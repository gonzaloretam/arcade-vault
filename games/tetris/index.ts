import type { GameModule } from "@/games/types";
import { HEIGHT, WIDTH } from "./constants";
import { createEngine } from "./engine";

export const tetris: GameModule = {
  width: WIDTH,
  height: HEIGHT,
  initialHud: { score: 0, level: 1 },
  controls: [
    { keys: "← →", action: "Mover" },
    { keys: "↑ X", action: "Girar" },
    { keys: "↓", action: "Bajar rápido" },
    { keys: "ESPACIO", action: "Caída instantánea" },
    { keys: "P", action: "Pausar y reanudar" },
  ],
  create: createEngine,
};
