import type { GameModule } from "@/games/types";
import { HEIGHT, WIDTH } from "./constants";
import { createSnake } from "./engine";

/** `create` es síncrono: la imagen se carga antes. Si falla, la promesa se rechaza. */
export async function loadSnake(): Promise<GameModule> {
  const sheet = new Image();
  sheet.src = "/assets/snake/fruits.png";
  await sheet.decode();

  return {
    width: WIDTH,
    height: HEIGHT,
    initialHud: { score: 0, level: 1 },
    controls: [
      { keys: "↑ ↓ ← →", action: "Girar" },
      { keys: "W A S D", action: "Girar" },
      { keys: "P", action: "Pausar y reanudar" },
    ],
    touch: {
      type: "buttons",
      hints: [{ keys: "↑ ↓ ← →", action: "Girar" }],
      buttons: [
        { slot: "up", action: "up", text: "↑", label: "Girar hacia arriba" },
        { slot: "down", action: "down", text: "↓", label: "Girar hacia abajo" },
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
      ],
    },
    create: createSnake(sheet),
  };
}
