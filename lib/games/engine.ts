export interface GameStats {
  score: number;
  lives: number;
  level: number;
}

export interface GameEngineCallbacks {
  /** Solo cuando algún valor cambia. */
  onStats: (stats: GameStats) => void;
  /** Una vez por partida. */
  onGameOver: (finalScore: number) => void;
}

export interface GameEngine {
  pause(): void;
  resume(): void;
  /** Nueva partida desde cero; reanuda si estaba en pausa. */
  restart(): void;
  /** Fuerza game over inmediato (botón FIN). */
  end(): void;
  /** Cancela RAF y quita listeners. */
  destroy(): void;
}

export type CreateEngine = (
  canvas: HTMLCanvasElement,
  callbacks: GameEngineCallbacks,
) => GameEngine;
