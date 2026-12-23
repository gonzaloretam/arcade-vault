import { useSyncExternalStore } from "react";
import type { GameId, ScoreEntry } from "@/lib/games";

const scoresKey = (gameId: GameId) => `av:v1:scores:${gameId}`;
const skinKey = (gameId: GameId) => `av:v1:skin:${gameId}`;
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

const EMPTY: ScoreEntry[] = [];

function getScores(gameId: GameId): ScoreEntry[] {
  return readJSON<ScoreEntry[]>(scoresKey(gameId), EMPTY);
}

/** Guarda la marca de un invitado. Con sesión se usa `submitScore` (lib/scores.ts). */
export function saveScore(gameId: GameId, score: number) {
  const entry: ScoreEntry = {
    name: "INVITADO",
    score,
    date: new Date().toISOString().slice(0, 10),
    guest: true,
  };
  writeRaw(scoresKey(gameId), JSON.stringify([...getScores(gameId), entry]));
}

/** Mejor marca de invitado en este navegador; 0 si no hay. Ignora las guardadas con sesión. */
export function getBest(gameId: GameId): number {
  return getScores(gameId)
    .filter((s) => s.guest === true)
    .reduce((max, s) => Math.max(max, s.score), 0);
}

/** Guarda la skin elegida para un juego. */
export function saveSkin(gameId: GameId, skinId: string) {
  writeRaw(skinKey(gameId), JSON.stringify(skinId));
}

function getSavedSkin(gameId: GameId): string | null {
  const value = readJSON<unknown>(skinKey(gameId), null);
  return typeof value === "string" ? value : null;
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

export function useBest(gameId: GameId): number {
  return useSyncExternalStore(
    subscribe,
    () => getBest(gameId),
    () => 0,
  );
}

/** Skin guardada; null en servidor, durante la hidratación o si no hay un texto válido. */
export function useSkin(gameId: GameId): string | null {
  return useSyncExternalStore(
    subscribe,
    () => getSavedSkin(gameId),
    () => null,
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
