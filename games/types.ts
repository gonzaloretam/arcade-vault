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

/** Posición en la botonera: cruceta a la izquierda, acciones a la derecha. */
export type TouchSlot =
  "up" | "down" | "left" | "right" | "primary" | "secondary";

export type TouchButton = {
  slot: TouchSlot;
  /** Lo que reciben `press` y `release`. */
  action: string;
  /** Símbolo o palabra corta que se ve en el botón. */
  text: string;
  /** Nombre accesible. */
  label: string;
};

export type TouchControls = {
  /** Reemplaza a `controls` en la pantalla de inicio de dispositivos táctiles; mismo formato. */
  hints: { keys: string; action: string }[];
} & (
  | { type: "buttons"; buttons: readonly TouchButton[] }
  /** `tapAction` se envía con `press` y `release` al tocar sin arrastrar. */
  | { type: "drag"; tapAction: string }
);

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
  /** Obligatorios si el módulo declara `touch`. Fuera de una partida en curso no hacen nada. */
  press?: (action: string) => void;
  release?: (action: string) => void;
  /** Obligatorio con `type: "drag"`. Desplazamiento horizontal en unidades lógicas del canvas. */
  drag?: (dx: number) => void;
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
  /** Sin definir: en dispositivos táctiles se avisa que el juego requiere teclado. */
  touch?: TouchControls;
  /** Al menos `clasico`, `neon` y `retro`. Sin definir: no se muestra el selector. */
  skins?: readonly GameSkin[];
  /** `skinId` solo llega si el módulo declara `skins`. */
  create: (
    canvas: HTMLCanvasElement,
    callbacks: GameCallbacks,
    skinId?: string,
  ) => GameEngine;
};
