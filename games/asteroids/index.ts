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
  touch: {
    type: "buttons",
    hints: [
      { keys: "← →", action: "Girar" },
      { keys: "↑", action: "Propulsar" },
      { keys: "FUEGO", action: "Disparar" },
    ],
    buttons: [
      {
        slot: "left",
        action: "left",
        text: "←",
        label: "Girar a la izquierda",
      },
      {
        slot: "right",
        action: "right",
        text: "→",
        label: "Girar a la derecha",
      },
      { slot: "primary", action: "fire", text: "FUEGO", label: "Disparar" },
      { slot: "secondary", action: "thrust", text: "↑", label: "Propulsar" },
    ],
  },
  skins: SKINS,
  create: createEngine,
};
