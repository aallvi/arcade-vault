"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getMyBest } from "@/app/juegos/[id]/jugar/actions";
import { GAMES } from "@/lib/games";
import type { ScoreRow } from "@/lib/leaderboard";
import { fmt, formatDate } from "@/lib/scores";
import { useSession } from "./session-provider";

export type Boards = Record<string, ScoreRow[]>;

export function HallOfFame({
  boards,
  failed = false,
}: {
  boards: Boards;
  failed?: boolean;
}) {
  const { user } = useSession();
  const [tab, setTab] = useState(GAMES[0].id);
  const rows = boards[tab] ?? [];
  const game = GAMES.find((g) => g.id === tab)!;
  const [best, setBest] = useState<{
    key: string;
    row: ScoreRow | null;
  } | null>(null);

  const userName = user?.name;
  const bestKey = userName ? `${tab}:${userName}` : null;

  useEffect(() => {
    if (!userName || !bestKey) return;
    let cancelled = false;
    getMyBest(tab, userName).then((row) => {
      if (!cancelled) setBest({ key: bestKey, row });
    });
    return () => {
      cancelled = true;
    };
  }, [tab, userName, bestKey]);

  const youRow = best && best.key === bestKey ? best.row : null;

  const slot = (i: number) => rows[i];
  const cell = (i: number) => {
    const r = slot(i);
    return (
      <>
        <div className="name">{r ? r.player_name : "---"}</div>
        <div className="score" style={i === 0 ? { fontSize: 20 } : undefined}>
          {r ? fmt(r.score) : "---"}
        </div>
        <div className="date">{r ? formatDate(r.created_at) : "---"}</div>
      </>
    );
  };

  return (
    <div className="av-hall fade-in">
      <div className="hall-head">
        <h1>SALÓN DE LA FAMA</h1>
        <p className="pixel" style={{ fontSize: 10 }}>
          LOS NOMBRES QUE NUNCA SE BORRAN DE LA PANTALLA
        </p>
      </div>

      <div className="hall-tabs">
        {GAMES.map((g) => (
          <button
            key={g.id}
            className={"chip" + (tab === g.id ? " active" : "")}
            onClick={() => setTab(g.id)}
          >
            {g.title}
          </button>
        ))}
      </div>

      {failed && (
        <p
          className="mono"
          style={{ color: "var(--magenta)", fontSize: 12, textAlign: "center" }}
        >
          ▸ NO SE PUDO CARGAR EL RANKING
        </p>
      )}

      {rows.length === 0 && !failed ? (
        <div style={{ textAlign: "center", padding: "48px 0" }}>
          <div className="pixel neon-yellow" style={{ fontSize: 20 }}>
            SÉ EL PRIMERO
          </div>
          <div
            className="mono"
            style={{
              fontSize: 11,
              color: "var(--ink-dim)",
              marginTop: 10,
              letterSpacing: "0.16em",
            }}
          >
            AÚN NO HAY PUNTUACIONES EN {game.title}
          </div>
          <Link
            href={`/juegos/${game.id}/jugar`}
            className="btn lg"
            style={{ marginTop: 20, display: "inline-block" }}
          >
            ▶ JUGAR
          </Link>
        </div>
      ) : (
        rows.length > 0 && (
          <>
            <div className="podium">
              <div className="podium-slot silver">
                <div className="rank-num">02</div>
                {cell(1)}
              </div>
              <div className="podium-slot gold">
                <div
                  className="pixel"
                  style={{
                    fontSize: 9,
                    color: "var(--gold)",
                    letterSpacing: "0.18em",
                  }}
                >
                  CAMPEÓN
                </div>
                <div
                  className="rank-num"
                  style={{ fontSize: 36, marginTop: 4 }}
                >
                  01
                </div>
                {cell(0)}
              </div>
              <div className="podium-slot bronze">
                <div className="rank-num">03</div>
                {cell(2)}
              </div>
            </div>

            <div className="hall-table">
              <div className="th">
                <div>RANGO</div>
                <div>JUGADOR</div>
                <div>PUNTUACIÓN</div>
                <div>FECHA</div>
              </div>
              {rows.map((r, i) => (
                <div
                  key={r.rank}
                  className={
                    "tr" +
                    (i === 0
                      ? " top1"
                      : i === 1
                        ? " top2"
                        : i === 2
                          ? " top3"
                          : "")
                  }
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="rk">#{String(r.rank).padStart(2, "0")}</div>
                  <div className="pl">{r.player_name}</div>
                  <div className="sc">{fmt(r.score)}</div>
                  <div className="dt">{formatDate(r.created_at)}</div>
                </div>
              ))}
              {user && youRow && (
                <>
                  <div className="tr you-label">
                    ▸ TU MEJOR MARCA EN {game.title}
                  </div>
                  <div
                    className="tr you"
                    style={{ animationDelay: `${rows.length * 50 + 50}ms` }}
                  >
                    <div className="rk" style={{ color: "var(--yellow)" }}>
                      #{String(youRow.rank).padStart(2, "0")}
                    </div>
                    <div className="pl" style={{ color: "var(--yellow)" }}>
                      {youRow.player_name}
                    </div>
                    <div
                      className="sc"
                      style={{
                        color: "var(--yellow)",
                        textShadow: "0 0 6px rgba(245,255,0,0.5)",
                      }}
                    >
                      {fmt(youRow.score)}
                    </div>
                    <div className="dt">{formatDate(youRow.created_at)}</div>
                  </div>
                </>
              )}
            </div>
          </>
        )
      )}

      <div style={{ textAlign: "center", marginTop: 32 }}>
        <Link href="/biblioteca" className="btn lg">
          VOLVER A LA BIBLIOTECA
        </Link>
      </div>
    </div>
  );
}
