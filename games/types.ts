export type GameHud = {
  score: number;
  /** Sin definir en juegos sin vidas: el HUD omite VIDAS. */
  lives?: number;
  level: number;
};

export type GameCallbacks = {
  /** Solo se llama cuando cambia algún valor. */
  onHud: (hud: GameHud) => void;
  /** Una vez por partida. */
  onGameOver: (score: number) => void;
};

export type GameEngine = {
  /** Partida nueva; también reinicia. */
  start: () => void;
  pause: () => void;
  resume: () => void;
  /**
   * Obligatorio si el módulo declara `skins`. Cambia el aspecto sin alterar la partida;
   * en pausa, además, redibuja el cuadro actual.
   */
  setSkin?: (skinId: string) => void;
  /** Cancela el frame y quita los listeners; idempotente. */
  destroy: () => void;
};

export type GameSkin = {
  /** Se guarda en localStorage: no cambiarlo después de publicar. */
  id: string;
  /** Texto del selector, en mayúsculas. */
  name: string;
};

/** Skin por defecto de todo juego que declare `skins`. */
export const DEFAULT_SKIN = "clasico";

export type GameModule = {
  width: number;
  height: number;
  /** HUD antes de empezar la partida. */
  initialHud: GameHud;
  /** `keys` separa teclas con espacios: "← →" se muestra como dos teclas. */
  controls: { keys: string; action: string }[];
  /** Al menos `clasico`, `neon` y `retro`. Sin definir: no se muestra el selector. */
  skins?: readonly GameSkin[];
  /** `skinId` solo llega si el módulo declara `skins`. */
  create: (
    canvas: HTMLCanvasElement,
    callbacks: GameCallbacks,
    skinId?: string,
  ) => GameEngine;
};
