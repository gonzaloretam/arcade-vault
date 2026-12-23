import type { GameCallbacks, GameEngine, GameHud } from "@/games/types";
import {
  BOARD,
  CELL,
  COLORS,
  COLS,
  GAME_OVER_DELAY,
  GHOST_ALPHA,
  HARD_DROP_POINTS,
  HEIGHT,
  LINE_POINTS,
  LINES_X,
  MAX_DT,
  MOVE_DELAY,
  MOVE_REPEAT,
  NEXT_CELLS,
  NEXT_X,
  PIECE_COLORS,
  ROWS,
  SOFT_DROP_POINTS,
  SOFT_DROP_REPEAT,
  WIDTH,
  dropInterval,
  levelForLines,
  type PieceType,
} from "./constants";
import {
  cellsOf,
  createPiece,
  rotate,
  shuffledBag,
  type Piece,
  type Shape,
} from "./pieces";

const ACTIONS = ["left", "right", "down", "rotate", "drop"] as const;
type Action = (typeof ACTIONS)[number];
type Direction = "left" | "right";

const KEY_ACTIONS: Partial<Record<string, Action>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowDown: "down",
  ArrowUp: "rotate",
  KeyX: "rotate",
  Space: "drop",
};

/** Columnas que se prueban, en orden, cuando el giro choca. */
const KICKS = [0, -1, 1, -2, 2];

const emptyRow = () => new Array<PieceType | null>(COLS).fill(null);

