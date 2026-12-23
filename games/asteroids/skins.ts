import { DEFAULT_SKIN, type GameSkin } from "@/games/types";

export type AsteroidsSkin = GameSkin & {
  colors: {
    background: string;
    ship: string;
    asteroid: string;
    bullet: string;
    flame: string;
    powerUp: string;
  };
  /** Multiplica el grosor base de cada trazo. */
  lineScale: number;
  /** Trazos translúcidos bajo el nítido, en orden de dibujo; `scale` multiplica el grosor base. */
  glow: readonly { scale: number; alpha: number }[];
};

/** Clave de color: las partículas la guardan para seguir a la skin activa. */
export type SkinColor = keyof AsteroidsSkin["colors"];

/** Paleta de app/globals.css, fija aquí porque el canvas no resuelve variables CSS. */
const CLASICO: AsteroidsSkin = {
  id: DEFAULT_SKIN,
  name: "CLÁSICO",
  colors: {
    background: "#000",
    ship: "#00f5ff",
    asteroid: "#b48aff",
    bullet: "#f5ff00",
    flame: "#ff006e",
    powerUp: "#00ff88",
  },
  lineScale: 1,
  glow: [{ scale: 4, alpha: 0.25 }],
};

/** Fondo violeta, tonos saturados y doble halo. */
const NEON: AsteroidsSkin = {
  id: "neon",
  name: "NEON",
  colors: {
    background: "#10002e",
    ship: "#00ffff",
    asteroid: "#ff3df2",
    bullet: "#ffff00",
    flame: "#ff5a00",
    powerUp: "#00ff40",
  },
  lineScale: 1.5,
  glow: [
    { scale: 9, alpha: 0.15 },
    { scale: 5, alpha: 0.35 },
  ],
};

/** Monitor vectorial de fósforo blanco azulado: solo intensidades, sin halo. */
const RETRO: AsteroidsSkin = {
  id: "retro",
  name: "RETRO",
  colors: {
    background: "#000000",
    ship: "#c4d4f0",
    asteroid: "#8c9cba",
    bullet: "#ffffff",
    flame: "#6a7a99",
    powerUp: "#ffffff",
  },
  lineScale: 1,
  glow: [],
};

/** En el orden del selector. */
export const SKINS: readonly AsteroidsSkin[] = [CLASICO, NEON, RETRO];

/** La skin pedida o, si no existe, `clasico`. */
export function getSkin(id?: string): AsteroidsSkin {
  return SKINS.find((skin) => skin.id === id) ?? CLASICO;
}
