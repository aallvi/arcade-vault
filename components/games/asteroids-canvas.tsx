"use client";

import { useEffect, useRef } from "react";
import { createAsteroids } from "@/lib/games/asteroids/engine";
import type { GameEngine } from "@/lib/games/engine";
import type { GameCanvasProps } from "./index";

export function AsteroidsCanvas({
  onStats,
  onGameOver,
  paused,
  runId,
  endSignal,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Callbacks y props "vivos" sin recrear el motor.
  const onStatsRef = useRef(onStats);
  const onGameOverRef = useRef(onGameOver);
  const pausedRef = useRef(paused);
  const lastRunId = useRef(runId);
  const lastEndSignal = useRef(endSignal);

  useEffect(() => {
    onStatsRef.current = onStats;
    onGameOverRef.current = onGameOver;
    pausedRef.current = paused;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createAsteroids(canvas, {
      onStats: (s) => onStatsRef.current(s),
      onGameOver: (score) => onGameOverRef.current(score),
    });
    if (pausedRef.current) engine.pause();
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (paused) engineRef.current?.pause();
    else engineRef.current?.resume();
  }, [paused]);

  useEffect(() => {
    if (lastRunId.current === runId) return;
    lastRunId.current = runId;
    engineRef.current?.restart();
  }, [runId]);

  useEffect(() => {
    if (lastEndSignal.current === endSignal) return;
    lastEndSignal.current = endSignal;
    engineRef.current?.end();
  }, [endSignal]);

  return (
    <canvas ref={canvasRef} className="game-canvas" width={800} height={600} />
  );
}