export function createEngine(
  canvas: HTMLCanvasElement,
  { onHud, onGameOver }: GameCallbacks,
): GameEngine {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx = context;

  let board: (PieceType | null)[][] = [];
  let bag: PieceType[] = [];
  /** null al terminar: la pieza que no cabe no se dibuja. */
  let current: Piece | null = null;
  let next: PieceType = "I";
  let lines = 0;
  let hud: GameHud = { score: 0, level: 1 };
  let sentHud: GameHud | null = null;

  let state: "idle" | "playing" | "dying" = "idle";
  let stateTimer = 0;
  let dropTimer = 0;

  let queue: Action[] = [];
  /** Direcciones mantenidas; manda la última. */
  let heldMoves: Direction[] = [];
  let moveTimer = 0;
  let downHeld = false;
  let downTimer = 0;

  let frame: number | null = null;
  let lastTime: number | null = null;

  /* ---------- Entrada ---------- */

  function clearInput() {
    queue = [];
    heldMoves = [];
    downHeld = false;
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const action = KEY_ACTIONS[e.code];
    if (!action) return;
    // Con el foco en un botón o enlace, ESPACIO lo activa
    if (
      action === "drop" &&
      e.target instanceof Element &&
      e.target.closest("button, a")
    )
      return;
    e.preventDefault();
    // Las repeticiones no cuentan: una tecla mantenida al pausar no revive al reanudar
    if (!e.repeat) press(action);
  }

  function onKeyUp(e: KeyboardEvent) {
    const action = KEY_ACTIONS[e.code];
    if (action) release(action);
  }

  function press(name: string) {
    const action = ACTIONS.find((known) => known === name);
    if (!action || frame === null || state !== "playing") return;

    queue.push(action);
    if (action === "left" || action === "right") {
      heldMoves = [...heldMoves.filter((held) => held !== action), action];
      moveTimer = MOVE_DELAY;
    } else if (action === "down") {
      downHeld = true;
      downTimer = SOFT_DROP_REPEAT;
    }
  }

  function release(action: string) {
    if (action === "down") downHeld = false;
    if (action !== "left" && action !== "right") return;
    if (heldMoves.at(-1) === action) moveTimer = MOVE_DELAY;
    heldMoves = heldMoves.filter((held) => held !== action);
  }

  /* ---------- Reglas ---------- */

  function emitHud() {
    if (sentHud && sentHud.score === hud.score && sentHud.level === hud.level)
      return;
    sentHud = { ...hud };
    onHud(sentHud);
  }

  function collides(shape: Shape, x: number, y: number) {
    return cellsOf(shape).some(({ col, row }) => {
      const c = x + col;
      const r = y + row;
      return c < 0 || c >= COLS || r >= ROWS || board[r][c] !== null;
    });
  }

  function drawFromBag(): PieceType {
    if (bag.length === 0) bag = shuffledBag();
    return bag.pop()!;
  }

  function spawn() {
    const piece = createPiece(next);
    next = drawFromBag();
    dropTimer = 0;
    if (collides(piece.shape, piece.x, piece.y)) {
      current = null;
      state = "dying";
      stateTimer = GAME_OVER_DELAY;
      clearInput();
    } else {
      current = piece;
    }
  }

  function lock(piece: Piece) {
    for (const { col, row } of cellsOf(piece.shape))
      board[piece.y + row][piece.x + col] = piece.type;

    const remaining = board.filter((row) => row.includes(null));
    const cleared = ROWS - remaining.length;
    if (cleared > 0) {
      board = [...Array.from({ length: cleared }, emptyRow), ...remaining];
      hud.score += LINE_POINTS[cleared] * hud.level;
      lines += cleared;
      hud.level = levelForLines(lines);
    }
    spawn();
  }

  /** Baja una fila o, si está apoyada, fija la pieza. Devuelve true si bajó. */
  function stepDown(piece: Piece): boolean {
    if (collides(piece.shape, piece.x, piece.y + 1)) {
      lock(piece);
      return false;
    }
    piece.y++;
    return true;
  }

  function landingRow({ shape, x, y }: Piece) {
    let row = y;
    while (!collides(shape, x, row + 1)) row++;
    return row;
  }

  function apply(action: Action) {
    if (!current) return;
    const piece = current;
    switch (action) {
      case "left":
      case "right": {
        const x = piece.x + (action === "left" ? -1 : 1);
        if (!collides(piece.shape, x, piece.y)) piece.x = x;
        break;
      }
      case "down":
        if (stepDown(piece)) hud.score += SOFT_DROP_POINTS;
        break;
      case "rotate": {
        const shape = rotate(piece.shape);
        const kick = KICKS.find(
          (dx) => !collides(shape, piece.x + dx, piece.y),
        );
        if (kick !== undefined) {
          piece.shape = shape;
          piece.x += kick;
        }
        break;
      }
      case "drop": {
        const row = landingRow(piece);
        hud.score += (row - piece.y) * HARD_DROP_POINTS;
        piece.y = row;
        lock(piece);
        break;
      }
    }
  }

  function updateInput(dt: number) {
    // Si la partida termina a mitad de la cola, `apply` ignora el resto
    const pending = queue;
    queue = [];
    pending.forEach(apply);

    const direction = heldMoves.at(-1);
    if (direction) {
      moveTimer -= dt;
      while (moveTimer <= 0) {
        apply(direction);
        moveTimer += MOVE_REPEAT;
      }
    }
    if (downHeld) {
      downTimer -= dt;
      while (downTimer <= 0) {
        apply("down");
        downTimer += SOFT_DROP_REPEAT;
      }
    }
  }

  function update(dt: number) {
    if (state === "dying") {
      stateTimer -= dt;
      if (stateTimer <= 0) state = "idle";
      return;
    }

    updateInput(dt);

    dropTimer += dt;
    // `lock` puede cambiar el nivel y reinicia dropTimer con la pieza nueva
    while (current && dropTimer >= dropInterval(hud.level)) {
      dropTimer -= dropInterval(hud.level);
      stepDown(current);
    }
  }

  /* ---------- Dibujo ---------- */

  function clear() {
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  /** Bloque con brillo: un trazo ancho translúcido, relleno tenue y borde nítido. */
  function drawBlock(x: number, y: number, color: string) {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineJoin = "round";

    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 6;
    ctx.strokeRect(x + 4, y + 4, CELL - 8, CELL - 8);
    ctx.globalAlpha = 0.45;
    ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
  }

  function drawGrid() {
    const right = BOARD.x + COLS * CELL;
    const bottom = BOARD.y + ROWS * CELL;
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      ctx.moveTo(BOARD.x + c * CELL, BOARD.y);
      ctx.lineTo(BOARD.x + c * CELL, bottom);
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.moveTo(BOARD.x, BOARD.y + r * CELL);
      ctx.lineTo(right, BOARD.y + r * CELL);
    }
    ctx.stroke();
  }

  /** Marco por fuera del área, para no tapar las celdas del borde. */
  function drawFrame(x: number, y: number, width: number, height: number) {
    ctx.strokeStyle = COLORS.frame;
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);
  }

  function drawText(text: string, x: number, y: number, size: number) {
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x, y);
  }

  function drawBoard(colorOf: (type: PieceType) => string) {
    drawGrid();
    drawFrame(BOARD.x, BOARD.y, COLS * CELL, ROWS * CELL);
    board.forEach((row, r) =>
      row.forEach((type, c) => {
        if (type)
          drawBlock(BOARD.x + c * CELL, BOARD.y + r * CELL, colorOf(type));
      }),
    );
  }

  function drawCurrent(piece: Piece) {
    const color = PIECE_COLORS[piece.type];
    const cells = cellsOf(piece.shape);
    const x = BOARD.x + piece.x * CELL;
    const ghostY = BOARD.y + landingRow(piece) * CELL;

    ctx.fillStyle = color;
    ctx.globalAlpha = GHOST_ALPHA;
    for (const { col, row } of cells)
      ctx.fillRect(
        x + col * CELL + 2,
        ghostY + row * CELL + 2,
        CELL - 4,
        CELL - 4,
      );
    ctx.globalAlpha = 1;

    for (const { col, row } of cells)
      drawBlock(x + col * CELL, BOARD.y + (piece.y + row) * CELL, color);
  }

  function drawSides(colorOf: (type: PieceType) => string) {
    ctx.fillStyle = COLORS.label;
    drawText("LÍNEAS", LINES_X, 44, 20);
    drawText("SIGUIENTE", NEXT_X, 44, 20);
    ctx.fillStyle = COLORS.lines;
    drawText(String(lines), LINES_X, 88, 40);

    const side = NEXT_CELLS * CELL;
    const top = 70;
    drawFrame(NEXT_X - side / 2, top, side, side);

    // Centrada por las celdas ocupadas, no por la matriz
    const cells = cellsOf(createPiece(next).shape);
    const firstRow = Math.min(...cells.map(({ row }) => row));
    const lastRow = Math.max(...cells.map(({ row }) => row));
    const columns = Math.max(...cells.map(({ col }) => col)) + 1;
    const x = NEXT_X - (columns * CELL) / 2;
    const y = top + side / 2 - ((firstRow + lastRow + 1) * CELL) / 2;
    for (const { col, row } of cells)
      drawBlock(x + col * CELL, y + row * CELL, colorOf(next));
  }

  function draw() {
    const colorOf = (type: PieceType) =>
      state === "playing" ? PIECE_COLORS[type] : COLORS.gameOver;
    clear();
    drawBoard(colorOf);
    if (current) drawCurrent(current);
    drawSides(colorOf);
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
    window.addEventListener("keyup", onKeyUp);
    frame = requestAnimationFrame(loop);
  }

  function halt() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    clearInput();
  }

  clear();

  return {
    start() {
      halt();
      board = Array.from({ length: ROWS }, emptyRow);
      bag = [];
      lines = 0;
      hud = { score: 0, level: 1 };
      sentHud = null;
      state = "playing";
      next = drawFromBag();
      spawn();
      emitHud();
      run();
    },
    pause: halt,
    resume() {
      if (state !== "idle") run();
    },
    press,
    release,
    destroy() {
      halt();
      state = "idle";
    },
  };
}
