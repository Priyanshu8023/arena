'use client';

// ============================================================================
// DecisionLog — Scrolling log of AI decisions with reasoning
// ============================================================================

import React, { useRef, useEffect } from 'react';
import { DecisionInfo } from '@/game/types';

interface DecisionLogProps {
  decisions: DecisionInfo[];
}

export default function DecisionLog({ decisions }: DecisionLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [decisions]);

  if (decisions.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-sm" style={{ color: '#444466', fontFamily: 'JetBrains Mono' }}>
        Waiting for AI decisions...
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="h-48 overflow-y-auto pr-1 space-y-0.5"
      id="decision-log"
    >
      {decisions.map((d, i) => (
        <div
          key={i}
          className={`decision-entry ${d.wasExploration ? 'exploration' : ''}`}
        >
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: d.wasExploration ? '#ffe600' : '#00f0ff' }}
            />
            <span style={{ color: d.wasExploration ? '#ffe600aa' : '#00f0ffaa' }}>
              {d.reasoning}
            </span>
          </div>
          <div className="mt-0.5 flex gap-2 flex-wrap" style={{ color: '#555577', fontSize: '0.6rem' }}>
            {Object.entries(d.qValues).map(([action, value]) => (
              <span key={action} style={{ color: action === d.action ? '#00ff88' : '#444466' }}>
                {action.replace('move_', '').toUpperCase().slice(0, 4)}:{(value as number).toFixed(1)}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
