'use client';
import React from 'react';

const levels = [
  { level: 1, name: 'The Grid Awakening', dsa: 'Arrays & Strings', status: 'UNLOCKED' },
  { level: 2, name: 'Neon Protocol', dsa: 'Two Pointers & Sliding Window', status: 'LOCKED' },
  { level: 3, name: 'Synthwave Matrix', dsa: 'Dynamic Programming 1D', status: 'LOCKED' },
  { level: 4, name: 'Quantum Core', dsa: 'Graphs & Trees', status: 'LOCKED' },
];

export default function GameTimeline() {
  return (
    <section className="relative py-24 bg-[#0a0a14] z-10 overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-32 bg-[var(--color-cq-cyan)] opacity-5 filter blur-[150px]" />
      
      <div className="container mx-auto px-6 relative">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
            Campaign <span className="text-[var(--color-cq-cyan)]">Timeline</span>
          </h2>
          <p className="text-gray-400">Unlock sectors by optimizing your code.</p>
        </div>

        <div className="relative max-w-4xl mx-auto">
          {/* Vertical Line */}
          <div className="absolute left-[28px] md:left-1/2 top-0 bottom-0 w-1 bg-[#1a1a3e] -translate-x-1/2 rounded-full">
            <div className="w-full h-1/3 bg-gradient-to-b from-[var(--color-cq-cyan)] to-transparent rounded-full" />
          </div>

          <div className="flex flex-col gap-12">
            {levels.map((lvl, idx) => (
              <div key={idx} className={`relative flex items-center ${idx % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'} animate-slide-up`} style={{ animationDelay: `${idx * 0.2}s` }}>
                
                {/* Node */}
                <div className="absolute left-[28px] md:left-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-4 border-[#0a0a14] z-10 flex items-center justify-center
                  ${lvl.status === 'UNLOCKED' ? 'bg-[var(--color-cq-cyan)] shadow-[0_0_15px_#00F5FF]' : 'bg-[#1a1a3e]'}
                " />

                {/* Content */}
                <div className={`ml-16 md:ml-0 md:w-1/2 ${idx % 2 === 0 ? 'md:pr-16 text-left md:text-right' : 'md:pl-16 text-left'}`}>
                  <div className={`cq-glass-card p-6 inline-block w-full ${lvl.status === 'UNLOCKED' ? 'border-[rgba(0,245,255,0.3)] shadow-[0_0_20px_rgba(0,245,255,0.05)]' : 'opacity-70'}`}>
                    <span className={`text-xs font-mono mb-2 block ${lvl.status === 'UNLOCKED' ? 'text-[var(--color-cq-cyan)]' : 'text-gray-500'}`}>
                      LEVEL 0{lvl.level} // {lvl.status}
                    </span>
                    <h3 className="text-xl font-heading text-white mb-2">{lvl.name}</h3>
                    <p className="text-sm text-[var(--color-cq-purple)] font-mono bg-[rgba(139,92,246,0.1)] inline-block px-2 py-1 rounded">
                      {lvl.dsa}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
