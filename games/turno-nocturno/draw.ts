import {
  BATTERY_BAR,
  BOARD,
  CELL,
  COLORS,
  COLS,
  DELIVERIES_PER_SHIFT,
  DOCK_WIDTH,
  HEIGHT,
  ROWS,
  WIDTH,
  maxBattery,
} from "./constants";
import {
  VEHICLE_WIDTH,
  objectColumns,
  platformState,
  type BeltRow,
  type LaneRow,
  type PitRow,
  type Plant,
  type Row,
  type Vehicle,
} from "./plants";

type Ctx = CanvasRenderingContext2D;

export type Direction = "up" | "down" | "left" | "right";

/** Todo lo que se ve en un cuadro. */
export type Scene = {
  plant: Plant;
  shift: number;
  /** Segundos de tráfico desde que empezó el turno. */
  elapsed: number;
  /** Posición ya interpolada, en celdas. */
  robot: {
    col: number;
    row: number;
    facing: Direction;
    loaded: boolean;
    broken: boolean;
  };
  battery: number;
  deliveries: number;
  /** Índices de los muelles encendidos. */
  litDocks: readonly number[];
  stationUsed: boolean;
  /** Escena atenuada al terminar la partida. */
  dimmed: boolean;
};

const BOARD_WIDTH = COLS * CELL;
const BOARD_HEIGHT = ROWS * CELL;
/** Alternancia de una plataforma en aviso, en segundos. */
const WARNING_BLINK = 0.1;

const ANGLES: Record<Direction, number> = {
  up: 0,
  right: Math.PI / 2,
  down: Math.PI,
  left: -Math.PI / 2,
};

export function clear(ctx: Ctx) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

/** Dibuja con el origen en (x, y) y restaura el contexto. */
function at(ctx: Ctx, x: number, y: number, paint: () => void) {
  ctx.save();
  ctx.translate(x, y);
  paint();
  ctx.restore();
}

