'use client';

// ============================================================================
// GameCanvas — React wrapper for the HTML5 Canvas game
// ============================================================================

import React, { useRef, useEffect, useCallback } from 'react';
import { GameEngine } from '@/game/Engine';
import { GameState, AIStatsSnapshot, RoundResult, DecisionInfo, GameMode } from '@/game/types';

interface GameCanvasProps {
  onEngineReady: (engine: GameEngine) => void;
  onStatsUpdate: (stats: AIStatsSnapshot) => void;
  onRoundEnd: (result: RoundResult) => void;
  onDecision: (decision: DecisionInfo) => void;
  onGameStateChange: (state: GameState) => void;
}

export default function GameCanvas({
  onEngineReady,
  onStatsUpdate,
  onRoundEnd,
  onDecision,
  onGameStateChange,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new GameEngine({
      onStatsUpdate,
      onRoundEnd,
      onDecision,
      onGameStateChange,
    });

    engine.attach(canvasRef.current);
    engineRef.current = engine;
    onEngineReady(engine);

    return () => {
      engine.detach();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="canvas-container" id="game-canvas-container">
      <canvas
        ref={canvasRef}
        id="game-canvas"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
