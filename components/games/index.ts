import type { ComponentType } from "react";
import type { GameEngineCallbacks } from "@/lib/games/engine";
import { AsteroidsCanvas } from "./asteroids-canvas";

export interface GameCanvasProps {
  onStats: GameEngineCallbacks["onStats"];
  onGameOver: GameEngineCallbacks["onGameOver"];
  paused: boolean;
  /** Cambia al reiniciar → el componente llama engine.restart(). */
  runId: number;
  /** Cambia al pulsar FIN → engine.end(). */
  endSignal: number;
}

export const GAME_CANVASES: Record<string, ComponentType<GameCanvasProps>> = {
  rocas: AsteroidsCanvas,
};
