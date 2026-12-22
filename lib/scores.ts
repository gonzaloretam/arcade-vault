import type { SupabaseClient } from "@supabase/supabase-js";
import type { GameId } from "@/lib/games";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

/** Puntuaciones globales en Supabase, desde el navegador. Todas lanzan un error si fallan. */

export type RankedScore = {
  userId: string;
  name: string;
  score: number;
  /** YYYY-MM-DD */
  date: string;
  rank: number;
};

export type RecentScore = {
  id: number;
  gameId: string;
  name: string;
  score: number;
  date: string;
};

export type PlayerTotal = { userId: string; name: string; total: number };

const TIMEOUT_MS = 10_000;

/** Ejecuta una consulta con tope de tiempo y convierte su error en excepción. */
async function run<R extends { error: unknown }>(
  query: (db: SupabaseClient<Database>, signal: AbortSignal) => PromiseLike<R>,
): Promise<R> {
  const db = createClient();
  if (!db) throw new Error("Supabase no está configurado");

  // La señal solo corta la petición; el race también cubre la renovación de la sesión.
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  const timeout = new Promise<never>((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });
  const result = await Promise.race([query(db, signal), timeout]);
  if (result.error) throw result.error;
  return result;
}

const toDate = (timestamp: string) =>
  new Date(timestamp).toISOString().slice(0, 10);

/** Postgres no informa la nulabilidad de las vistas; estas columnas nunca son nulas. */
type NonNullRow<View extends keyof Database["public"]["Views"]> = {
  [K in keyof Database["public"]["Views"][View]["Row"]]: NonNullable<
    Database["public"]["Views"][View]["Row"][K]
  >;
};

const toRanked = (row: NonNullRow<"leaderboard">): RankedScore => ({
  userId: row.user_id,
  name: row.name,
  score: row.score,
  date: toDate(row.created_at),
  rank: row.rank,
});

/** Guarda una marca del usuario con sesión; la base pone el usuario y la fecha. */
export async function submitScore(
  gameId: GameId,
  score: number,
): Promise<void> {
  await run((db, signal) =>
    db.from("scores").insert({ game_id: gameId, score }).abortSignal(signal),
  );
}

/** Top 10, con la mejor marca de cada jugador. */
export async function fetchLeaderboard(gameId: GameId): Promise<RankedScore[]> {
  const { data } = await run((db, signal) =>
    db
      .from("leaderboard")
      .select()
      .eq("game_id", gameId)
      .order("rank")
      .limit(10)
      .abortSignal(signal)
      .retry(false)
      .overrideTypes<NonNullRow<"leaderboard">[], { merge: false }>(),
  );
  return (data ?? []).map(toRanked);
}

/** Mejor marca y puesto de un jugador; null si aún no tiene. */
export async function fetchMyBest(
  gameId: GameId,
  userId: string,
): Promise<RankedScore | null> {
  const { data } = await run((db, signal) =>
    db
      .from("leaderboard")
      .select()
      .eq("game_id", gameId)
      .eq("user_id", userId)
      .abortSignal(signal)
      .retry(false)
      .overrideTypes<NonNullRow<"leaderboard">[], { merge: false }>(),
  );
  return data?.[0] ? toRanked(data[0]) : null;
}

/** Mejor puntuación de cada juego, por `id`. Los juegos sin marcas no aparecen. */
export async function fetchHighScores(): Promise<Map<string, number>> {
  const { data } = await run((db, signal) =>
    db
      .from("leaderboard")
      .select()
      .eq("rank", 1)
      .abortSignal(signal)
      .retry(false)
      .overrideTypes<NonNullRow<"leaderboard">[], { merge: false }>(),
  );
  return new Map((data ?? []).map((row) => [row.game_id, row.score]));
}

/** Últimas puntuaciones guardadas en cualquier juego. */
export async function fetchRecentScores(limit: number): Promise<RecentScore[]> {
  const { data } = await run((db, signal) =>
    db
      .from("scores")
      .select("id, game_id, score, created_at, profiles(name)")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit)
      .abortSignal(signal)
      .retry(false),
  );
  return (data ?? []).map((row) => ({
    id: row.id,
    gameId: row.game_id,
    name: row.profiles.name,
    score: row.score,
    date: toDate(row.created_at),
  }));
}

/** Jugadores con mayor suma de mejores marcas. */
export async function fetchTopPlayers(limit: number): Promise<PlayerTotal[]> {
  const { data } = await run((db, signal) =>
    db
      .from("top_players")
      .select()
      .order("total", { ascending: false })
      .order("user_id")
      .limit(limit)
      .abortSignal(signal)
      .retry(false)
      .overrideTypes<NonNullRow<"top_players">[], { merge: false }>(),
  );
  return (data ?? []).map((row) => ({
    userId: row.user_id,
    name: row.name,
    total: row.total,
  }));
}

/** Cantidad de puntuaciones guardadas. */
export async function fetchTotalPlays(): Promise<number> {
  const { count } = await run((db, signal) =>
    db
      .from("scores")
      .select("id", { count: "exact", head: true })
      .abortSignal(signal)
      .retry(false),
  );
  if (count === null) throw new Error("Respuesta sin total");
  return count;
}
