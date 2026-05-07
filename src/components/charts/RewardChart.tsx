'use client';

// ============================================================================
// RewardChart — Line chart showing reward trend over episodes
// ============================================================================

import React, { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';

interface RewardChartProps {
  rewardHistory: number[];
}

export default function RewardChart({ rewardHistory }: RewardChartProps) {
  const data = useMemo(() => {
    return rewardHistory.map((reward, i) => ({
      episode: i + 1,
      reward,
      // Moving average (window of 5)
      avg: i >= 4
        ? rewardHistory.slice(i - 4, i + 1).reduce((a, b) => a + b, 0) / 5
        : reward,
    }));
  }, [rewardHistory]);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm" style={{ color: '#444466', fontFamily: 'JetBrains Mono' }}>
        No episode data yet. Start playing!
      </div>
    );
  }

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1a3e" />
          <XAxis
            dataKey="episode"
            stroke="#444466"
            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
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
          <ReferenceLine y={0} stroke="#333355" strokeDasharray="3 3" />
          <Line
            type="monotone"
            dataKey="reward"
            stroke="#00f0ff"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="avg"
            stroke="#ff00aa"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
            strokeDasharray="5 3"
          />
        </LineChart>
      </ResponsiveContainer>
      <div className="flex justify-center gap-4 mt-1">
        <span className="text-xs" style={{ color: '#00f0ff', fontFamily: 'JetBrains Mono' }}>
          ● Reward
        </span>
        <span className="text-xs" style={{ color: '#ff00aa', fontFamily: 'JetBrains Mono' }}>
          ● Avg (5ep)
        </span>
      </div>
    </div>
  );
}