/** Rectángulo redondeado relleno, con un halo opcional del mismo color. */
function box(
  ctx: Ctx,
  color: string,
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 0,
  glow = false,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  if (glow) strokeGlow(ctx, color, 6);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Trazo ancho y translúcido sobre el camino actual: más barato que `shadowBlur`. */
function strokeGlow(ctx: Ctx, color: string, width: number) {
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * 0.25;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.globalAlpha = alpha;
}

/* ---------- Filas ---------- */

/** El origen es la esquina superior izquierda de la fila. */
function drawRow(ctx: Ctx, row: Row, elapsed: number) {
  switch (row.type) {
    case "docks":
      box(ctx, COLORS.lane, 0, 0, BOARD_WIDTH, CELL);
      break;
    case "floor":
      drawFloor(ctx);
      break;
    case "shelf":
      drawShelf(ctx);
      break;
    case "lane":
      drawLane(ctx);
      break;
    case "pit":
      drawPit(ctx);
      break;
    case "belt":
      drawBelt(ctx, row, elapsed);
      break;
  }
}

function drawFloor(ctx: Ctx) {
  box(ctx, COLORS.floor, 0, 0, BOARD_WIDTH, CELL);
  ctx.fillStyle = COLORS.lane;
  for (let col = 1; col < COLS; col++)
    ctx.fillRect(col * CELL - 0.5, 0, 1, CELL);
}

function drawShelf(ctx: Ctx) {
  box(ctx, COLORS.floor, 0, 0, BOARD_WIDTH, CELL);
  ctx.globalAlpha = 0.35;
  for (let col = 0; col < COLS; col++) {
    at(ctx, (col + 0.5) * CELL, CELL / 2, () => drawPackage(ctx, 24));
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLORS.tracks;
  ctx.fillRect(0, 0, BOARD_WIDTH, 2);
  ctx.fillRect(0, CELL - 4, BOARD_WIDTH, 4);
}

function drawLane(ctx: Ctx) {
  box(ctx, COLORS.lane, 0, 0, BOARD_WIDTH, CELL);
  ctx.fillStyle = COLORS.laneStripes;
  for (let x = 0; x < BOARD_WIDTH; x += 20) {
    ctx.fillRect(x, 0, 10, 2);
    ctx.fillRect(x + 10, CELL - 2, 10, 2);
  }
}

function drawPit(ctx: Ctx) {
  box(ctx, COLORS.pit, 0, 0, BOARD_WIDTH, CELL);
  ctx.fillStyle = COLORS.pitGrid;
  for (let x = 0; x < BOARD_WIDTH; x += 20) ctx.fillRect(x, 0, 1, CELL);
  for (let y = 0; y < CELL; y += 20) ctx.fillRect(0, y, BOARD_WIDTH, 1);
}

function drawBelt(ctx: Ctx, row: BeltRow, elapsed: number) {
  box(ctx, COLORS.belt, 0, 0, BOARD_WIDTH, CELL);
  const offset = (row.sense * row.speed * elapsed) % CELL;
  ctx.strokeStyle = COLORS.beltArrows;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = -1; i <= COLS; i++) {
    const x = (i + 0.5) * CELL + offset;
    ctx.moveTo(x - 5 * row.sense, CELL / 2 - 8);
    ctx.lineTo(x + 4 * row.sense, CELL / 2);
    ctx.lineTo(x - 5 * row.sense, CELL / 2 + 8);
  }
  ctx.stroke();
}

/* ---------- Instalaciones ---------- */

function drawDock(ctx: Ctx, col: number, lit: boolean) {
  const width = DOCK_WIDTH * CELL;
  at(ctx, col * CELL, 0, () => {
    box(ctx, COLORS.dockOff, 3, 3, width - 6, CELL - 6, 3);
    ctx.fillStyle = COLORS.lane;
    for (let y = 10; y < CELL - 6; y += 7) ctx.fillRect(6, y, width - 12, 2);
    if (!lit) return;

    ctx.beginPath();
    ctx.roundRect(3, 3, width - 6, CELL - 6, 3);
    strokeGlow(ctx, COLORS.dockOn, 8);
    ctx.strokeStyle = COLORS.dockOn;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = COLORS.dockOn;
    ctx.beginPath();
    ctx.moveTo(width / 2, 8);
    ctx.lineTo(width / 2 + 12, 20);
    ctx.lineTo(width / 2 + 4, 20);
    ctx.lineTo(width / 2 + 4, 32);
    ctx.lineTo(width / 2 - 4, 32);
    ctx.lineTo(width / 2 - 4, 20);
    ctx.lineTo(width / 2 - 12, 20);
    ctx.fill();
  });
}

function drawStation(ctx: Ctx, { col, row }: Plant["station"], used: boolean) {
  const color = used ? COLORS.stationUsed : COLORS.stationReady;
  at(ctx, col * CELL, row * CELL, () => {
    ctx.beginPath();
    ctx.roundRect(4, 4, CELL - 8, CELL - 8, 5);
    if (!used) strokeGlow(ctx, color, 7);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(23, 8);
    ctx.lineTo(12, 22);
    ctx.lineTo(19, 22);
    ctx.lineTo(16, 32);
    ctx.lineTo(28, 17);
    ctx.lineTo(21, 17);
    ctx.fill();
  });
}

/* ---------- Objetos ---------- */

function drawPlatforms(ctx: Ctx, row: PitRow, shift: number, elapsed: number) {
  const color = row.blinking ? COLORS.blinkingPlatform : COLORS.platform;
  const width = row.width * CELL;

  objectColumns(row, shift, elapsed).forEach((col, index) => {
    const state = platformState(row, index, elapsed);
    at(ctx, col * CELL, 4, () => {
      if (state === "off") {
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(2, 1, width - 4, 30, 6);
        ctx.stroke();
        return;
      }
      if (state === "warning" && Math.floor(elapsed / WARNING_BLINK) % 2 === 1)
        ctx.globalAlpha = 0.4;
      box(ctx, color, 1, 0, width - 2, 32, 6, true);

      ctx.strokeStyle = COLORS.pit;
      ctx.lineWidth = 2;
      for (let i = 0; i < row.width; i++) {
        for (const radius of [4, 9]) {
          ctx.beginPath();
          ctx.arc((i + 0.5) * CELL, 16, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });
  });
}

/** Todos miran a la derecha, con el origen en su centro. */
const VEHICLES: Record<Vehicle, (ctx: Ctx) => void> = {
  cart(ctx) {
    box(ctx, COLORS.cart, -16, -12, 32, 24, 4, true);
    box(ctx, COLORS.lane, -11, -7, 17, 14, 2);
    box(ctx, COLORS.visor, 11, -5, 4, 10, 1);
  },
  forklift(ctx) {
    box(ctx, COLORS.tracks, 12, -9, 26, 4);
    box(ctx, COLORS.tracks, 12, 5, 26, 4);
    box(ctx, COLORS.forklift, -38, -13, 52, 26, 5, true);
    box(ctx, COLORS.lane, -22, -9, 22, 18, 3);
    box(ctx, COLORS.visor, -4, -7, 3, 14, 1);
  },
  train(ctx) {
    box(ctx, COLORS.tracks, -70, -2, 130, 4);
    for (const x of [-60, -20, 20]) {
      box(ctx, COLORS.train, x - 17, -14, 34, 28, 3, true);
      at(ctx, x, 0, () => drawPackage(ctx, 18));
    }
    box(ctx, COLORS.train, 43, -14, 35, 28, 7, true);
    box(ctx, COLORS.lane, 48, -9, 14, 18, 3);
    box(ctx, COLORS.visor, 72, -8, 4, 16, 1);
  },
};

function drawVehicles(ctx: Ctx, row: LaneRow, shift: number, elapsed: number) {
  const center = (VEHICLE_WIDTH[row.vehicle] * CELL) / 2;
  for (const col of objectColumns(row, shift, elapsed)) {
    at(ctx, col * CELL + center, CELL / 2, () => {
      ctx.scale(row.sense, 1);
      VEHICLES[row.vehicle](ctx);
    });
  }
}

/** Centrado en el origen. */
function drawPackage(ctx: Ctx, side: number) {
  box(ctx, COLORS.package, -side / 2, -side / 2, side, side, 2);
  ctx.fillStyle = COLORS.packageTape;
  ctx.fillRect(-side / 10, -side / 2, side / 5, side);
}

function drawRobot(ctx: Ctx, robot: Scene["robot"]) {
  at(ctx, (robot.col + 0.5) * CELL, (robot.row + 0.5) * CELL, () => {
    ctx.rotate(ANGLES[robot.facing]);
    box(ctx, COLORS.tracks, -18, -14, 6, 28, 2);
    box(ctx, COLORS.tracks, 12, -14, 6, 28, 2);
    const body = robot.broken ? COLORS.broken : COLORS.robot;
    box(ctx, body, -13, -13, 26, 26, 6, !robot.broken);

    if (robot.broken) {
      // Visor partido en dos mitades desalineadas
      box(ctx, COLORS.visor, -9, -11, 7, 4, 1);
      box(ctx, COLORS.visor, 2, -8, 7, 4, 1);
    } else {
      box(ctx, COLORS.visor, -9, -11, 18, 5, 2);
    }
    if (robot.loaded) at(ctx, 0, 4, () => drawPackage(ctx, 16));
  });
}

/* ---------- Indicadores ---------- */

function drawBattery(ctx: Ctx, battery: number, shift: number) {
  const { x, y, width, height } = BATTERY_BAR;
  const ratio = Math.max(0, battery / maxBattery(shift));
  const color =
    ratio > 0.5
      ? COLORS.batteryHigh
      : ratio > 0.25
        ? COLORS.batteryMedium
        : COLORS.batteryLow;
  box(ctx, COLORS.floor, x, y, width, height);
  box(ctx, color, x, y, width * ratio, height);
  ctx.strokeStyle = COLORS.tracks;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1, y - 1, width + 2, height + 2);
}

/** Junto a la fila 12, fuera del tablero: el robot no las tapa. */
function drawDeliveries(ctx: Ctx, deliveries: number) {
  const x = BOARD.x + BOARD_WIDTH + 12;
  const y = BOARD.y + BOARD_HEIGHT - CELL + 12;
  for (let i = 0; i < DELIVERIES_PER_SHIFT; i++) {
    at(ctx, x + (i % 2) * 17, y + Math.floor(i / 2) * 17, () => {
      if (i < deliveries) {
        drawPackage(ctx, 13);
        return;
      }
      ctx.strokeStyle = COLORS.package;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-6, -6, 12, 12);
    });
  }
}

export function drawScene(ctx: Ctx, scene: Scene) {
  const { plant, shift, elapsed } = scene;
  clear(ctx);

  at(ctx, BOARD.x, BOARD.y, () => {
    ctx.beginPath();
    ctx.rect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    ctx.clip();

    plant.rows.forEach((row, index) => {
      at(ctx, 0, index * CELL, () => {
        drawRow(ctx, row, elapsed);
        if (row.type === "pit") drawPlatforms(ctx, row, shift, elapsed);
        if (row.type === "lane") drawVehicles(ctx, row, shift, elapsed);
      });
    });
    plant.docks.forEach((col, index) =>
      drawDock(ctx, col, scene.litDocks.includes(index)),
    );
    drawStation(ctx, plant.station, scene.stationUsed);
    drawRobot(ctx, scene.robot);
  });

  drawBattery(ctx, scene.battery, shift);
  drawDeliveries(ctx, scene.deliveries);

  if (scene.dimmed) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}
