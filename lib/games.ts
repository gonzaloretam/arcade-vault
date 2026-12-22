export type GameId =
  "snake" | "arkanoid" | "tetris" | "pacman" | "invaders" | "asteroids";

export type Game = {
  id: GameId;
  title: string;
  category: string;
  icon: string;
  color: string;
  short: string;
  long: string;
};

export type ScoreEntry = {
  name: string;
  score: number;
  date: string;
  guest?: boolean;
};

export const GAMES: Game[] = [
  {
    id: "snake",
    title: "Snake",
    category: "Clásico",
    icon: "🐍",
    color: "#00f5ff",
    short: "Come, crece y no choques contigo mismo.",
    long: "Guía a la serpiente por la cuadrícula devorando manzanas. Cada una te hace más larga y más rápida. Usa las flechas del teclado o desliza en pantalla táctil.",
  },
  {
    id: "arkanoid",
    title: "Arkanoid",
    category: "Acción",
    icon: "🧱",
    color: "#ff006e",
    short: "Rompe todos los ladrillos con la pelota.",
    long: "Mueve la paleta con las flechas o el ratón y evita que la pelota caiga. Destruye todos los ladrillos para pasar de nivel.",
  },
  {
    id: "tetris",
    title: "Tetris",
    category: "Puzzle",
    icon: "🟪",
    color: "#f5ff00",
    short: "Encaja piezas y completa líneas.",
    long: "Gira y ubica las piezas que caen para completar filas. Cuanto más resistas, más rápido caen.",
  },
  {
    id: "pacman",
    title: "Pac-Man",
    category: "Laberinto",
    icon: "👻",
    color: "#ffb000",
    short: "Come puntos y escapa de los fantasmas.",
    long: "Recorre el laberinto comiendo todos los puntos. Los fantasmas te persiguen: usa las píldoras de poder.",
  },
  {
    id: "invaders",
    title: "Space Invaders",
    category: "Acción",
    icon: "👾",
    color: "#7dff4a",
    short: "Defiende la Tierra de la invasión alienígena.",
    long: "Dispara a las oleadas de invasores antes de que lleguen al suelo. Protégete tras los escudos.",
  },
  {
    id: "asteroids",
    title: "Asteroids",
    category: "Espacial",
    icon: "☄️",
    color: "#b48aff",
    short: "Pilota tu nave entre rocas espaciales.",
    long: "Gira, acelera y dispara a los asteroides. Cada roca grande se divide en fragmentos más rápidos.",
  },
];

export function getGame(id: string): Game | undefined {
  return GAMES.find((g) => g.id === id);
}

/** Fechas del seed: 2026-12-01, 2026-12-03, ... (1 + i*2). */
function seed(rows: [string, number][]): ScoreEntry[] {
  return rows.map(([name, score], i) => ({
    name,
    score,
    date: `2026-12-${String(1 + i * 2).padStart(2, "0")}`,
  }));
}

/**
 * snake/arkanoid: SEED de la plantilla.
 * Resto: FAKE × (11 - i) × multiplicador (tetris 900, pacman 1500, invaders 700, asteroids 400), fijado aquí.
 */
export const SEED_SCORES: Record<GameId, ScoreEntry[]> = {
  snake: seed([
    ["NEO", 420],
    ["ZAFIRO", 310],
    ["PIXELA", 270],
    ["TORO", 190],
    ["LUZ", 150],
    ["MAX", 120],
    ["KIRA", 90],
    ["ONDA", 70],
    ["RAY", 50],
    ["DOT", 30],
  ]),
  arkanoid: seed([
    ["PIXELA", 5400],
    ["NEO", 4200],
    ["TORO", 3300],
    ["LUZ", 2500],
    ["KIRA", 2100],
    ["MAX", 1700],
    ["RAY", 1200],
    ["ONDA", 900],
    ["DOT", 600],
    ["ZAFIRO", 300],
  ]),
  tetris: seed([
    ["NEO", 9900],
    ["ZAFIRO", 9000],
    ["PIXELA", 8100],
    ["TORO", 7200],
    ["LUZ", 6300],
    ["MAX", 5400],
    ["KIRA", 4500],
    ["ONDA", 3600],
    ["RAY", 2700],
    ["DOT", 1800],
  ]),
  pacman: seed([
    ["NEO", 16500],
    ["ZAFIRO", 15000],
    ["PIXELA", 13500],
    ["TORO", 12000],
    ["LUZ", 10500],
    ["MAX", 9000],
    ["KIRA", 7500],
    ["ONDA", 6000],
    ["RAY", 4500],
    ["DOT", 3000],
  ]),
  invaders: seed([
    ["NEO", 7700],
    ["ZAFIRO", 7000],
    ["PIXELA", 6300],
    ["TORO", 5600],
    ["LUZ", 4900],
    ["MAX", 4200],
    ["KIRA", 3500],
    ["ONDA", 2800],
    ["RAY", 2100],
    ["DOT", 1400],
  ]),
  asteroids: seed([
    ["NEO", 4400],
    ["ZAFIRO", 4000],
    ["PIXELA", 3600],
    ["TORO", 3200],
    ["LUZ", 2800],
    ["MAX", 2400],
    ["KIRA", 2000],
    ["ONDA", 1600],
    ["RAY", 1200],
    ["DOT", 800],
  ]),
};

export const formatScore = (n: number) => n.toLocaleString("es");
