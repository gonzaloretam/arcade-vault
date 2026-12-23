import type { GameCallbacks, GameEngine, GameHud } from "@/games/types";
import {
  ASTEROID_HIT_FACTOR,
  ASTEROIDS,
  GAME_OVER_DELAY,
  HEIGHT,
  INITIAL_LIVES,
  MAX_DT,
  POWER_UP,
  RESPAWN_DELAY,
  SAFE_DISTANCE,
  WIDTH,
  asteroidsForLevel,
} from "./constants";
import { Asteroid, Bullet, Particle, PowerUp, Ship, rand } from "./entities";
import { getSkin, type SkinColor } from "./skins";

type Point = { x: number; y: number };

const HELD_ACTIONS = new Set(["left", "right", "thrust"]);

const KEY_ACTIONS: Partial<Record<string, string>> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "thrust",
  Space: "fire",
};

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const alive = <T extends { dead: boolean }>(items: T[]) =>
  items.filter((item) => !item.dead);

export function createEngine(
  canvas: HTMLCanvasElement,
  { onHud, onGameOver }: GameCallbacks,
  skinId?: string,
): GameEngine {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D no disponible");
  const ctx = context;
  let skin = getSkin(skinId);

  let ship = new Ship();
  let bullets: Bullet[] = [];
  let asteroids: Asteroid[] = [];
  let particles: Particle[] = [];
  let powerUps: PowerUp[] = [];
  let hud: Required<GameHud> = { score: 0, lives: INITIAL_LIVES, level: 1 };
  let sentHud: GameHud | null = null;

  let state: "idle" | "playing" | "dead" | "dying" = "idle";
  let stateTimer = 0;
  let powerUpSpawned = false;
  let killsSinceSpawn = 0;

  const held = new Set<string>();
  let shotQueued = false;
  let frame: number | null = null;
  let lastTime: number | null = null;

  /* ---------- Entrada ---------- */

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const action = KEY_ACTIONS[e.code];
    // ↓ no hace nada en el juego, pero tampoco debe desplazar la página
    if (!action && e.code !== "ArrowDown") return;
    // Con el foco en un botón o enlace, ESPACIO lo activa
    if (
      action === "fire" &&
      e.target instanceof Element &&
      e.target.closest("button, a")
    )
      return;
    e.preventDefault();
    // Las repeticiones no cuentan: una tecla mantenida al pausar no revive al reanudar
    if (action && !e.repeat) press(action);
  }

  function onKeyUp(e: KeyboardEvent) {
    const action = KEY_ACTIONS[e.code];
    if (action) release(action);
  }

  function press(action: string) {
    if (frame === null) return;
    if (action === "fire") shotQueued = true;
    else if (HELD_ACTIONS.has(action)) held.add(action);
  }

  function release(action: string) {
    held.delete(action);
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

  function beginLevel(level: number) {
    hud.level = level;
    bullets = [];
    asteroids = [];
    particles = [];
    powerUps = [];
    powerUpSpawned = false;
    killsSinceSpawn = 0;
    ship.reset();
    const center = { x: WIDTH / 2, y: HEIGHT / 2 };
    while (asteroids.length < asteroidsForLevel(level)) {
      const spot = { x: rand(0, WIDTH), y: rand(0, HEIGHT) };
      if (dist(spot, center) >= SAFE_DISTANCE)
        asteroids.push(new Asteroid(spot.x, spot.y, 3));
    }
  }

  function explode({ x, y }: Point, count: number, color: SkinColor) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color));
  }

  function killShip() {
    explode(ship, 14, "ship");
    ship.dead = true;
    hud.lives--;
    state = hud.lives > 0 ? "dead" : "dying";
    stateTimer = hud.lives > 0 ? RESPAWN_DELAY : GAME_OVER_DELAY;
  }

  function maybeDropPowerUp(at: Point) {
    if (powerUpSpawned) return;
    killsSinceSpawn++;
    if (
      killsSinceSpawn >= POWER_UP.guaranteedKills ||
      Math.random() < POWER_UP.dropChance
    ) {
      powerUps.push(new PowerUp(at.x, at.y));
      powerUpSpawned = true;
    }
  }

  function hitAsteroids() {
    const fragments: Asteroid[] = [];
    for (const b of bullets) {
      for (const a of asteroids) {
        if (a.dead || b.dead || dist(b, a) >= a.radius) continue;
        b.dead = true;
        a.dead = true;
        hud.score += ASTEROIDS[a.size].points;
        explode(a, a.size * 5, "asteroid");
        fragments.push(...a.split());
        maybeDropPowerUp(a);
      }
    }
    asteroids = [...alive(asteroids), ...fragments];
    bullets = alive(bullets);
  }

  function updatePlaying(dt: number) {
    if (shotQueued) bullets.push(...ship.tryShoot());
    shotQueued = false;

    ship.update(dt, held);
    for (const item of [...bullets, ...asteroids, ...powerUps]) item.update(dt);
    bullets = alive(bullets);
    powerUps = alive(powerUps);

    for (const p of powerUps) {
      if (dist(ship, p) < ship.radius + p.radius) {
        p.dead = true;
        ship.tripleShot = POWER_UP.duration;
      }
    }
    powerUps = alive(powerUps);

    hitAsteroids();

    if (
      ship.invincible <= 0 &&
      asteroids.some(
        (a) => dist(ship, a) < ship.radius + a.radius * ASTEROID_HIT_FACTOR,
      )
    )
      killShip();

    if (asteroids.length === 0) beginLevel(hud.level + 1);
  }

  function update(dt: number) {
    for (const p of particles) p.update(dt);
    particles = alive(particles);

    if (state === "playing") {
      updatePlaying(dt);
      return;
    }

    stateTimer -= dt;
    if (state === "dead") {
      for (const a of asteroids) a.update(dt);
      if (stateTimer <= 0) {
        state = "playing";
        ship.reset();
      }
    } else if (state === "dying" && stateTimer <= 0) {
      state = "idle";
    }
  }

  /* ---------- Dibujo ---------- */

  function clear() {
    ctx.fillStyle = skin.colors.background;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function draw() {
    clear();
    for (const item of [...particles, ...asteroids, ...powerUps, ...bullets])
      item.draw(ctx, skin);
    ship.draw(ctx, skin);

    if (ship.tripleShot > 0) {
      ctx.fillStyle = skin.colors.powerUp;
      ctx.font = "bold 18px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(`3x  ${ship.tripleShot.toFixed(1)}s`, 24, 38);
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
    frame = requestAnimationFrame(loop);
  }

  function halt() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    held.clear();
    shotQueued = false;
  }

  clear();

  return {
    start() {
      halt();
      ship = new Ship();
      hud = { score: 0, lives: INITIAL_LIVES, level: 1 };
      sentHud = null;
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
    setSkin(id) {
      skin = getSkin(id);
      // En pausa no hay bucle que muestre el cambio
      if (state === "idle") clear();
      else draw();
    },
    destroy() {
      halt();
      state = "idle";
    },
  };
}
