import { useSyncExternalStore } from "react";
import { SEED_SCORES, type GameId, type ScoreEntry } from "@/lib/games";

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
  Object.entries(SEED_SCORES).map(([id, list]) => [id, buildRanking(list, EMPTY)]),
) as Record<GameId, ScoreEntry[]>;

const rankingCache = new Map<GameId, { local: ScoreEntry[]; ranking: ScoreEntry[] }>();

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
