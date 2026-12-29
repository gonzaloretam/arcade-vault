import type { GameModule } from "@/games/types";
import { HEIGHT, INITIAL_LIVES, WIDTH } from "./constants";
import { createEngine } from "./engine";

export const turnoNocturno: GameModule = {
  width: WIDTH,
  height: HEIGHT,
  initialHud: { score: 0, lives: INITIAL_LIVES, level: 1 },
  controls: [
    { keys: "↑ ↓ ← →", action: "Mover" },
    { keys: "W A S D", action: "Mover" },
    { keys: "↑", action: "Entregar en muelle" },
    { keys: "P", action: "Pausar y reanudar" },
  ],
  touch: {
    type: "buttons",
    hints: [
      { keys: "↑ ↓ ← →", action: "Mover" },
      { keys: "↑", action: "Entregar en muelle" },
    ],
    buttons: [
      {
        slot: "up",
        action: "up",
        text: "↑",
        label: "Mover arriba o entregar",
      },
      { slot: "down", action: "down", text: "↓", label: "Mover hacia abajo" },
      {
        slot: "left",
        action: "left",
        text: "←",
        label: "Mover a la izquierda",
      },
      {
        slot: "right",
        action: "right",
        text: "→",
        label: "Mover a la derecha",
      },
    ],
  },
  create: createEngine,
};
