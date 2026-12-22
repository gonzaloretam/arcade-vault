/** Área lógica; el CSS escala el canvas. */
export const WIDTH = 800;
export const HEIGHT = 600;

/** Paleta de app/globals.css, fija aquí porque el canvas no resuelve variables CSS. */
export const COLORS = {
  background: "#000",
  ship: "#00f5ff",
  asteroid: "#b48aff",
  bullet: "#f5ff00",
  flame: "#ff006e",
  powerUp: "#00ff88",
} as const;

export const MAX_DT = 0.05;

export const INITIAL_LIVES = 3;
export const RESPAWN_DELAY = 2;
export const GAME_OVER_DELAY = 1.2;

export const SHIP = {
  radius: 12,
  nose: 21,
  rotation: 3.5, // rad/s
  thrust: 260, // px/s²
  drag: 0.987, // por cuadro a 60 Hz
  invincibility: 3,
  shootCooldown: 0.2,
} as const;

export const BULLET = { speed: 520, ttl: 1.1, radius: 2 } as const;

export type AsteroidSize = 1 | 2 | 3;

export const ASTEROIDS: Record<
  AsteroidSize,
  { radius: number; speed: number; points: number }
> = {
  1: { radius: 16, speed: 85, points: 100 },
  2: { radius: 30, speed: 55, points: 50 },
  3: { radius: 50, speed: 32, points: 20 },
};

/** Distancia mínima al centro al crear asteroides. */
export const SAFE_DISTANCE = 130;
/** El polígono es irregular: la nave choca con un radio algo menor. */
export const ASTEROID_HIT_FACTOR = 0.82;

export const POWER_UP = {
  radius: 12,
  ttl: 12,
  duration: 5,
  dropChance: 0.15,
  guaranteedKills: 5,
  tripleSpread: 0.18,
} as const;

/** Asteroides grandes por nivel: 4, 5, 6… */
export const asteroidsForLevel = (level: number) => 3 + level;
