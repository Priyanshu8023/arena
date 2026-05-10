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
    <main className="flex flex-col min-h-screen bg-[var(--color-cq-bg)] relative overflow-hidden">
      {/* Premium Background Elements */}
      <div className="absolute inset-0 z-0 bg-grid-pattern opacity-10 pointer-events-none" />
      <div className="absolute top-0 -left-1/4 w-[600px] h-[600px] bg-[var(--color-cq-cyan)] rounded-full mix-blend-screen filter blur-[150px] opacity-[0.15] animate-pulse-glow pointer-events-none" />
      
      {/* Top Header Bar */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 cq-glass-card m-4 border-[rgba(0,245,255,0.2)]">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-heading font-black tracking-widest text-white drop-shadow-[var(--glow-cyan)]">
            CODEQUEST <span className="text-[var(--color-cq-pink)]">AI</span>
          </h1>
          <span className={`text-[10px] font-mono px-3 py-1 rounded border shadow-lg ${
            mode === 'training' 
              ? 'border-[#ffe600] text-[#ffe600] bg-[rgba(255,230,0,0.1)] shadow-[0_0_10px_rgba(255,230,0,0.2)]' 
              : 'border-[var(--color-cq-cyan)] text-[var(--color-cq-cyan)] bg-[rgba(0,245,255,0.1)] shadow-[0_0_10px_rgba(0,245,255,0.2)]'
          }`}>
            {mode === 'training' ? 'SYS.TRAINING' : 'SYS.COMBAT'}
          </span>
        </div>

        <div className="flex items-center gap-6">
          {stats && (
            <>
              <div className="text-right">
                <div className="text-[10px] font-mono text-gray-500 tracking-widest uppercase">Episode</div>
                <div className="text-sm font-mono text-[var(--color-cq-cyan)] drop-shadow-[var(--glow-cyan)]">
                  #{stats.episodeNumber.toString().padStart(4, '0')}
                </div>
              </div>
              <div className="w-px h-8 bg-[rgba(255,255,255,0.1)]" />
              <div className="text-right">
                <div className="text-[10px] font-mono text-gray-500 tracking-widest uppercase">Win Rate</div>
                <div className={`text-sm font-mono ${stats.winRate > 0.5 ? 'text-[var(--color-cq-cyan)]' : 'text-[var(--color-cq-pink)]'}`}>
                  {(stats.winRate * 100).toFixed(1)}%
                </div>
              </div>
              <div className="w-px h-8 bg-[rgba(255,255,255,0.1)]" />
              <div className="text-right">
                <div className="text-[10px] font-mono text-gray-500 tracking-widest uppercase">Epsilon</div>
                <div className="text-sm font-mono text-[#ffe600]">
                  {stats.currentEpsilon.toFixed(3)}
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Main Content — split layout */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row gap-4 px-4 pb-4 overflow-hidden">
        
        {/* Left side: Game Canvas + AI Dashboard (Swapped) */}
        <div className="flex flex-col gap-4 lg:w-[60%] min-w-0">
          
          {/* Game Canvas Container */}
          <div className="relative flex-none rounded-xl overflow-hidden border border-[rgba(0,245,255,0.3)] shadow-[0_0_20px_rgba(0,245,255,0.1)] bg-black h-[600px]">
            {/* Tech Corners */}
            <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-[var(--color-cq-cyan)] pointer-events-none z-10" />
            <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-[var(--color-cq-cyan)] pointer-events-none z-10" />
            <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-[var(--color-cq-cyan)] pointer-events-none z-10" />
            <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-[var(--color-cq-cyan)] pointer-events-none z-10" />
            
            <GameCanvas
              onEngineReady={handleEngineReady}
              onStatsUpdate={handleStatsUpdate}
              onRoundEnd={handleRoundEnd}
              onDecision={handleDecision}
              onGameStateChange={handleGameStateChange}
            />
          </div>

          {/* AI Dashboard (Now on the bottom left) */}
          <div className="flex-1 min-h-0">
            <AIDashboard stats={stats} decisions={decisions} />
          </div>
        </div>

        {/* Right side: Control Panel + Round History (Swapped) */}
        <div className="lg:w-[40%] min-w-0 flex flex-col gap-4">
          
          {/* Control Panel (Now on top right) */}
          <div className="flex-none">
            <ControlPanel
              engine={engine}
              gameState={gameState}
              onModeChange={handleModeChange}
            />
          </div>

          {/* Round History */}
          <div className="cq-glass-card p-4 flex-1 overflow-hidden flex flex-col border-[rgba(139,92,246,0.3)] shadow-[0_0_15px_rgba(139,92,246,0.1)]">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[rgba(255,255,255,0.1)]">
              <span className="w-2 h-2 rounded-full bg-[var(--color-cq-purple)] shadow-[var(--glow-cq-purple)] animate-pulse" />
              <h3 className="text-xs font-mono tracking-widest text-[var(--color-cq-purple)] uppercase">
                Combat Log
              </h3>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {roundResults.length === 0 && (
                <div className="text-center text-xs font-mono text-gray-600 mt-10">Awaiting combat data...</div>
              )}
              {roundResults.slice(-20).reverse().map((r, i) => (
                <div key={i} className="flex items-center justify-between font-mono text-[10px] p-2 bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] rounded">
                  <span className="text-gray-500 w-10">[{r.roundNumber.toString().padStart(3, '0')}]</span>
                  <span className={r.winner === 'enemy' ? 'text-[var(--color-cq-pink)]' : 'text-[var(--color-cq-cyan)]'}>
                    {r.winner === 'enemy' ? 'AGENT_WIN' : 'PLAYER_WIN'}
                  </span>
                  <span className="text-gray-400 w-16 text-right">RWD:{r.totalReward > 0 ? '+' : ''}{r.totalReward.toFixed(0)}</span>
                  <span className="text-[#ffe600] w-12 text-right">ε:{r.epsilon.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
