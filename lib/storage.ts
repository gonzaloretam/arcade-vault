import { useSyncExternalStore } from "react";
import { GAMES, SEED_SCORES, type GameId, type ScoreEntry } from "@/lib/games";

export type User = { name: string };

const USER_KEY = "av:v1:user";
const scoresKey = (gameId: GameId) => `av:v1:scores:${gameId}`;
const CHANGE_EVENT = "av:storage";

/* ---------- Acceso bajo nivel: localStorage con fallback en memoria ---------- */

const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, raw: string) {
  try {
    window.localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    memory.set(key, raw);
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Parse memoizado por string crudo: mismo raw → misma referencia (requisito de useSyncExternalStore). */
const parsed = new Map<string, { raw: string | null; value: unknown }>();

function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = readRaw(key);
  const hit = parsed.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try {
      value = JSON.parse(raw) as T;
    } catch {
      value = fallback;
    }
  }
  parsed.set(key, { raw, value });
  return value;
}

/* ---------- API ---------- */

export function getUser(): User | null {
  return readJSON<User | null>(USER_KEY, null);
}

export function setUser(user: User | null) {
  writeRaw(USER_KEY, JSON.stringify(user));
}

const EMPTY: ScoreEntry[] = [];

export function getScores(gameId: GameId): ScoreEntry[] {
  return readJSON<ScoreEntry[]>(scoresKey(gameId), EMPTY);
}

export function saveScore(gameId: GameId, score: number, user: User | null) {
  // TODO BACKEND: con sesión, POST /api/scores o insert en Supabase.
  const entry: ScoreEntry = {
    name: user ? user.name : "INVITADO",
    score,
    date: new Date().toISOString().slice(0, 10),
    guest: !user,
  };
  writeRaw(scoresKey(gameId), JSON.stringify([...getScores(gameId), entry]));
}

function buildRanking(seed: ScoreEntry[], local: ScoreEntry[]): ScoreEntry[] {
  return [...seed, ...local].sort((a, b) => b.score - a.score).slice(0, 10);
}

const SEED_RANKINGS = Object.fromEntries(
  Object.entries(SEED_SCORES).map(([id, list]) => [
    id,
    buildRanking(list, EMPTY),
  ]),
) as Record<GameId, ScoreEntry[]>;

const rankingCache = new Map<
  GameId,
  { local: ScoreEntry[]; ranking: ScoreEntry[] }
>();

/** Seed + guardados locales, descendente por score, top 10. */
export function getRanking(gameId: GameId): ScoreEntry[] {
  const local = getScores(gameId);
  if (local === EMPTY) return SEED_RANKINGS[gameId];
  const hit = rankingCache.get(gameId);
  if (hit && hit.local === local) return hit.ranking;
  const ranking = buildRanking(SEED_SCORES[gameId], local);
  rankingCache.set(gameId, { local, ranking });
  return ranking;
}

/** Mejor puntuación guardada localmente (opcionalmente solo de un jugador); 0 si no hay. */
export function getBest(gameId: GameId, name?: string): number {
  return getScores(gameId)
    .filter((s) => name === undefined || s.name === name)
    .reduce((max, s) => Math.max(max, s.score), 0);
}

/* ---------- Agregados de todos los juegos (home) ---------- */

export type RecentScore = ScoreEntry & { gameId: GameId };
export type PlayerTotal = { name: string; total: number };

const GAME_IDS = GAMES.map((g) => g.id);

/** Referencias a los guardados locales de cada juego; misma tupla → mismo resultado memoizado. */
function localLists(): ScoreEntry[][] {
  return GAME_IDS.map((id) => getScores(id));
}

/** Memo con slot fijo para el seed (sin locales) y otro para el último estado local. */
function memoByLocals<T>(compute: (locals: ScoreEntry[][]) => T) {
  let seedValue: { value: T } | null = null;
  let last: { locals: ScoreEntry[][]; value: T } | null = null;
  return (locals: ScoreEntry[][]): T => {
    if (locals.every((l) => l === EMPTY)) {
      seedValue ??= { value: compute(locals) };
      return seedValue.value;
    }
    if (last && last.locals.every((l, i) => l === locals[i])) return last.value;
    const value = compute(locals);
    last = { locals, value };
    return value;
  };
}

