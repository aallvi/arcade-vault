import { createClient } from "@/lib/supabase/server";

/** Whitelist: los nombres de tabla nunca vienen del cliente. */
export const SCORE_TABLES = {
  "bloque-buster": "scores_bloque_buster",
  caida: "scores_caida",
  serpentina: "scores_serpentina",
  gloton: "scores_gloton",
  invasores: "scores_invasores",
  rocas: "scores_rocas",
  ranaria: "scores_ranaria",
  "duelo-pixel": "scores_duelo_pixel",
} as const;

export type GameId = keyof typeof SCORE_TABLES;

export interface ScoreRow {
  rank: number;
  player_name: string;
  score: number;
  created_at: string; // ISO; se formatea dd/mm/yyyy en UI
}

export function isGameId(id: unknown): id is GameId {
  return typeof id === "string" && Object.hasOwn(SCORE_TABLES, id);
}

/** Top N ordenado por score desc, created_at asc. Lanza si Supabase falla. */
export async function getTopScores(
  gameId: GameId,
  limit: number,
): Promise<ScoreRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(SCORE_TABLES[gameId])
    .select("player_name, score, created_at")
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r, i) => ({ rank: i + 1, ...r }));
}

/** Mejor score de un jugador (por nombre) o null. */
export async function getBestScore(
  gameId: GameId,
  playerName: string,
): Promise<ScoreRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(SCORE_TABLES[gameId])
    .select("player_name, score, created_at")
    .eq("player_name", playerName)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1);
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) return null;
  const best = data[0];
  const rank = await getRank(gameId, best.score, best.created_at);
  return { rank, ...best };
}

/**
 * Rango = 1 + filas con score mayor (+ empates anteriores si se pasa createdAt,
 * porque el desempate es created_at asc).
 */
export async function getRank(
  gameId: GameId,
  score: number,
  createdAt?: string,
): Promise<number> {
  const supabase = await createClient();
  const table = SCORE_TABLES[gameId];
  const higher = await supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .gt("score", score);
  if (higher.error) throw new Error(higher.error.message);
  let rank = 1 + (higher.count ?? 0);
  if (createdAt) {
    const ties = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("score", score)
      .lt("created_at", createdAt);
    if (ties.error) throw new Error(ties.error.message);
    rank += ties.count ?? 0;
  }
  return rank;
}
