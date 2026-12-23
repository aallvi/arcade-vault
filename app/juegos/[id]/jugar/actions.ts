"use server";

import { revalidatePath } from "next/cache";
import {
  SCORE_TABLES,
  getBestScore,
  getRank,
  isGameId,
  type ScoreRow,
} from "@/lib/leaderboard";
import { createClient } from "@/lib/supabase/server";

/** Mejor marca de un jugador (por nombre) en un juego; null si no tiene o hay error. */
export async function getMyBest(
  gameId: string,
  playerName: string,
): Promise<ScoreRow | null> {
  if (
    !isGameId(gameId) ||
    typeof playerName !== "string" ||
    playerName.length === 0
  )
    return null;
  try {
    return await getBestScore(
      gameId,
      playerName.trim().toUpperCase().slice(0, 10),
    );
  } catch {
    return null;
  }
}

export type SubmitScoreResult =
  { ok: true; rank: number } | { ok: false; error: string };

export async function submitScore(
  gameId: string,
  playerName: string,
  score: number,
): Promise<SubmitScoreResult> {
  if (!isGameId(gameId)) return { ok: false, error: "Juego desconocido" };
  if (typeof playerName !== "string")
    return { ok: false, error: "Nombre inválido" };
  const name = playerName.trim().toUpperCase().slice(0, 10);
  if (name.length < 1) return { ok: false, error: "Nombre inválido" };
  if (!Number.isSafeInteger(score) || score < 0 || score > 2147483647) {
    return { ok: false, error: "Puntuación inválida" };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from(SCORE_TABLES[gameId])
      .insert({ player_name: name, score })
      .select("created_at")
      .single();
    if (error) return { ok: false, error: "No se pudo guardar la puntuación" };

    // Fila ya insertada: si falla el cálculo del rango no se reporta error (evita duplicados al reintentar).
    const rank = await getRank(gameId, score, data.created_at).catch(() => 0);
    revalidatePath("/salon");
    revalidatePath(`/juegos/${gameId}`);
    return { ok: true, rank };
  } catch {
    return { ok: false, error: "No se pudo guardar la puntuación" };
  }
}
