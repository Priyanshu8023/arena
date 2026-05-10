'use client';

// ============================================================================
// ControlPanel — Game controls, mode toggle, hyperparameter sliders
// ============================================================================

import React, { useState, useRef } from 'react';
import { GameEngine } from '@/game/Engine';
import { GameMode, GameState } from '@/game/types';

interface ControlPanelProps {
  engine: GameEngine | null;
  gameState: GameState;
  onModeChange: (mode: GameMode) => void;
}

export default function ControlPanel({ engine, gameState, onModeChange }: ControlPanelProps) {
  const [mode, setMode] = useState<GameMode>('play');
  const [trainingSpeed, setTrainingSpeed] = useState(5);
  const [learningRate, setLearningRate] = useState(0.1);
  const [discountFactor, setDiscountFactor] = useState(0.95);
  const [epsilon, setEpsilon] = useState(1.0);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleModeToggle = () => {
    const newMode = mode === 'play' ? 'training' : 'play';
    setMode(newMode);
    engine?.setMode(newMode);
    onModeChange(newMode);
  };

  const handleStart = () => {
    if (gameState === 'menu') {
      engine?.start();
    } else if (gameState === 'paused') {
      engine?.resume();
    } else if (gameState === 'playing') {
      engine?.pause();
    }
  };

  const handleSave = () => engine?.saveModel();
  const handleLoad = () => {
    const loaded = engine?.loadModel();
    if (!loaded) alert('No saved model found.');
  };
  const handleExport = () => engine?.exportModelAsFile();

  const handleImport = () => fileInputRef.current?.click();
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && engine) {
      await engine.importModelFromFile(file);
    }
  };

  const handleReset = () => {
    if (showConfirmReset) {
      engine?.resetTraining();
      setShowConfirmReset(false);
      setEpsilon(1.0);
    } else {
      setShowConfirmReset(true);
      setTimeout(() => setShowConfirmReset(false), 3000);
    }
  };

  return (
    <div className="cq-glass-card p-5 space-y-5" id="control-panel">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.1)] pb-3">
        <h2 className="text-sm font-heading font-bold tracking-widest uppercase text-[var(--color-cq-cyan)] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--color-cq-cyan)] shadow-[var(--glow-cyan)] animate-pulse" />
          Mission Control
        </h2>
        <div className="flex items-center gap-3 bg-[rgba(0,0,0,0.3)] px-3 py-1.5 rounded-full border border-[rgba(255,255,255,0.05)]">
          <span className={`text-[10px] font-mono transition-colors ${mode === 'play' ? 'text-[var(--color-cq-cyan)]' : 'text-gray-500'}`}>
            COMBAT
          </span>
          <button
            className={`toggle-switch ${mode === 'training' ? 'active' : ''}`}
            onClick={handleModeToggle}
            id="mode-toggle"
          />
          <span className={`text-[10px] font-mono transition-colors ${mode === 'training' ? 'text-[#ffe600]' : 'text-gray-500'}`}>
            TRAIN
          </span>
        </div>
      </div>

      {/* Start/Pause */}
      <button
        className={`w-full py-3 rounded text-xs font-heading font-bold tracking-widest uppercase transition-all shadow-lg border relative overflow-hidden group ${
          gameState === 'playing' 
            ? 'bg-[rgba(255,0,229,0.1)] border-[var(--color-cq-pink)] text-[var(--color-cq-pink)] hover:bg-[rgba(255,0,229,0.2)] hover:shadow-[var(--glow-cq-pink)]' 
            : 'bg-[rgba(0,245,255,0.1)] border-[var(--color-cq-cyan)] text-[var(--color-cq-cyan)] hover:bg-[rgba(0,245,255,0.2)] hover:shadow-[var(--glow-cyan)]'
        }`}
        onClick={handleStart}
        id="start-pause-btn"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[rgba(255,255,255,0.1)] to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
        {gameState === 'menu' ? '▶ INITIALIZE COMBAT' : gameState === 'playing' ? '⏸ SUSPEND' : gameState === 'paused' ? '▶ RESUME' : '▶ START'}
      </button>

      {/* Training Speed (only in training mode) */}
      {mode === 'training' && (
        <div className="bg-[rgba(0,0,0,0.2)] p-3 rounded border border-[rgba(255,230,0,0.2)]">
          <label className="text-[10px] font-mono text-gray-400 uppercase tracking-widest flex justify-between mb-2">
            <span>Clock Speed</span>
            <span className="text-[#ffe600]">{trainingSpeed}x</span>
          </label>
          <input
            type="range"
            min={1}
            max={20}
            value={trainingSpeed}
            onChange={(e) => {
              const v = parseInt(e.target.value);
              setTrainingSpeed(v);
              engine?.setTrainingSpeed(v);
            }}
            className="w-full accent-[#ffe600]"
            id="training-speed-slider"
          />
        </div>
      )}

      {/* Hyperparameters */}
      <div className="space-y-4 pt-2">
        <h3 className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Neural Parameters</h3>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Learn Rate (α)</span>
              <span className="text-[10px] font-mono text-[var(--color-cq-cyan)]">{learningRate.toFixed(3)}</span>
            </div>
            <input
              type="range" min={0.001} max={0.5} step={0.001}
              value={learningRate}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setLearningRate(v);
                engine?.setLearningRate(v);
              }}
              className="w-full accent-[var(--color-cq-cyan)]"
              id="learning-rate-slider"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Discount (γ)</span>
              <span className="text-[10px] font-mono text-[var(--color-cq-purple)]">{discountFactor.toFixed(3)}</span>
            </div>
            <input
              type="range" min={0.5} max={0.999} step={0.001}
              value={discountFactor}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setDiscountFactor(v);
                engine?.setDiscountFactor(v);
              }}
              className="w-full accent-[var(--color-cq-purple)]"
              id="discount-factor-slider"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Exploration (ε)</span>
              <span className="text-[10px] font-mono text-[#ffe600]">{epsilon.toFixed(3)}</span>
            </div>
            <input
              type="range" min={0.01} max={1.0} step={0.01}
              value={epsilon}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setEpsilon(v);
                engine?.setEpsilon(v);
              }}
              className="w-full accent-[#ffe600]"
              id="epsilon-slider"
            />
          </div>
        </div>
      </div>

      {/* Save/Load/Export */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[rgba(255,255,255,0.1)]">
        <button className="py-2 text-[10px] font-mono font-bold tracking-widest uppercase border border-[rgba(255,255,255,0.1)] rounded hover:bg-[rgba(255,255,255,0.05)] text-gray-300 transition-colors" onClick={handleSave}>💾 Save</button>
        <button className="py-2 text-[10px] font-mono font-bold tracking-widest uppercase border border-[rgba(255,255,255,0.1)] rounded hover:bg-[rgba(255,255,255,0.05)] text-gray-300 transition-colors" onClick={handleLoad}>📂 Load</button>
        <button className="py-2 text-[10px] font-mono font-bold tracking-widest uppercase border border-[rgba(255,255,255,0.1)] rounded hover:bg-[rgba(255,255,255,0.05)] text-gray-300 transition-colors" onClick={handleExport}>📤 Export</button>
        <button className="py-2 text-[10px] font-mono font-bold tracking-widest uppercase border border-[rgba(255,255,255,0.1)] rounded hover:bg-[rgba(255,255,255,0.05)] text-gray-300 transition-colors" onClick={handleImport}>📥 Import</button>
        <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileChange} className="hidden" />
      </div>

      {/* Reset */}
      <button
        className={`w-full py-2 mt-2 text-[10px] font-mono font-bold tracking-widest uppercase border rounded transition-colors ${
          showConfirmReset 
            ? 'bg-[rgba(255,51,85,0.2)] border-[#ff3355] text-[#ff3355]' 
            : 'border-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,51,85,0.1)] hover:border-[#ff3355] hover:text-[#ff3355] text-gray-400'
        }`}
        onClick={handleReset}
      >
        {showConfirmReset ? '⚠ CONFIRM PURGE' : '🔄 PURGE NEURAL DATA'}
      </button>
    </div>
  );
}
