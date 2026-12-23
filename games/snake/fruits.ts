/** Fila en pixel-art de fruits.png: todos los recortes comparten `y` y alto. */
export const FRUIT_Y = 136;
export const FRUIT_HEIGHT = 160;

/** A esta escala, cada píxel del dibujo ocupa 2 px del canvas. */
export const FRUIT_SCALE = 0.2;

/** Recortes horizontales de fruits.png. */
export const FRUITS = {
  apple: { x: 34, width: 110 },
  banana: { x: 186, width: 150 },
  pineapple: { x: 378, width: 110 },
  grape: { x: 540, width: 130 },
  pumpkin: { x: 712, width: 130 },
  turnip: { x: 894, width: 110 },
  eggplant: { x: 1066, width: 110 },
  strawberry: { x: 1228, width: 130 },
  cherry: { x: 1400, width: 130 },
  carrot: { x: 1582, width: 110 },
  mushroom: { x: 1734, width: 150 },
  broccoli: { x: 1906, width: 150 },
  watermelon: { x: 2068, width: 170 },
  pepper: { x: 2250, width: 140 },
  kiwi: { x: 2432, width: 130 },
  lemon: { x: 2604, width: 130 },
  orange: { x: 2786, width: 110 },
  peach: { x: 2948, width: 130 },
  peanut: { x: 3110, width: 150 },
  raspberry: { x: 3302, width: 110 },
  tomato: { x: 3454, width: 150 },
  bowl: { x: 3637, width: 130 },
} as const;

export type FruitType = keyof typeof FRUITS;

export const FRUIT_TYPES = Object.keys(FRUITS) as FruitType[];
