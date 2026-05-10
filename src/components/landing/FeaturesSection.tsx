'use client';
import React from 'react';

const features = [
  {
    title: 'Adaptive AI Enemy',
    description: 'Face off against a neural net that learns your combat style and algorithmic weaknesses over time.',
    icon: '🧠',
    color: 'var(--color-cq-pink)'
  },
  {
    title: 'DSA Battles',
    description: 'Solve real-world Data Structures and Algorithms problems to cast powerful spells and survive.',
    icon: '⚔️',
    color: 'var(--color-cq-cyan)'
  },
  {
    title: 'Global Leaderboards',
    description: 'Compete with top engineers worldwide. Prove your algorithmic dominance in ranked matches.',
    icon: '🏆',
    color: 'var(--color-neon-yellow)'
  },
  {
    title: 'Cyberpunk Worlds',
    description: 'Immersive Unreal-Engine quality 2D arenas that evolve as you progress through the campaign.',
    icon: '🌆',
    color: 'var(--color-cq-purple)'
  }
];

export default function FeaturesSection() {
  return (
    <section className="relative py-24 bg-[var(--color-cq-bg)] z-10">
      <div className="container mx-auto px-6">
        <div className="text-center mb-20 animate-slide-up">
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-6">
            Beyond Traditional <span className="text-gradient-cq">LeetCode</span>
          </h2>
          <p className="text-gray-400 font-body max-w-2xl mx-auto">
            CodeQuest AI combines hardcore coding challenges with intense action RPG mechanics.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, idx) => (
            <div 
              key={idx} 
              className="cq-glass-card p-8 group animate-slide-up"
              style={{ animationDelay: `${0.1 * (idx + 1)}s` }}
            >
              <div className="w-14 h-14 rounded-lg bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-3xl mb-6 shadow-lg group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>
              <h3 className="text-xl font-heading font-bold text-white mb-3 group-hover:text-[var(--color-cq-cyan)] transition-colors">
                {feature.title}
              </h3>
              <p className="text-sm text-gray-400 font-body leading-relaxed">
                {feature.description}
              </p>
              
              {/* Decorative line */}
              <div className="mt-6 h-[2px] w-0 bg-gradient-to-r from-[var(--color-cq-cyan)] to-[var(--color-cq-pink)] group-hover:w-full transition-all duration-500" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
