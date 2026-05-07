'use client';

// ============================================================================
// Main Page — Adaptive AI Enemy Arena
// Split layout: Game canvas + AI Dashboard
// ============================================================================

import React, { useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { GameEngine } from '@/game/Engine';
import { AIStatsSnapshot, RoundResult, DecisionInfo, GameState, GameMode } from '@/game/types';
import ControlPanel from '@/components/ControlPanel';
import AIDashboard from '@/components/AIDashboard';

// Dynamic import of GameCanvas to avoid SSR issues with canvas
const GameCanvas = dynamic(() => import('@/components/GameCanvas'), { ssr: false });

export default function HomePage() {
  const [engine, setEngine] = useState<GameEngine | null>(null);
  const [gameState, setGameState] = useState<GameState>('menu');
  const [stats, setStats] = useState<AIStatsSnapshot | null>(null);
  const [decisions, setDecisions] = useState<DecisionInfo[]>([]);
  const [roundResults, setRoundResults] = useState<RoundResult[]>([]);
  const [mode, setMode] = useState<GameMode>('play');

  const decisionsRef = useRef<DecisionInfo[]>([]);

  const handleEngineReady = useCallback((eng: GameEngine) => {
    setEngine(eng);
    // Try to auto-load saved model
    eng.loadModel();
  }, []);

  const handleStatsUpdate = useCallback((s: AIStatsSnapshot) => {
    setStats(s);
  }, []);

  const handleRoundEnd = useCallback((result: RoundResult) => {
    setRoundResults(prev => [...prev.slice(-50), result]);
  }, []);

  const handleDecision = useCallback((decision: DecisionInfo) => {
    decisionsRef.current = [...decisionsRef.current.slice(-30), decision];
    setDecisions([...decisionsRef.current]);
  }, []);

  const handleGameStateChange = useCallback((state: GameState) => {
    setGameState(state);
  }, []);

  const handleModeChange = useCallback((m: GameMode) => {
    setMode(m);
  }, []);

  return (
    <main className="flex flex-col min-h-screen bg-[#06060f]">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-[#1a1a3e]">
        <div className="flex items-center gap-3">
          <h1
            className="text-base font-black tracking-wider"
            style={{ fontFamily: 'Orbitron, sans-serif', color: '#00f0ff' }}
          >
            <span className="neon-text-cyan">ADAPTIVE AI</span>
            <span className="text-[#ff00aa] ml-1">ENEMY ARENA</span>
          </h1>
          <span
            className="text-xs px-2 py-0.5 rounded-full border"
            style={{
              fontFamily: 'JetBrains Mono',
              borderColor: mode === 'training' ? '#ffe60055' : '#00ff8855',
              color: mode === 'training' ? '#ffe600' : '#00ff88',
              background: mode === 'training' ? '#ffe60010' : '#00ff8810',
            }}
          >
            {mode === 'training' ? '🏋️ TRAINING' : '🎮 PLAY'}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {stats && (
            <>
              <div className="text-right">
                <div className="stat-label">Episode</div>
                <div className="text-xs font-bold" style={{ fontFamily: 'JetBrains Mono', color: '#00f0ff' }}>
                  #{stats.episodeNumber}
                </div>
              </div>
              <div className="text-right">
                <div className="stat-label">AI Win Rate</div>
                <div
                  className="text-xs font-bold"
                  style={{
                    fontFamily: 'JetBrains Mono',
                    color: stats.winRate > 0.5 ? '#00ff88' : stats.winRate > 0.3 ? '#ffe600' : '#ff3355',
                  }}
                >
                  {(stats.winRate * 100).toFixed(1)}%
                </div>
              </div>
              <div className="text-right">
                <div className="stat-label">ε-Greedy</div>
                <div className="text-xs font-bold" style={{ fontFamily: 'JetBrains Mono', color: '#ffe600' }}>
                  {stats.currentEpsilon.toFixed(3)}
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main Content — split layout */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3 p-3 overflow-hidden">
        {/* Left side: Game Canvas + Controls */}
        <div className="flex flex-col gap-3 lg:w-[60%] min-w-0">
          {/* Game Canvas */}
          <div className="flex-1 min-h-0">
            <GameCanvas
              onEngineReady={handleEngineReady}
              onStatsUpdate={handleStatsUpdate}
              onRoundEnd={handleRoundEnd}
              onDecision={handleDecision}
              onGameStateChange={handleGameStateChange}
            />
          </div>

          {/* Control Panel */}
          <ControlPanel
            engine={engine}
            gameState={gameState}
            onModeChange={handleModeChange}
          />
        </div>

        {/* Right side: AI Dashboard */}
        <div className="lg:w-[40%] min-w-0 flex flex-col min-h-0">
          <AIDashboard stats={stats} decisions={decisions} />

          {/* Round History */}
          {roundResults.length > 0 && (
            <div className="glass-panel mt-3 p-3 max-h-40 overflow-y-auto">
              <h3
                className="text-xs font-bold tracking-widest uppercase mb-2"
                style={{ fontFamily: 'Orbitron', color: '#b000ff' }}
              >
                Round History
              </h3>
              <div className="space-y-1">
                {roundResults.slice(-10).reverse().map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded"
                    style={{
                      fontFamily: 'JetBrains Mono',
                      fontSize: '0.65rem',
                      background: 'rgba(13, 13, 26, 0.5)',
                    }}
                  >
                    <span style={{ color: '#6666aa' }}>R{r.roundNumber}</span>
                    <span style={{ color: r.winner === 'enemy' ? '#ff3355' : '#00ff88' }}>
                      {r.winner === 'enemy' ? '🤖 AI Won' : '🎮 Player Won'}
                    </span>
                    <span style={{ color: r.totalReward > 0 ? '#00ff88' : '#ff3355' }}>
                      {r.totalReward > 0 ? '+' : ''}{r.totalReward.toFixed(0)}
                    </span>
                    <span style={{ color: '#444466' }}>
                      ε={r.epsilon.toFixed(3)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
