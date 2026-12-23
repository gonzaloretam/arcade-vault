import {
  ASTEROIDS,
  BULLET,
  HEIGHT,
  POWER_UP,
  SHIP,
  WIDTH,
  type AsteroidSize,
} from "./constants";
import type { AsteroidsSkin, SkinColor } from "./skins";

type Ctx = CanvasRenderingContext2D;

/** Códigos (`KeyboardEvent.code`) de las teclas mantenidas. */
export type HeldKeys = ReadonlySet<string>;

const wrap = (v: number, max: number) => ((v % max) + max) % max;
export const rand = (min: number, max: number) =>
  min + Math.random() * (max - min);
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1));

/** Traza la ruta actual: los trazos de brillo de la skin y, encima, uno nítido. */
function strokeShape(
  ctx: Ctx,
  { glow, lineScale }: AsteroidsSkin,
  color: string,
  lineWidth: number,
) {
  const alpha = ctx.globalAlpha;
  ctx.strokeStyle = color;
  ctx.lineJoin = "round";
  for (const layer of glow) {
    ctx.globalAlpha = alpha * layer.alpha;
    ctx.lineWidth = lineWidth * layer.scale;
    ctx.stroke();
  }
  ctx.globalAlpha = alpha;
  ctx.lineWidth = lineWidth * lineScale;
  ctx.stroke();
}

export class Bullet {
  readonly radius = BULLET.radius;
  dead = false;
  private readonly vx: number;
  private readonly vy: number;
  private ttl: number = BULLET.ttl;

  constructor(
    public x: number,
    public y: number,
    angle: number,
  ) {
    this.vx = Math.cos(angle) * BULLET.speed;
    this.vy = Math.sin(angle) * BULLET.speed;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, WIDTH);
    this.y = wrap(this.y + this.vy * dt, HEIGHT);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: Ctx, skin: AsteroidsSkin) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = skin.colors.bullet;
    ctx.fill();
    strokeShape(ctx, skin, skin.colors.bullet, 1);
  }
}

export class Asteroid {
  readonly radius: number;
  dead = false;
  private readonly vx: number;
  private readonly vy: number;
  private readonly rotSpeed = rand(-1.2, 1.2);
  private rot = rand(0, Math.PI * 2);
  private readonly verts: [number, number][];

  constructor(
    public x: number,
    public y: number,
    public readonly size: AsteroidSize,
  ) {
    const { radius, speed: baseSpeed } = ASTEROIDS[size];
    this.radius = radius;

    const angle = rand(0, Math.PI * 2);
    const speed = baseSpeed + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const r = radius * rand(0.6, 1);
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, WIDTH);
    this.y = wrap(this.y + this.vy * dt, HEIGHT);
    this.rot += this.rotSpeed * dt;
  }

  split(): Asteroid[] {
    if (this.size === 1) return [];
    const size = this.size === 3 ? 2 : 1;
    return [
      new Asteroid(this.x, this.y, size),
      new Asteroid(this.x, this.y, size),
    ];
  }

  draw(ctx: Ctx, skin: AsteroidsSkin) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.beginPath();
    for (const [x, y] of this.verts) ctx.lineTo(x, y);
    ctx.closePath();
    strokeShape(ctx, skin, skin.colors.asteroid, 1.5);
    ctx.restore();
  }
}

export class PowerUp {
  readonly radius = POWER_UP.radius;
  dead = false;
  private readonly vx: number;
  private readonly vy: number;
  private ttl: number = POWER_UP.ttl;

  constructor(
    public x: number,
    public y: number,
  ) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(20, 40);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x = wrap(this.x + this.vx * dt, WIDTH);
    this.y = wrap(this.y + this.vy * dt, HEIGHT);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: Ctx, skin: AsteroidsSkin) {
    // Parpadea antes de desaparecer
    if (this.ttl < 2 && Math.floor(this.ttl * 8) % 2 === 0) return;
    const r = this.radius * (0.85 + Math.sin(performance.now() / 150) * 0.15);
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.rect(-r, -r, r * 2, r * 2);
    strokeShape(ctx, skin, skin.colors.powerUp, 2);
    ctx.restore();
    ctx.fillStyle = skin.colors.powerUp;
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("3x", this.x, this.y);
  }
}

export class Ship {
  readonly radius = SHIP.radius;
  x = WIDTH / 2;
  y = HEIGHT / 2;
  dead = false;
  invincible: number = SHIP.invincibility;
  /** Segundos restantes de disparo triple; sobrevive a la muerte y al cambio de nivel. */
  tripleShot = 0;
  private angle = -Math.PI / 2;
  private vx = 0;
  private vy = 0;
  private thrusting = false;
  private shootCooldown = 0;

  reset() {
    this.x = WIDTH / 2;
    this.y = HEIGHT / 2;
    this.angle = -Math.PI / 2;
    this.vx = 0;
    this.vy = 0;
    this.thrusting = false;
    this.invincible = SHIP.invincibility;
    this.shootCooldown = 0;
    this.dead = false;
  }

  update(dt: number, keys: HeldKeys) {
    if (this.dead) return;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.tripleShot > 0) this.tripleShot -= dt;

    if (keys.has("ArrowLeft")) this.angle -= SHIP.rotation * dt;
    if (keys.has("ArrowRight")) this.angle += SHIP.rotation * dt;

    this.thrusting = keys.has("ArrowUp");
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * SHIP.thrust * dt;
      this.vy += Math.sin(this.angle) * SHIP.thrust * dt;
    }

    // Por tiempo y no por cuadro: frena igual a cualquier tasa de refresco
    const drag = Math.pow(SHIP.drag, dt * 60);
    this.vx *= drag;
    this.vy *= drag;
    this.x = wrap(this.x + this.vx * dt, WIDTH);
    this.y = wrap(this.y + this.vy * dt, HEIGHT);
  }

  tryShoot(): Bullet[] {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = SHIP.shootCooldown;
    const x = this.x + Math.cos(this.angle) * SHIP.nose;
    const y = this.y + Math.sin(this.angle) * SHIP.nose;
    const spread =
      this.tripleShot > 0
        ? [-POWER_UP.tripleSpread, 0, POWER_UP.tripleSpread]
        : [0];
    return spread.map((offset) => new Bullet(x, y, this.angle + offset));
  }

  draw(ctx: Ctx, skin: AsteroidsSkin) {
    if (this.dead) return;
    // Parpadeo durante la invencibilidad
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0)
      return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 9);
    ctx.closePath();
    strokeShape(ctx, skin, skin.colors.ship, 1.5);

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(6, 14), 0);
      ctx.lineTo(-8, 4);
      strokeShape(ctx, skin, skin.colors.flame, 1.5);
    }

    ctx.restore();
  }
}

export class Particle {
  dead = false;
  private readonly vx: number;
  private readonly vy: number;
  private readonly life = rand(0.4, 1.1);
  private ttl = this.life;

  constructor(
    private x: number,
    private y: number,
    private readonly color: SkinColor,
  ) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  update(dt: number) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw(ctx: Ctx, skin: AsteroidsSkin) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.ttl / this.life);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    strokeShape(ctx, skin, skin.colors[this.color], 1);
    ctx.restore();
  }
}