function allScores(locals: ScoreEntry[][]): RecentScore[] {
  return GAME_IDS.flatMap((gameId, i) =>
    [...SEED_SCORES[gameId], ...locals[i]].map((s) => ({ ...s, gameId })),
  );
}

const computeRecent = memoByLocals((locals) =>
  allScores(locals).sort(
    (a, b) => b.date.localeCompare(a.date) || b.score - a.score,
  ),
);

const computeTopPlayers = memoByLocals((locals) => {
  const best = new Map<string, number>(); // clave "gameId|name" → mejor score
  for (const s of allScores(locals)) {
    if (s.guest || s.name === "INVITADO") continue;
    const key = `${s.gameId}|${s.name}`;
    best.set(key, Math.max(best.get(key) ?? 0, s.score));
  }
  const totals = new Map<string, number>();
  for (const [key, score] of best) {
    const name = key.slice(key.indexOf("|") + 1);
    totals.set(name, (totals.get(name) ?? 0) + score);
  }
  return [...totals]
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
});

const computeTotalPlays = memoByLocals((locals) => allScores(locals).length);

const SEED_LOCALS = GAME_IDS.map(() => EMPTY);

const sliceCache = new Map<string, { src: unknown; value: unknown }>();

/** slice memoizado: misma fuente y límite → misma referencia (requisito de useSyncExternalStore). */
function memoSlice<T>(tag: string, src: T[], limit: number): T[] {
  const key = `${tag}:${limit}`;
  const hit = sliceCache.get(key);
  if (hit && hit.src === src) return hit.value as T[];
  const value = src.slice(0, limit);
  sliceCache.set(key, { src, value });
  return value;
}

/** Seed + locales de todos los juegos, descendente por fecha (desempate: mayor score). */
export function getRecentScores(
  limit: number,
  locals = localLists(),
): RecentScore[] {
  const src = computeRecent(locals);
  return memoSlice(
    src === computeRecent(SEED_LOCALS) ? "recent-seed" : "recent",
    src,
    limit,
  );
}

/** Por jugador (sin invitados): suma de su mejor score en cada juego, descendente. */
export function getTopPlayers(
  limit: number,
  locals = localLists(),
): PlayerTotal[] {
  const src = computeTopPlayers(locals);
  return memoSlice(
    src === computeTopPlayers(SEED_LOCALS) ? "top-seed" : "top",
    src,
    limit,
  );
}

/** Cantidad total de puntuaciones registradas (seed + locales). */
export function getTotalPlays(locals = localLists()): number {
  return computeTotalPlays(locals);
}

/* ---------- Hooks ---------- */

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useUser(): User | null {
  return useSyncExternalStore(subscribe, getUser, () => null);
}

export function useRanking(gameId: GameId): ScoreEntry[] {
  return useSyncExternalStore(
    subscribe,
    () => getRanking(gameId),
    () => SEED_RANKINGS[gameId],
  );
}

export function useBest(gameId: GameId, name?: string): number {
  return useSyncExternalStore(
    subscribe,
    () => getBest(gameId, name),
    () => 0,
  );
}

export function useRecentScores(limit: number): RecentScore[] {
  return useSyncExternalStore(
    subscribe,
    () => getRecentScores(limit),
    () => getRecentScores(limit, SEED_LOCALS),
  );
}

export function useTopPlayers(limit: number): PlayerTotal[] {
  return useSyncExternalStore(
    subscribe,
    () => getTopPlayers(limit),
    () => getTopPlayers(limit, SEED_LOCALS),
  );
}

export function useTotalPlays(): number {
  return useSyncExternalStore(
    subscribe,
    () => getTotalPlays(),
    () => getTotalPlays(SEED_LOCALS),
  );
}

/** Fecha de hoy (YYYY-MM-DD) solo en cliente; null en servidor/hidratación. */
const noopSubscribe = () => () => {};
export function useToday(): string | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => new Date().toISOString().slice(0, 10),
    () => null,
  );
}
