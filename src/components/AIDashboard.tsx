'use client';

// ============================================================================
// AIDashboard — Tabbed dashboard for AI learning visualization
// ============================================================================

import React, { useState } from 'react';
import { AIStatsSnapshot, DecisionInfo, ActionType } from '@/game/types';
import RewardChart from './charts/RewardChart';
import QValueChart from './charts/QValueChart';
import EpsilonChart from './charts/EpsilonChart';
import DecisionLog from './DecisionLog';

interface AIDashboardProps {
  stats: AIStatsSnapshot | null;
  decisions: DecisionInfo[];
}

type TabId = 'overview' | 'qvalues' | 'rewards' | 'exploration' | 'decisions';

const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'qvalues', label: 'Q-Values' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'exploration', label: 'ε-Decay' },
  { id: 'decisions', label: 'Decisions' },
];

const STYLE_COLORS: Record<string, string> = {
  aggressive: '#ff3355',
  defensive: '#00ff88',
  evasive: '#ffe600',
  balanced: '#00f0ff',
};

const STYLE_ICONS: Record<string, string> = {
  aggressive: '⚔️',
  defensive: '🛡️',
  evasive: '💨',
  balanced: '⚖️',
};

export default function AIDashboard({ stats, decisions }: AIDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  const defaultQValues: Record<ActionType, number> = {
    move_toward: 0, move_away: 0, move_strafe: 0,
    attack: 0, defend: 0, dodge: 0, idle: 0,
  };

  return (
    <div className="cq-glass-card flex flex-col h-full border-[rgba(0,245,255,0.2)] shadow-[0_0_20px_rgba(0,245,255,0.05)]" id="ai-dashboard">
      {/* Dashboard Header */}
      <div className="p-4 pb-0">
        <h2 className="text-xs font-heading font-bold tracking-widest uppercase text-[var(--color-cq-cyan)] flex items-center gap-2 mb-4">
          <span className="w-2 h-2 rounded-full bg-[var(--color-cq-cyan)] shadow-[var(--glow-cyan)] animate-pulse" />
          Neural Telemetry
        </h2>

        {/* Segmented Control Tabs */}
        <div className="flex bg-[rgba(0,0,0,0.4)] p-1 rounded-lg border border-[rgba(255,255,255,0.05)] mb-2 overflow-x-auto custom-scrollbar">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`flex-1 py-1.5 px-3 text-[10px] font-mono tracking-widest uppercase rounded transition-all whitespace-nowrap ${
                activeTab === tab.id 
                  ? 'bg-[rgba(0,245,255,0.15)] text-[var(--color-cq-cyan)] shadow-[0_0_10px_rgba(0,245,255,0.2)] border border-[rgba(0,245,255,0.3)]' 
                  : 'text-gray-500 hover:text-gray-300 border border-transparent'
              }`}
              onClick={() => setActiveTab(tab.id)}
              id={`tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'overview' && (
          <OverviewTab stats={stats} />
        )}
        {activeTab === 'qvalues' && (
          <QValueChart qValues={stats?.currentQValues || defaultQValues} />
        )}
        {activeTab === 'rewards' && (
          <RewardChart rewardHistory={stats?.rewardHistory || []} />
        )}
        {activeTab === 'exploration' && (
          <EpsilonChart epsilonHistory={stats?.epsilonHistory || []} />
        )}
        {activeTab === 'decisions' && (
          <DecisionLog decisions={decisions} />
        )}
      </div>
    </div>
  );
}

function OverviewTab({ stats }: { stats: AIStatsSnapshot | null }) {
  if (!stats) {
    return (
      <div className="text-center py-12 flex flex-col items-center justify-center">
        <div className="w-8 h-8 border-2 border-[var(--color-cq-cyan)] border-dashed rounded-full animate-spin-slow opacity-50 mb-4" />
        <span className="text-[10px] font-mono tracking-widest text-gray-500">AWAITING TELEMETRY...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Key metrics grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Episode" value={`#${stats.episodeNumber.toString().padStart(4, '0')}`} color="var(--color-cq-cyan)" />
        <StatCard label="Win Rate" value={`${(stats.winRate * 100).toFixed(1)}%`} color={stats.winRate > 0.5 ? 'var(--color-cq-cyan)' : 'var(--color-cq-pink)'} />
        <StatCard label="Epsilon (ε)" value={stats.currentEpsilon.toFixed(3)} color="#ffe600" />
        <StatCard label="Q-Table Size" value={stats.qTableSize.toLocaleString()} color="var(--color-cq-purple)" />
        <StatCard label="Avg Reward" value={stats.avgReward.toFixed(1)} color={stats.avgReward > 0 ? 'var(--color-cq-cyan)' : 'var(--color-cq-pink)'} />
        <StatCard label="Eps Reward" value={stats.totalReward.toFixed(1)} color="var(--color-cq-cyan)" />
      </div>

      {/* Player Style */}
      <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] rounded p-4">
        <div className="text-[10px] font-mono text-gray-500 tracking-widest uppercase mb-3">Player Style Profile</div>
        <div className="flex items-center gap-3 mb-4 bg-[rgba(255,255,255,0.02)] p-2 rounded">
          <span className="text-2xl drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">{STYLE_ICONS[stats.playerStyle] || '❓'}</span>
          <span className="text-sm font-heading font-bold uppercase tracking-widest" style={{ color: STYLE_COLORS[stats.playerStyle] || '#888' }}>
            {stats.playerStyle}
          </span>
        </div>
        
        {/* Action distribution mini bars */}
        <div className="space-y-2">
          {Object.entries(stats.playerActionDistribution).map(([action, pct]) => (
            <div key={action} className="flex items-center gap-3">
              <span className="text-[8px] font-mono text-gray-400 uppercase w-16 text-right tracking-widest">
                {action}
              </span>
              <div className="flex-1 h-1 bg-[#1a1a3e] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(pct as number) * 100}%`,
                    background: action === 'attacking' ? 'var(--color-cq-pink)' :
                      action === 'defending' ? 'var(--color-cq-cyan)' :
                        action === 'dodging' ? '#ffe600' :
                          action === 'moving' ? 'var(--color-cq-purple)' : '#444466',
                    boxShadow: action === 'attacking' ? 'var(--glow-cq-pink)' :
                      action === 'defending' ? 'var(--glow-cyan)' : 'none'
                  }}
                />
              </div>
              <span className="text-[8px] font-mono text-gray-500 w-8">
                {((pct as number) * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="glass-panel p-2 text-center">
      <div className="stat-label">{label}</div>
      <div className="stat-value mt-0.5" style={{ color }}>{value}</div>
    </div>
  );
}
