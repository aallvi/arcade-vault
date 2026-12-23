import { getTopScores, isGameId } from "@/lib/leaderboard";
import { fmt, formatDate } from "@/lib/scores";

export async function GameLeaderboard({ gameId }: { gameId: string }) {
  if (!isGameId(gameId)) return null;
  let rows;
  try {
    rows = await getTopScores(gameId, 10);
  } catch {
    return (
      <p className="mono" style={{ color: "var(--magenta)", fontSize: 12 }}>
        ▸ NO SE PUDO CARGAR EL RANKING
      </p>
    );
  }

  if (rows.length === 0) {
    return (
      <p
        className="pixel"
        style={{ fontSize: 10, color: "var(--ink-dim)", padding: "16px 0" }}
      >
        SÉ EL PRIMERO
      </p>
    );
  }

  return (
    <>
      {rows.map((r, i) => (
        <div
          key={r.rank}
          className={
            "lb-row" +
            (i === 0 ? " top1" : i === 1 ? " top2" : i === 2 ? " top3" : "")
          }
        >
          <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
          <div className="pl">
            {r.player_name}
            <div
              style={{
                fontSize: 10,
                color: "var(--ink-faint)",
                letterSpacing: "0.1em",
              }}
            >
              {formatDate(r.created_at)}
            </div>
          </div>
          <div className="sc">{fmt(r.score)}</div>
        </div>
      ))}
    </>
  );
}

export function LeaderboardFallback() {
  return (
    <p
      className="mono"
      style={{ fontSize: 11, color: "var(--ink-faint)", padding: "16px 0" }}
    >
      CARGANDO…
    </p>
  );
}
