import type { GameHud, GameModule } from "@/games/types";
import {
  BOARD,
  CELL,
  COLORS,
  COLS,
  FRUIT_POINTS,
  GAME_OVER_DELAY,
  HEIGHT,
  INITIAL_SNAKE,
  MAX_DT,
  MAX_TURNS,
  ROWS,
  WIDTH,
  levelForFruits,
  stepInterval,
  type Cell,
} from "./constants";
import {
  FRUITS,
  FRUIT_HEIGHT,
  FRUIT_SCALE,
  FRUIT_TYPES,
  FRUIT_Y,
  type FruitType,
} from "./fruits";

type Direction = "up" | "down" | "left" | "right";
type Fruit = Cell & { type: FruitType };

const VECTORS: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const KEY_DIRECTIONS: Partial<Record<string, Direction>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

const isDirection = (action: string): action is Direction =>
  Object.hasOwn(VECTORS, action);
const isHorizontal = (direction: Direction) => VECTORS[direction].x !== 0;
const sameCell = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;
const pick = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

/** Centro de una celda en el canvas. */
const centerOf = ({ col, row }: Cell) => ({
  x: BOARD.x + (col + 0.5) * CELL,
  y: BOARD.y + (row + 0.5) * CELL,
});

/** `sheet` es fruits.png ya decodificada. */
export function createSnake(sheet: HTMLImageElement): GameModule["create"] {
  return (canvas, { onHud, onGameOver }) => {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D no disponible");
    const ctx = context;

    /** De la cabeza a la cola. */
    let snake: Cell[] = [];
    let direction: Direction = "right";
    let turns: Direction[] = [];
    /** null con el tablero lleno. */
    let fruit: Fruit | null = null;
    let eaten = 0;
    let hud: GameHud = { score: 0, level: 1 };
    let sentHud: GameHud | null = null;

    let state: "idle" | "playing" | "dying" = "idle";
    let stateTimer = 0;
    let stepTimer = 0;
    let crashed = false;

    let frame: number | null = null;
    let lastTime: number | null = null;

    /* ---------- Entrada ---------- */

    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const turn = KEY_DIRECTIONS[e.code];
      if (!turn) return;
      e.preventDefault();
      if (!e.repeat) press(turn);
    }

    function press(action: string) {
      if (!isDirection(action) || frame === null) return;
      if (state !== "playing" || turns.length >= MAX_TURNS) return;

      // Mismo eje: es la misma dirección o la opuesta
      const last = turns.at(-1) ?? direction;
      if (isHorizontal(action) !== isHorizontal(last)) turns.push(action);
    }

    /* ---------- Reglas ---------- */

    function emitHud() {
      if (sentHud && sentHud.score === hud.score && sentHud.level === hud.level)
        return;
      sentHud = { ...hud };
      onHud(sentHud);
    }

    function nextFruit(previous: FruitType | null): Fruit | null {
      const free: Cell[] = [];
      for (let row = 0; row < ROWS; row++)
        for (let col = 0; col < COLS; col++) {
          const cell = { col, row };
          if (!snake.some((part) => sameCell(part, cell))) free.push(cell);
        }
      if (free.length === 0) return null;
      const type = pick(FRUIT_TYPES.filter((name) => name !== previous));
      return { ...pick(free), type };
    }

    function finish() {
      state = "dying";
      stateTimer = GAME_OVER_DELAY;
      turns = [];
    }

    function step() {
      direction = turns.shift() ?? direction;
      const vector = VECTORS[direction];
      const head = {
        col: snake[0].col + vector.x,
        row: snake[0].row + vector.y,
      };

      const outside =
        head.col < 0 || head.col >= COLS || head.row < 0 || head.row >= ROWS;
      // La última celda se libera en este mismo paso
      const bitten = snake.slice(0, -1).some((part) => sameCell(part, head));
      if (outside || bitten) {
        crashed = true;
        finish();
        return;
      }

      snake.unshift(head);
      if (!fruit || !sameCell(fruit, head)) {
        snake.pop();
        return;
      }

      hud.score += FRUIT_POINTS * hud.level;
      eaten++;
      hud.level = levelForFruits(eaten);
      fruit = nextFruit(fruit.type);
      if (!fruit) finish();
    }

    function update(dt: number) {
      if (state === "dying") {
        stateTimer -= dt;
        if (stateTimer <= 0) state = "idle";
        return;
      }

      stepTimer += dt;
      let interval = stepInterval(hud.level);
      while (state === "playing" && stepTimer >= interval) {
        stepTimer -= interval;
        step();
        interval = stepInterval(hud.level);
      }
    }

    /* ---------- Dibujo ---------- */

    function clear() {
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    function drawBoard() {
      const width = COLS * CELL;
      const height = ROWS * CELL;
      ctx.strokeStyle = COLORS.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < COLS; c++) {
        ctx.moveTo(BOARD.x + c * CELL, BOARD.y);
        ctx.lineTo(BOARD.x + c * CELL, BOARD.y + height);
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.moveTo(BOARD.x, BOARD.y + r * CELL);
        ctx.lineTo(BOARD.x + width, BOARD.y + r * CELL);
      }
      ctx.stroke();

      // Por fuera del área, para no tapar las celdas del borde
      ctx.strokeStyle = COLORS.frame;
      ctx.lineWidth = 2;
      ctx.strokeRect(BOARD.x - 1, BOARD.y - 1, width + 2, height + 2);
    }

    function drawFruit(target: Fruit) {
      const { x: sourceX, width: sourceWidth } = FRUITS[target.type];
      const { x, y } = centerOf(target);
      const width = sourceWidth * FRUIT_SCALE;
      const height = FRUIT_HEIGHT * FRUIT_SCALE;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        sheet,
        sourceX,
        FRUIT_Y,
        sourceWidth,
        FRUIT_HEIGHT,
        x - width / 2,
        y - height / 2,
        width,
        height,
      );
    }

    /** Cuerpo de un solo trazo; el brillo es el mismo trazo, ancho y translúcido. */
    function drawSnake() {
      ctx.beginPath();
      for (const part of snake) {
        const { x, y } = centerOf(part);
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = crashed ? COLORS.crashed : COLORS.body;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = CELL - 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.lineWidth = CELL - 12;
      ctx.stroke();

      const { x, y } = centerOf(snake[0]);
      const side = CELL - 8;
      ctx.fillStyle = crashed ? COLORS.crashed : COLORS.head;
      ctx.beginPath();
      ctx.roundRect(x - side / 2, y - side / 2, side, side, 8);
      ctx.fill();

      // Dos ojos adelantados, uno a cada lado del eje de avance
      const forward = VECTORS[direction];
      ctx.fillStyle = COLORS.eyes;
      for (const offset of [-6, 6]) {
        const eyeX = x + forward.x * 5 + forward.y * offset;
        const eyeY = y + forward.y * 5 + forward.x * offset;
        ctx.fillRect(eyeX - 3, eyeY - 3, 6, 6);
      }
    }

    function draw() {
      clear();
      drawBoard();
      if (fruit) drawFruit(fruit);
      drawSnake();
    }

    /* ---------- Bucle ---------- */

    function loop(ts: number) {
      const dt = lastTime === null ? 0 : Math.min(ts - lastTime, MAX_DT);
      lastTime = ts;
      update(dt);
      draw();
      emitHud();
      if (state === "idle") {
        halt();
        onGameOver(hud.score);
      } else {
        frame = requestAnimationFrame(loop);
      }
    }

    function run() {
      if (frame !== null) return;
      lastTime = null;
      window.addEventListener("keydown", onKeyDown);
      frame = requestAnimationFrame(loop);
    }

    function halt() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      window.removeEventListener("keydown", onKeyDown);
      turns = [];
    }

    clear();

    return {
      start() {
        halt();
        snake = INITIAL_SNAKE.map((part) => ({ ...part }));
        direction = "right";
        eaten = 0;
        hud = { score: 0, level: 1 };
        sentHud = null;
        stepTimer = 0;
        crashed = false;
        fruit = nextFruit(null);
        state = "playing";
        emitHud();
        run();
      },
      pause: halt,
      resume() {
        if (state !== "idle") run();
      },
      press,
      // Cada pulsación es un giro: no hay nada mantenido que soltar
      release() {},
      destroy() {
        halt();
        state = "idle";
      },
    };
  };
}
