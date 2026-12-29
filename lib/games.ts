export type GameId =
  | "snake"
  | "arkanoid"
  | "tetris"
  | "pacman"
  | "invaders"
  | "asteroids"
  | "turno-nocturno";

export type Game = {
  id: GameId;
  title: string;
  category: string;
  icon: string;
  color: string;
  short: string;
  long: string;
};

/** Marca guardada en localStorage. */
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
    long: "Guía a la serpiente por la cuadrícula devorando frutas. Cada una te hace más larga y cada cinco aumentan la velocidad. Usa las flechas, WASD o la cruceta táctil, y no choques con los bordes ni contigo mismo.",
  },
  {
    id: "arkanoid",
    title: "Arkanoid",
    category: "Acción",
    icon: "🧱",
    color: "#ff006e",
    short: "Rompe todos los ladrillos con la pelota.",
    long: "Mueve la paleta con las flechas, el ratón o el dedo y evita que la pelota caiga. Destruye todos los ladrillos para pasar de nivel.",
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
  {
    id: "turno-nocturno",
    title: "Turno Nocturno",
    category: "Acción",
    icon: "📦",
    color: "#ff7a59",
    short: "Entrega los paquetes antes de quedarte sin batería.",
    long: "Eres el robot repartidor de un almacén que nunca duerme. Esquiva montacargas, cruza el foso sobre plataformas magnéticas, entrega en el muelle encendido y vuelve por otro paquete. Usa las flechas, WASD o la cruceta táctil.",
  },
];

export function getGame(id: string): Game | undefined {
  return GAMES.find((g) => g.id === id);
}

/** Con punto de miles también en 4 cifras ("3.200"), que "es" omite por defecto. */
export const formatScore = (n: number) =>
  n.toLocaleString("es", { useGrouping: "always" });
