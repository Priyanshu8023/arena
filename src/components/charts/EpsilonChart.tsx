'use client';

// ============================================================================
// EpsilonChart — Area chart showing exploration vs exploitation over episodes
// ============================================================================

import React, { useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface EpsilonChartProps {
  epsilonHistory: number[];
}

export default function EpsilonChart({ epsilonHistory }: EpsilonChartProps) {
  const data = useMemo(() => {
    return epsilonHistory.map((eps, i) => ({
      episode: i + 1,
      exploration: parseFloat((eps * 100).toFixed(1)),
      exploitation: parseFloat(((1 - eps) * 100).toFixed(1)),
    }));
  }, [epsilonHistory]);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm" style={{ color: '#444466', fontFamily: 'JetBrains Mono' }}>
        No episode data yet.
      </div>
    );
  }

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1a3e" />
          <XAxis
            dataKey="episode"
            stroke="#444466"
            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
          />
          <YAxis
            stroke="#444466"
            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
            domain={[0, 100]}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              background: 'rgba(13, 13, 26, 0.95)',
              border: '1px solid #00f0ff33',
              borderRadius: '8px',
              fontFamily: 'JetBrains Mono',
              fontSize: '11px',
            }}
            formatter={(value) => `${value}%`}
          />
          <Area
            type="monotone"
            dataKey="exploration"
            stackId="1"
            stroke="#ffe600"
            fill="#ffe60022"
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="exploitation"
            stackId="1"
            stroke="#00f0ff"
            fill="#00f0ff22"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex justify-center gap-4 mt-1">
        <span className="text-xs" style={{ color: '#ffe600', fontFamily: 'JetBrains Mono' }}>
          ● Exploration
        </span>
        <span className="text-xs" style={{ color: '#00f0ff', fontFamily: 'JetBrains Mono' }}>
          ● Exploitation
        </span>
      </div>
    </div>
  );
}
