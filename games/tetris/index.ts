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
  touch: {
    type: "buttons",
    hints: [
      { keys: "← →", action: "Mover" },
      { keys: "↓", action: "Bajar rápido" },
      { keys: "GIRAR", action: "Girar" },
      { keys: "CAER", action: "Caída instantánea" },
    ],
    buttons: [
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
      { slot: "down", action: "down", text: "↓", label: "Bajar rápido" },
      { slot: "primary", action: "rotate", text: "GIRAR", label: "Girar" },
      {
        slot: "secondary",
        action: "drop",
        text: "CAER",
        label: "Caída instantánea",
      },
    ],
  },
  create: createEngine,
};
