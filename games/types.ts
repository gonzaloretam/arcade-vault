export type GameHud = { score: number; lives: number; level: number };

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
  /** Cancela el frame y quita los listeners; idempotente. */
  destroy: () => void;
};

export type GameModule = {
  width: number;
  height: number;
  /** `keys` separa teclas con espacios: "← →" se muestra como dos teclas. */
  controls: { keys: string; action: string }[];
  create: (canvas: HTMLCanvasElement, callbacks: GameCallbacks) => GameEngine;
};
