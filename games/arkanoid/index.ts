import type { GameModule } from "@/games/types";
import { HEIGHT, INITIAL_LIVES, WIDTH } from "./constants";
import { createEngine } from "./engine";

export const arkanoid: GameModule = {
  width: WIDTH,
  height: HEIGHT,
  initialHud: { score: 0, lives: INITIAL_LIVES, level: 1 },
  controls: [
    { keys: "← → RATÓN", action: "Mover la paleta" },
    { keys: "ESPACIO CLIC", action: "Lanzar la pelota" },
    { keys: "P", action: "Pausar y reanudar" },
  ],
  touch: {
    type: "drag",
    tapAction: "launch",
    hints: [
      { keys: "DESLIZAR", action: "Mover la paleta" },
      { keys: "TOCAR", action: "Lanzar la pelota" },
    ],
  },
  create: createEngine,
};
