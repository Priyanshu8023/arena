'use client';
import React from 'react';

export default function AIOpponentShowcase() {
  return (
    <section className="relative py-24 bg-[var(--color-cq-bg)] z-10 border-y border-[rgba(255,0,229,0.1)]">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5 mix-blend-overlay" />
      
      <div className="container mx-auto px-6 flex flex-col md:flex-row items-center gap-16 relative z-10">
        
        {/* Left - AI Visualization */}
        <div className="w-full md:w-1/2 relative h-[400px]">
          <div className="absolute inset-0 cq-glass-card border-[var(--color-cq-pink)] flex items-center justify-center overflow-hidden">
            <div className="w-64 h-64 border-2 border-[var(--color-cq-pink)] rounded-full border-dashed animate-spin-slow opacity-20 absolute" />
            <div className="w-48 h-48 border border-[var(--color-cq-cyan)] rounded-full animate-spin-slow opacity-30 absolute" style={{ animationDirection: 'reverse', animationDuration: '8s' }} />
            
            <div className="relative text-center">
              <div className="text-[var(--color-cq-pink)] text-6xl mb-4 drop-shadow-[var(--glow-cq-pink)]">🧠</div>
              <div className="font-mono text-xs text-[var(--color-cq-cyan)] mb-1">Q-Learning Agent v2.4</div>
              <div className="font-mono text-xs text-white">Epsilon: <span className="text-[var(--color-cq-pink)]">0.05</span></div>
            </div>

            {/* Simulated Data Streams */}
            <div className="absolute left-4 top-4 text-[8px] font-mono text-[var(--color-cq-cyan)] opacity-50">
              <p>{`> update(state, action, reward)`}</p>
              <p>{`> reward = +150 (HIT_PLAYER)`}</p>
              <p>{`> Bellman eq optimal path found`}</p>
            </div>
          </div>
        </div>

        {/* Right - Content */}
        <div className="w-full md:w-1/2">
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-6">
            The Enemy <span className="text-gradient-cq">Learns.</span>
          </h2>
          <p className="text-gray-300 font-body mb-8 text-lg leading-relaxed">
            Our Reinforcement Learning AI monitors your keystrokes, movement patterns, and coding speed. 
            If you spam fireballs, it learns to dodge. If you struggle with Binary Search, it exploits your latency.
          </p>

          <ul className="space-y-4">
            <li className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-[var(--color-cq-cyan)] shadow-[var(--glow-cyan)]" />
              <span className="text-gray-400 font-mono text-sm">Dynamic Q-Table updates in real-time</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-[var(--color-cq-pink)] shadow-[var(--glow-cq-pink)]" />
              <span className="text-gray-400 font-mono text-sm">Heuristic guided exploration patterns</span>
            </li>
            <li className="flex items-center gap-3">
              <span className="w-2 h-2 rounded-full bg-[var(--color-cq-purple)] shadow-[var(--glow-cq-purple)]" />
              <span className="text-gray-400 font-mono text-sm">Action penalization for predictable play</span>
            </li>
          </ul>
        </div>

      </div>
    </section>
  );
}
