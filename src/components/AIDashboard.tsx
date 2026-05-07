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
    <div className="glass-panel-magenta flex flex-col h-full" id="ai-dashboard">
      {/* Dashboard Header */}
      <div className="p-3 pb-0">
        <h2
          className="text-sm font-bold tracking-widest uppercase mb-3"
          style={{ fontFamily: 'Orbitron, sans-serif', color: '#ff00aa' }}
        >
          🧠 AI Learning Dashboard
        </h2>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[#1a1a3e] overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              id={`tab-${tab.id}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3">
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
      <div className="text-center py-8" style={{ color: '#444466', fontFamily: 'JetBrains Mono' }}>
        Waiting for game data...
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Key metrics grid */}
      <div className="grid grid-cols-2 gap-2">
        <StatCard label="Episode" value={`#${stats.episodeNumber}`} color="#00f0ff" />
        <StatCard label="Win Rate" value={`${(stats.winRate * 100).toFixed(1)}%`} color={stats.winRate > 0.5 ? '#00ff88' : '#ff3355'} />
        <StatCard label="Epsilon (ε)" value={stats.currentEpsilon.toFixed(3)} color="#ffe600" />
        <StatCard label="Q-Table Size" value={stats.qTableSize.toLocaleString()} color="#b000ff" />
        <StatCard label="Avg Reward" value={stats.avgReward.toFixed(1)} color={stats.avgReward > 0 ? '#00ff88' : '#ff3355'} />
        <StatCard label="Episode Reward" value={stats.totalReward.toFixed(1)} color="#00f0ff" />
      </div>

      {/* Player Style */}
      <div className="glass-panel p-3">
        <div className="stat-label mb-2">Player Style Detected</div>
        <div className="flex items-center gap-2">
          <span className="text-lg">{STYLE_ICONS[stats.playerStyle] || '❓'}</span>
          <span
            className="text-sm font-bold uppercase tracking-wider"
            style={{ fontFamily: 'Orbitron', color: STYLE_COLORS[stats.playerStyle] || '#888' }}
          >
            {stats.playerStyle}
          </span>
        </div>
        {/* Action distribution mini bars */}
        <div className="mt-2 space-y-1">
          {Object.entries(stats.playerActionDistribution).map(([action, pct]) => (
            <div key={action} className="flex items-center gap-2">
              <span className="text-xs w-16 text-right" style={{ fontFamily: 'JetBrains Mono', color: '#6666aa', fontSize: '0.6rem' }}>
                {action.toUpperCase()}
              </span>
              <div className="flex-1 h-1.5 bg-[#0a0a1a] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${(pct as number) * 100}%`,
                    background: action === 'attacking' ? '#ff3355' :
                      action === 'defending' ? '#00ff88' :
                        action === 'dodging' ? '#ffe600' :
                          action === 'moving' ? '#3377ff' : '#444466',
                  }}
                />
              </div>
              <span className="text-xs w-8" style={{ fontFamily: 'JetBrains Mono', color: '#555', fontSize: '0.6rem' }}>
                {((pct as number) * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Learning Parameters */}
      <div className="glass-panel p-3">
        <div className="stat-label mb-1">Learning Parameters</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="text-xs" style={{ fontFamily: 'JetBrains Mono', color: '#00f0ff' }}>
              α={stats.learningRate.toFixed(3)}
            </div>
            <div className="stat-label">Learn Rate</div>
          </div>
          <div>
            <div className="text-xs" style={{ fontFamily: 'JetBrains Mono', color: '#00f0ff' }}>
              γ={stats.discountFactor.toFixed(3)}
            </div>
            <div className="stat-label">Discount</div>
          </div>
          <div>
            <div className="text-xs" style={{ fontFamily: 'JetBrains Mono', color: '#ffe600' }}>
              ε={stats.currentEpsilon.toFixed(3)}
            </div>
            <div className="stat-label">Explore</div>
          </div>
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
