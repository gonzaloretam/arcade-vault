import type { GameCallbacks, GameEngine, GameHud } from "@/games/types";
import {
  BODY_WIDTH,
  CELL,
  COLS,
  DELIVERIES_PER_SHIFT,
  DELIVERY_RECHARGE,
  DELIVERY_ROW,
  DOCK_WIDTH,
  GAME_OVER_DELAY,
  INITIAL_LIVES,
  LOST_DELAY,
  MAX_ADVANCE,
  MAX_DT,
  POINTS,
  ROWS,
  SHIFT_DELAY,
  START,
  STATION_RECHARGE,
  STEP_EMPTY,
  STEP_LOADED,
  maxBattery,
} from "./constants";
import { clear, drawScene, type Direction } from "./draw";
import {
  VEHICLE_WIDTH,
  objectColumns,
  plantForShift,
  platformState,
  rowSpeed,
  type LaneRow,
  type PitRow,
} from "./plants";

type Position = { col: number; row: number };
type Step = { from: Position; to: Position; time: number; duration: number };

const VECTORS: Record<Direction, Position> = {
  up: { col: 0, row: -1 },
  down: { col: 0, row: 1 },
  left: { col: -1, row: 0 },
  right: { col: 1, row: 0 },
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

/** Parpadeo de los muelles al completar el turno, en segundos. */
const DOCK_BLINK = 0.15;

const isDirection = (action: string): action is Direction =>
  Object.hasOwn(VECTORS, action);
const clampColumn = (col: number) => Math.min(COLS - 1, Math.max(0, col));

export function createEngine(
  canvas: HTMLCanvasElement,
  { onHud, onGameOver }: GameCallbacks,
): GameEngine {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx = context;

  let hud: Required<GameHud> = { score: 0, lives: INITIAL_LIVES, level: 1 };
  let sentHud: GameHud | null = null;

  let state: "idle" | "playing" | "lost" | "shiftDone" | "over" = "idle";
  let stateTimer = 0;

  let plant = plantForShift(1);
  /** Segundos de tráfico del turno: de aquí salen todas las posiciones. */
  let elapsed = 0;
  let deliveries = 0;
  let litDock = 0;

  /** La columna es fraccionaria sobre el foso y las cintas. */
  let robot: Position = { ...START };
  let facing: Direction = "up";
  let loaded = true;
  let battery = maxBattery(1);
  /** Una recarga por trayecto. */
  let stationUsed = false;
  /** Paso en curso; null si el robot está quieto. */
  let step: Step | null = null;
  let queued: Direction | null = null;

  let frame: number | null = null;
  let lastTime: number | null = null;

  /* ---------- Entrada ---------- */

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const direction = KEY_DIRECTIONS[e.code];
    if (!direction) return;
    e.preventDefault();
    if (!e.repeat) press(direction);
  }

  function press(action: string) {
    if (frame === null || state !== "playing" || !isDirection(action)) return;
    queued ??= action;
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

  function spawnRobot() {
    robot = { ...START };
    facing = "up";
    loaded = true;
    battery = maxBattery(hud.level);
    stationUsed = false;
    step = null;
    queued = null;
  }

  function lightDock(previous: number | null) {
    const options = plant.docks
      .map((_, index) => index)
      .filter((index) => index !== previous);
    litDock = options[Math.floor(Math.random() * options.length)];
  }

  function beginShift(shift: number) {
    hud.level = shift;
    plant = plantForShift(shift);
    elapsed = 0;
    deliveries = 0;
    lightDock(null);
    spawnRobot();
  }

  function recharge(seconds: number) {
    battery = Math.min(maxBattery(hud.level), battery + seconds);
  }

  function loseRobot() {
    hud.lives--;
    queued = null;
    state = hud.lives > 0 ? "lost" : "over";
    stateTimer = hud.lives > 0 ? LOST_DELAY : GAME_OVER_DELAY;
  }

  function deliver() {
    const center = robot.col + 0.5;
    const dock = plant.docks[litDock];
    if (!loaded || center < dock || center > dock + DOCK_WIDTH) return;

    hud.score += POINTS.delivery + Math.floor(battery) * POINTS.batterySecond;
    recharge(DELIVERY_RECHARGE);
    loaded = false;
    stationUsed = false;
    deliveries++;

    if (deliveries < DELIVERIES_PER_SHIFT) {
      lightDock(litDock);
      return;
    }
    hud.score += POINTS.shift;
    state = "shiftDone";
    stateTimer = SHIFT_DELAY;
  }

  function beginStep(direction: Direction) {
    if (direction === "up" && robot.row === DELIVERY_ROW) {
      deliver();
      return;
    }
    const vector = VECTORS[direction];
    const to = { col: robot.col + vector.col, row: robot.row + vector.row };
    if (to.row >= ROWS) return;
    if (vector.col !== 0 && (to.col < 0 || to.col > COLS - 1)) return;
    facing = direction;
    step = {
      from: robot,
      to,
      time: 0,
      duration: loaded ? STEP_LOADED : STEP_EMPTY,
    };
  }

  /** Avanza el paso en curso; true si el robot acaba de llegar. */
  function advanceStep(current: Step, dt: number): boolean {
    current.time += dt;
    if (current.time < current.duration) return false;

    const { type } = plant.rows[current.to.row];
    const moving = type === "pit" || type === "belt";
    robot = {
      row: current.to.row,
      col: moving ? current.to.col : clampColumn(Math.round(current.to.col)),
    };
    step = null;
    return true;
  }

  function carryRobot(dt: number) {
    const row = plant.rows[robot.row];
    if (row.type !== "pit" && row.type !== "belt") return;
    const col = robot.col + (row.sense * rowSpeed(row, hud.level) * dt) / CELL;
    robot = { ...robot, col: row.type === "belt" ? clampColumn(col) : col };
  }

  function isHit(row: LaneRow): boolean {
    const left = robot.col + 0.5 - BODY_WIDTH / 2;
    const width = VEHICLE_WIDTH[row.vehicle];
    return objectColumns(row, hud.level, elapsed).some(
      (col) => left < col + width && left + BODY_WIDTH > col,
    );
  }

  function isSupported(row: PitRow): boolean {
    const center = robot.col + 0.5;
    if (center < 0 || center > COLS) return false;
    return objectColumns(row, hud.level, elapsed).some(
      (col, index) =>
        center >= col &&
        center <= col + row.width &&
        platformState(row, index, elapsed) !== "off",
    );
  }

  /** Efecto de la fila sobre el robot quieto; false si lo destruye. */
  function resolveRow(arrived: boolean): boolean {
    const row = plant.rows[robot.row];
    if (row.type === "lane" && isHit(row)) return false;
    if (row.type === "pit" && !isSupported(row)) return false;

    const { station } = plant;
    if (
      arrived &&
      !stationUsed &&
      robot.row === station.row &&
      robot.col === station.col
    ) {
      stationUsed = true;
      recharge(STATION_RECHARGE);
    }
    if (row.type === "shelf" && !loaded) {
      loaded = true;
      stationUsed = false;
      hud.score += POINTS.pickup;
    }
    return true;
  }

  function substep(dt: number) {
    elapsed += dt;
    battery = Math.max(0, battery - dt);

    let arrived = false;
    if (step) arrived = advanceStep(step, dt);
    else carryRobot(dt);

    if ((!step && !resolveRow(arrived)) || battery === 0) {
      loseRobot();
      return;
    }

    if (!step && queued) {
      const direction = queued;
      queued = null;
      beginStep(direction);
    }
  }

  /** Subpasos en los que nada avanza más de `MAX_ADVANCE` píxeles, robot incluido. */
  function updatePlaying(dt: number) {
    const fastest = Math.max(
      CELL / STEP_EMPTY,
      ...plant.rows.map((row) => rowSpeed(row, hud.level)),
    );
    const count = Math.ceil((fastest * dt) / MAX_ADVANCE);
    for (let i = 0; i < count && state === "playing"; i++) substep(dt / count);
  }

  function update(dt: number) {
    if (state === "playing") {
      updatePlaying(dt);
      return;
    }

    stateTimer -= dt;
    if (stateTimer > 0) return;
    if (state === "over") {
      state = "idle";
      return;
    }
    if (state === "shiftDone") beginShift(hud.level + 1);
    else spawnRobot();
    state = "playing";
  }

  /* ---------- Dibujo ---------- */

  function visiblePosition(): Position {
    if (!step) return robot;
    const { from, to, time, duration } = step;
    const progress = Math.min(1, time / duration);
    return {
      col: from.col + (to.col - from.col) * progress,
      row: from.row + (to.row - from.row) * progress,
    };
  }

  function visibleDocks(): number[] {
    if (state !== "shiftDone") return [litDock];
    return Math.floor(stateTimer / DOCK_BLINK) % 2 === 0
      ? plant.docks.map((_, index) => index)
      : [];
  }

  function draw() {
    const finished = state === "over" || state === "idle";
    drawScene(ctx, {
      plant,
      shift: hud.level,
      elapsed,
      robot: {
        ...visiblePosition(),
        facing,
        loaded,
        broken: finished || state === "lost",
      },
      battery,
      deliveries,
      litDocks: visibleDocks(),
      stationUsed,
      dimmed: finished,
    });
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
    frame = requestAnimationFrame(loop);
  }

  function halt() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    window.removeEventListener("keydown", onKeyDown);
    queued = null;
  }

  clear(ctx);

  return {
    start() {
      halt();
      hud = { score: 0, lives: INITIAL_LIVES, level: 1 };
      sentHud = null;
      beginShift(1);
      state = "playing";
      emitHud();
      run();
    },
    pause: halt,
    resume() {
      if (state !== "idle") run();
    },
    press,
    // Cada pulsación es un paso: no hay nada mantenido que soltar
    release() {},
    destroy() {
      halt();
      state = "idle";
    },
  };
}
