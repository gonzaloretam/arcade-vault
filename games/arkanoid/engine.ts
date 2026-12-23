import type { GameCallbacks, GameEngine, GameHud } from "@/games/types";
import {
  BALL_SIZE,
  BALL_SPEED,
  BLOCK,
  BLOCK_COLORS,
  BLOCK_POINTS,
  BREAK_DURATION,
  COLORS,
  GAME_OVER_DELAY,
  GAME_OVER_DIM,
  HEIGHT,
  INITIAL_LIVES,
  LAUNCH_DIRECTION,
  MAX_DT,
  MAX_STEP,
  PADDLE,
  WIDTH,
  speedForLevel,
} from "./constants";
import { blocksForLevel, type Block } from "./levels";
import { createSounds } from "./sounds";

type Break = Block & { elapsed: number };

const HELD_ACTIONS = new Set(["left", "right"]);

const KEY_ACTIONS: Partial<Record<string, string>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  Space: "launch",
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Superficie de contacto por eje; negativa o cero si no se tocan. */
const overlap = (a: number, aSize: number, b: number, bSize: number) =>
  Math.min(a + aSize, b + bSize) - Math.max(a, b);

export function createEngine(
  canvas: HTMLCanvasElement,
  { onHud, onGameOver }: GameCallbacks,
): GameEngine {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx = context;
  const sounds = createSounds();

  let paddleX = 0;
  const ball = { x: 0, y: 0, vx: 0, vy: 0 };
  /** Pegada a la paleta, a la espera del saque. */
  let ballHeld = true;
  let blocks: Block[] = [];
  let breaks: Break[] = [];
  let hud: Required<GameHud> = { score: 0, lives: INITIAL_LIVES, level: 1 };
  let sentHud: GameHud | null = null;

  let state: "idle" | "playing" | "dying" = "idle";
  let stateTimer = 0;

  const held = new Set<string>();
  let frame: number | null = null;
  let lastTime: number | null = null;

  /* ---------- Entrada ---------- */

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const action = KEY_ACTIONS[e.code];
    if (!action) return;
    // Con el foco en un botón o enlace, ESPACIO lo activa
    if (
      action === "launch" &&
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

  function press(action: string) {
    if (frame === null || state !== "playing") return;
    if (action === "launch") launch();
    else if (HELD_ACTIONS.has(action)) held.add(action);
  }

  function release(action: string) {
    held.delete(action);
  }

  function drag(dx: number) {
    if (frame === null || state !== "playing") return;
    movePaddle(paddleX + dx);
  }

  function pointPaddle(e: PointerEvent) {
    if (e.pointerType === "touch" || state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) return;
    const x = ((e.clientX - rect.left) * WIDTH) / rect.width;
    movePaddle(x - PADDLE.width / 2);
  }

  function onPointerMove(e: PointerEvent) {
    // El navegador emite uno sin desplazamiento al cerrar la pantalla de pausa
    if (e.movementX === 0 && e.movementY === 0) return;
    pointPaddle(e);
  }

  function onPointerDown(e: PointerEvent) {
    if (e.pointerType === "touch" || e.button !== 0) return;
    launch();
  }

  /* ---------- Reglas ---------- */

  function emitHud() {
    if (
      sentHud &&
      sentHud.score === hud.score &&
      sentHud.lives === hud.lives &&
      sentHud.level === hud.level
    )
      return;
    sentHud = { ...hud };
    onHud(sentHud);
  }

  function followPaddle() {
    ball.x = paddleX + (PADDLE.width - BALL_SIZE) / 2;
    ball.y = PADDLE.y - BALL_SIZE;
  }

  function movePaddle(x: number) {
    paddleX = clamp(x, 0, WIDTH - PADDLE.width);
    if (ballHeld) followPaddle();
  }

  function holdBall() {
    ballHeld = true;
    ball.vx = 0;
    ball.vy = 0;
    followPaddle();
  }

  function launch() {
    if (state !== "playing" || !ballHeld) return;
    const speed = BALL_SPEED * speedForLevel(hud.level);
    ball.vx = LAUNCH_DIRECTION.x * speed;
    ball.vy = LAUNCH_DIRECTION.y * speed;
    ballHeld = false;
  }

  function beginLevel(level: number) {
    hud.level = level;
    blocks = blocksForLevel(level);
    holdBall();
  }

  function loseBall() {
    hud.lives--;
    if (hud.lives > 0) {
      holdBall();
    } else {
      state = "dying";
      stateTimer = GAME_OVER_DELAY;
      held.clear();
    }
  }

  function hitWalls() {
    let hit = false;
    if (ball.x <= 0 && ball.vx < 0) {
      ball.x = 0;
      ball.vx = -ball.vx;
      hit = true;
    } else if (ball.x >= WIDTH - BALL_SIZE && ball.vx > 0) {
      ball.x = WIDTH - BALL_SIZE;
      ball.vx = -ball.vx;
      hit = true;
    }
    if (ball.y <= 0 && ball.vy < 0) {
      ball.y = 0;
      ball.vy = -ball.vy;
      hit = true;
    }
    if (hit) sounds.play("bounce");
  }

  function hitPaddle() {
    const bottom = ball.y + BALL_SIZE;
    if (
      ball.vy <= 0 ||
      bottom < PADDLE.y ||
      bottom > PADDLE.y + PADDLE.height + PADDLE.catchMargin ||
      overlap(ball.x, BALL_SIZE, paddleX, PADDLE.width) <= 0
    )
      return;

    const half = PADDLE.width / 2;
    const offset = ball.x + BALL_SIZE / 2 - (paddleX + half);
    const angle = clamp(offset / half, -1, 1) * PADDLE.maxAngle;
    const speed = BALL_SPEED * speedForLevel(hud.level);
    ball.y = PADDLE.y - BALL_SIZE;
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
    sounds.play("bounce");
  }

  /** Rompe solo el bloque con mayor superficie de contacto. */
  function hitBlocks() {
    let hit: { block: Block; dx: number; dy: number } | null = null;
    for (const block of blocks) {
      const dx = overlap(ball.x, BALL_SIZE, block.x, BLOCK.width);
      const dy = overlap(ball.y, BALL_SIZE, block.y, BLOCK.height);
      if (dx <= 0 || dy <= 0) continue;
      if (!hit || dx * dy > hit.dx * hit.dy) hit = { block, dx, dy };
    }
    if (!hit) return;

    // Sale por el eje en el que entró menos y se aleja del bloque
    const { block, dx, dy } = hit;
    if (dx < dy) {
      const fromLeft = ball.x + BALL_SIZE / 2 < block.x + BLOCK.width / 2;
      ball.x = fromLeft ? block.x - BALL_SIZE : block.x + BLOCK.width;
      ball.vx = fromLeft ? -Math.abs(ball.vx) : Math.abs(ball.vx);
    } else {
      const fromTop = ball.y + BALL_SIZE / 2 < block.y + BLOCK.height / 2;
      ball.y = fromTop ? block.y - BALL_SIZE : block.y + BLOCK.height;
      ball.vy = fromTop ? -Math.abs(ball.vy) : Math.abs(ball.vy);
    }

    blocks = blocks.filter((other) => other !== block);
    breaks.push({ ...block, elapsed: 0 });
    hud.score += BLOCK_POINTS * hud.level;
    sounds.play("break");
    if (blocks.length === 0) beginLevel(hud.level + 1);
  }

  function updatePaddle(dt: number) {
    const direction = Number(held.has("right")) - Number(held.has("left"));
    if (direction === 0) return;
    movePaddle(
      paddleX + direction * PADDLE.speed * speedForLevel(hud.level) * dt,
    );
  }

  /** Avanza en subpasos para no atravesar la paleta ni los bloques. */
  function updateBall(dt: number) {
    const distance = Math.hypot(ball.vx, ball.vy) * dt;
    const steps = Math.ceil(distance / MAX_STEP);
    // Perder la pelota o completar el nivel la devuelve a la paleta
    for (let i = 0; i < steps && !ballHeld; i++) {
      ball.x += (ball.vx * dt) / steps;
      ball.y += (ball.vy * dt) / steps;
      hitWalls();
      hitPaddle();
      hitBlocks();
      if (ball.y > HEIGHT) {
        loseBall();
        return;
      }
    }
  }

  function update(dt: number) {
    for (const item of breaks) item.elapsed += dt;
    breaks = breaks.filter(({ elapsed }) => elapsed < BREAK_DURATION);

    if (state === "dying") {
      stateTimer -= dt;
      if (stateTimer <= 0) state = "idle";
      return;
    }

    updatePaddle(dt);
    updateBall(dt);
  }

  /* ---------- Dibujo ---------- */

  function clear() {
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  /** Paredes y techo; abajo queda abierto. */
  function drawField() {
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 4;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(2, HEIGHT);
    ctx.lineTo(2, 2);
    ctx.lineTo(WIDTH - 2, 2);
    ctx.lineTo(WIDTH - 2, HEIGHT);
    ctx.stroke();
  }

  /** Brillo con un trazo ancho translúcido, relleno tenue y borde nítido. */
  function drawBlock({ x, y, color }: Block) {
    const left = x + BLOCK.margin;
    const top = y + BLOCK.margin;
    const width = BLOCK.width - BLOCK.margin * 2;
    const height = BLOCK.height - BLOCK.margin * 2;
    ctx.strokeStyle = BLOCK_COLORS[color];
    ctx.fillStyle = BLOCK_COLORS[color];
    ctx.lineJoin = "round";

    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 6;
    ctx.strokeRect(left + 3, top + 3, width - 6, height - 6);
    ctx.globalAlpha = 0.45;
    ctx.fillRect(left + 1, top + 1, width - 2, height - 2);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 2;
    ctx.strokeRect(left + 1, top + 1, width - 2, height - 2);
  }

  /** Contorno del bloque, que crece y se desvanece. */
  function drawBreak({ x, y, color, elapsed }: Break) {
    const progress = elapsed / BREAK_DURATION;
    const grow = progress * 10 - BLOCK.margin;
    ctx.strokeStyle = BLOCK_COLORS[color];
    ctx.lineJoin = "round";
    const outline = (alpha: number, lineWidth: number) => {
      ctx.globalAlpha = alpha * (1 - progress);
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(
        x - grow,
        y - grow,
        BLOCK.width + grow * 2,
        BLOCK.height + grow * 2,
      );
    };
    outline(0.3, 8);
    outline(1, 2);
    ctx.globalAlpha = 1;
  }

  function drawPaddle() {
    const { width, height, y, tip } = PADDLE;
    const shape = () => {
      ctx.beginPath();
      ctx.roundRect(paddleX, y, width, height, 5);
    };

    ctx.strokeStyle = COLORS.paddle;
    ctx.lineWidth = 8;
    ctx.globalAlpha = 0.2;
    shape();
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.save();
    shape();
    ctx.clip();
    ctx.fillStyle = COLORS.paddle;
    ctx.fillRect(paddleX, y, width, height);
    ctx.fillStyle = COLORS.paddleTip;
    ctx.fillRect(paddleX, y, tip, height);
    ctx.fillRect(paddleX + width - tip, y, tip, height);
    ctx.restore();
  }

  function drawBall() {
    const radius = BALL_SIZE / 2;
    ctx.strokeStyle = COLORS.ball;
    ctx.fillStyle = COLORS.ball;
    ctx.beginPath();
    ctx.arc(ball.x + radius, ball.y + radius, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function draw() {
    clear();
    drawField();
    blocks.forEach(drawBlock);
    breaks.forEach(drawBreak);
    drawPaddle();
    drawBall();
    if (state !== "playing") {
      ctx.globalAlpha = GAME_OVER_DIM;
      clear();
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- Bucle ---------- */

  function loop(ts: number) {
    const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, MAX_DT);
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
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", pointPaddle);
    canvas.addEventListener("pointerdown", onPointerDown);
    frame = requestAnimationFrame(loop);
  }

  function halt() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerleave", pointPaddle);
    canvas.removeEventListener("pointerdown", onPointerDown);
    held.clear();
    sounds.stop();
  }

  clear();

  return {
    start() {
      halt();
      hud = { score: 0, lives: INITIAL_LIVES, level: 1 };
      sentHud = null;
      breaks = [];
      paddleX = (WIDTH - PADDLE.width) / 2;
      beginLevel(1);
      state = "playing";
      emitHud();
      run();
    },
    pause: halt,
    resume() {
      if (state !== "idle") run();
    },
    press,
    release,
    drag,
    destroy() {
      halt();
      state = "idle";
    },
  };
}
