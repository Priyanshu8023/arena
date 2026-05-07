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
    <div className="glass-panel p-4 space-y-4" id="control-panel">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-widest uppercase" style={{ fontFamily: 'Orbitron, sans-serif', color: '#00f0ff' }}>
          Controls
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ fontFamily: 'JetBrains Mono, monospace', color: mode === 'play' ? '#00ff88' : '#666' }}>
            PLAY
          </span>
          <button
            className={`toggle-switch ${mode === 'training' ? 'active' : ''}`}
            onClick={handleModeToggle}
            id="mode-toggle"
          />
          <span className="text-xs" style={{ fontFamily: 'JetBrains Mono, monospace', color: mode === 'training' ? '#00f0ff' : '#666' }}>
            TRAIN
          </span>
        </div>
      </div>

      {/* Start/Pause */}
      <button
        className="btn-neon green w-full"
        onClick={handleStart}
        id="start-pause-btn"
      >
        {gameState === 'menu' ? '▶ START GAME' : gameState === 'playing' ? '⏸ PAUSE' : gameState === 'paused' ? '▶ RESUME' : '▶ START'}
      </button>

      {/* Training Speed (only in training mode) */}
      {mode === 'training' && (
        <div>
          <label className="stat-label">Training Speed: {trainingSpeed}x</label>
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
            className="w-full mt-1"
            id="training-speed-slider"
          />
        </div>
      )}

      {/* Hyperparameters */}
      <div className="space-y-2 pt-2 border-t border-[#1a1a3e]">
        <h3 className="stat-label">Hyperparameters</h3>

        <div>
          <div className="flex justify-between">
            <span className="stat-label">Learning Rate (α)</span>
            <span className="text-xs" style={{ fontFamily: 'JetBrains Mono', color: '#00f0ff' }}>{learningRate.toFixed(3)}</span>
          </div>
          <input
            type="range" min={0.001} max={0.5} step={0.001}
            value={learningRate}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setLearningRate(v);
              engine?.setLearningRate(v);
            }}
            className="w-full"
            id="learning-rate-slider"
          />
        </div>

        <div>
          <div className="flex justify-between">
            <span className="stat-label">Discount Factor (γ)</span>
            <span className="text-xs" style={{ fontFamily: 'JetBrains Mono', color: '#00f0ff' }}>{discountFactor.toFixed(3)}</span>
          </div>
          <input
            type="range" min={0.5} max={0.999} step={0.001}
            value={discountFactor}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setDiscountFactor(v);
              engine?.setDiscountFactor(v);
            }}
            className="w-full"
            id="discount-factor-slider"
          />
        </div>

        <div>
          <div className="flex justify-between">
            <span className="stat-label">Exploration (ε)</span>
            <span className="text-xs" style={{ fontFamily: 'JetBrains Mono', color: '#ffe600' }}>{epsilon.toFixed(3)}</span>
          </div>
          <input
            type="range" min={0.01} max={1.0} step={0.01}
            value={epsilon}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setEpsilon(v);
              engine?.setEpsilon(v);
            }}
            className="w-full"
            id="epsilon-slider"
          />
        </div>
      </div>

      {/* Save/Load/Export */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1a1a3e]">
        <button className="btn-neon" onClick={handleSave} id="save-btn">💾 Save</button>
        <button className="btn-neon" onClick={handleLoad} id="load-btn">📂 Load</button>
        <button className="btn-neon" onClick={handleExport} id="export-btn">📤 Export</button>
        <button className="btn-neon" onClick={handleImport} id="import-btn">📥 Import</button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Reset */}
      <button
        className={`btn-neon ${showConfirmReset ? 'red' : 'magenta'} w-full`}
        onClick={handleReset}
        id="reset-btn"
      >
        {showConfirmReset ? '⚠ CONFIRM RESET' : '🔄 Reset Training'}
      </button>
    </div>
  );
}
