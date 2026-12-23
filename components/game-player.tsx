"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Game } from "@/lib/games";
import type { GameStats } from "@/lib/games/engine";
import { GAME_CANVASES } from "./games";
import { fmt } from "@/lib/scores";
import { submitScore } from "@/app/juegos/[id]/jugar/actions";
import { useSession } from "./session-provider";

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useSession();
  const Canvas = GAME_CANVASES[game.id];
  const [mockScore, setScore] = useState(0);
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    lives: 3,
    level: 1,
  });
  const [runId, setRunId] = useState(0);
  const [endSignal, setEndSignal] = useState(0);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const [typedName, setTypedName] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [rank, setRank] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const savingRef = useRef(false);

  const name = typedName ?? user?.name ?? "INVITADO";
  const score = Canvas ? stats.score : mockScore;
  const lives = Canvas ? stats.lives : 3;
  const level = Canvas ? stats.level : 1 + Math.floor(mockScore / 2500);

  const handleStats = useCallback((s: GameStats) => setStats(s), []);
  const handleGameOver = useCallback((finalScore: number) => {
    setStats((s) => ({ ...s, score: finalScore }));
    setOver(true);
  }, []);

  useEffect(() => {
    if (Canvas || over || paused) return;
    const t = setInterval(
      () => setScore((s) => s + Math.floor(10 + Math.random() * 90)),
      220,
    );
    return () => clearInterval(t);
  }, [Canvas, over, paused]);

  const restart = () => {
    setScore(0);
    setStats({ score: 0, lives: 3, level: 1 });
    setRunId((r) => r + 1);
    setPaused(false);
    setOver(false);
    setSaved(false);
    setRank(0);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (savingRef.current || saved) return;
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await submitScore(game.id, name, score);
      if (res.ok) {
        setRank(res.rank);
        setSaved(true);
      } else {
        setSaveError(res.error);
      }
    } catch {
      setSaveError("Error de red. Inténtalo de nuevo");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="av-player fade-in">
      <div className="player-hud">
        <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
          <div className="hud-stat">
            <div className="l">Jugador</div>
            <div className="v" style={{ color: "var(--ink)" }}>
              {name}
            </div>
          </div>
          <div className="hud-stat">
            <div className="l">Puntuación</div>
            <div className="v">{fmt(score)}</div>
          </div>
          <div className="hud-stat lives">
            <div className="l">Vidas</div>
            <div className="v">{"♥ ".repeat(lives).trim() || "—"}</div>
          </div>
          <div className="hud-stat level">
            <div className="l">Nivel</div>
            <div className="v">{String(level).padStart(2, "0")}</div>
          </div>
        </div>
        <div className="hud-actions">
          <button
            className="btn yellow"
            onClick={(e) => {
              e.currentTarget.blur();
              setPaused((p) => !p);
            }}
          >
            {paused ? "REANUDAR" : "PAUSA"}
          </button>
          <button
            className="btn magenta"
            onClick={(e) => {
              e.currentTarget.blur();
              if (Canvas) setEndSignal((n) => n + 1);
              else setOver(true);
            }}
          >
            FIN
          </button>
          <Link href={`/juegos/${game.id}`} className="btn ghost">
            SALIR
          </Link>
        </div>
      </div>

      <div className="crt">
        <div className="crt-screen">
          {Canvas ? (
            <Canvas
              onStats={handleStats}
              onGameOver={handleGameOver}
              paused={paused}
              runId={runId}
              endSignal={endSignal}
            />
          ) : (
            <div className="game-arena">
              <div className="grid-floor"></div>
              <div className="enemy e1"></div>
              <div className="enemy e2"></div>
              <div className="enemy e3"></div>
              <div className="player-ship"></div>
            </div>
          )}
          {paused && (
            <div
              className="crt-content"
              style={{ background: "rgba(0,0,0,0.6)", zIndex: 5 }}
            >
              <div>
                <div className="pixel neon-yellow" style={{ fontSize: 22 }}>
                  EN PAUSA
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
                  PULSA REANUDAR PARA CONTINUAR
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="crt-bottom">
          <span className="led">SEÑAL OK</span>
          <span>{game.title} · CRT-83 · 60 HZ</span>
          <span>CARGA · 1MB</span>
        </div>
      </div>

      {over && (
        <div className="modal-bd">
          <div className="modal">
            <h2>FIN DEL JUEGO</h2>
            <div className="final-label">PUNTUACIÓN FINAL</div>
            <div className="final">{fmt(score)}</div>
            {!saved ? (
              <div className="input-row">
                <input
                  value={name}
                  onChange={(e) =>
                    setTypedName(e.target.value.toUpperCase().slice(0, 10))
                  }
                  placeholder="TUS INICIALES"
                />
                <button
                  className="btn yellow"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving
                    ? "GUARDANDO…"
                    : saveError
                      ? "REINTENTAR"
                      : "GUARDAR PUNTUACIÓN"}
                </button>
              </div>
            ) : (
              <div className="toast-saved">
                ▸ PUNTUACIÓN GUARDADA
                {rank > 0 ? ` · #${rank} EN ${game.title}` : ""}_
              </div>
            )}
            {saveError && !saved && (
              <div
                className="mono"
                style={{ color: "var(--magenta)", fontSize: 11, marginTop: 8 }}
              >
                ▸ {saveError}
              </div>
            )}
            <div className="actions">
              <button className="btn" onClick={restart}>
                JUGAR DE NUEVO
              </button>
              <Link href="/biblioteca" className="btn magenta">
                VOLVER AL VAULT
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
