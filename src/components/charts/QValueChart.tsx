'use client';

// ============================================================================
// QValueChart — Bar chart showing Q-values for all actions in current state
// ============================================================================

import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts';
import { ActionType } from '@/game/types';

interface QValueChartProps {
  qValues: Record<ActionType, number>;
}

const ACTION_LABELS: Record<ActionType, string> = {
  move_toward: 'CHASE',
  move_away: 'RETREAT',
  move_strafe: 'STRAFE',
  attack: 'ATTACK',
  defend: 'DEFEND',
  dodge: 'DODGE',
  idle: 'IDLE',
};

const ACTION_COLORS: Record<ActionType, string> = {
  move_toward: '#3377ff',
  move_away: '#3377ff',
  move_strafe: '#3377ff',
  attack: '#ff3355',
  defend: '#00ff88',
  dodge: '#ffe600',
  idle: '#666688',
};

export default function QValueChart({ qValues }: QValueChartProps) {
  const data = useMemo(() => {
    const entries = Object.entries(qValues) as [ActionType, number][];
    const maxVal = Math.max(...entries.map(([, v]) => v));

    return entries.map(([action, value]) => ({
      action: ACTION_LABELS[action] || action,
      value: parseFloat(value.toFixed(3)),
      isBest: value === maxVal && maxVal !== 0,
      color: ACTION_COLORS[action] || '#666',
      rawAction: action,
    }));
  }, [qValues]);

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1a3e" />
          <XAxis
            dataKey="action"
            stroke="#444466"
            tick={{ fontSize: 8, fontFamily: 'Orbitron', fill: '#6666aa' }}
            interval={0}
            angle={-30}
            textAnchor="end"
            height={40}
          />
          <YAxis
            stroke="#444466"
            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(13, 13, 26, 0.95)',
              border: '1px solid #00f0ff33',
              borderRadius: '8px',
              fontFamily: 'JetBrains Mono',
              fontSize: '11px',
            }}
          />
          <Bar dataKey="value" isAnimationActive={false} radius={[3, 3, 0, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.isBest ? '#00ff88' : entry.color}
                fillOpacity={entry.isBest ? 0.9 : 0.5}
                stroke={entry.isBest ? '#00ff88' : 'transparent'}
                strokeWidth={entry.isBest ? 1 : 0}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
