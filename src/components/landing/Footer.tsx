'use client';
import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="relative bg-[#04040a] border-t border-[rgba(0,245,255,0.1)] pt-16 pb-8 overflow-hidden z-10">
      {/* Decorative top border */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-[var(--color-cq-cyan)] to-transparent opacity-50" />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-2xl font-heading font-bold text-white mb-4">
              CodeQuest <span className="text-gradient-cq">AI</span>
            </h3>
            <p className="text-gray-400 font-body text-sm max-w-sm mb-6">
              The ultimate proving ground for software engineers. Master algorithms, defeat adaptive AI, and claim your place on the global leaderboard.
            </p>
            <div className="flex gap-4">
              <a href="#" className="w-10 h-10 rounded bg-[#0a0a14] border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-[var(--color-cq-cyan)] hover:bg-[rgba(0,245,255,0.1)] hover:border-[var(--color-cq-cyan)] transition-colors shadow-[0_0_0_transparent] hover:shadow-[var(--glow-cyan)]">
                𝕏
              </a>
              <a href="#" className="w-10 h-10 rounded bg-[#0a0a14] border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-[var(--color-cq-pink)] hover:bg-[rgba(255,0,229,0.1)] hover:border-[var(--color-cq-pink)] transition-colors shadow-[0_0_0_transparent] hover:shadow-[var(--glow-cq-pink)]">
                D
              </a>
              <a href="#" className="w-10 h-10 rounded bg-[#0a0a14] border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-[var(--color-cq-purple)] hover:bg-[rgba(139,92,246,0.1)] hover:border-[var(--color-cq-purple)] transition-colors shadow-[0_0_0_transparent] hover:shadow-[var(--glow-cq-purple)]">
                Gh
              </a>
            </div>
          </div>
          
          <div>
            <h4 className="text-white font-heading font-bold mb-4 tracking-widest text-sm">PLATFORM</h4>
            <ul className="space-y-3 font-mono text-xs text-gray-400">
              <li><Link href="/play" className="hover:text-[var(--color-cq-cyan)] transition-colors">Play Now</Link></li>
              <li><Link href="#" className="hover:text-[var(--color-cq-cyan)] transition-colors">Leaderboard</Link></li>
              <li><Link href="#" className="hover:text-[var(--color-cq-cyan)] transition-colors">Documentation</Link></li>
              <li><Link href="#" className="hover:text-[var(--color-cq-cyan)] transition-colors">Algorithms</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-heading font-bold mb-4 tracking-widest text-sm">LEGAL</h4>
            <ul className="space-y-3 font-mono text-xs text-gray-400">
              <li><Link href="#" className="hover:text-[var(--color-cq-purple)] transition-colors">Privacy Policy</Link></li>
              <li><Link href="#" className="hover:text-[var(--color-cq-purple)] transition-colors">Terms of Service</Link></li>
              <li><Link href="#" className="hover:text-[var(--color-cq-purple)] transition-colors">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[rgba(255,255,255,0.05)] pt-8 flex flex-col md:flex-row items-center justify-between">
          <p className="text-xs font-mono text-gray-600 mb-4 md:mb-0">
            &copy; 2026 CodeQuest AI. All rights reserved.
          </p>
          <div className="flex items-center gap-2 text-xs font-mono text-[var(--color-cq-cyan)]">
            <span className="w-2 h-2 rounded-full bg-[var(--color-cq-cyan)] shadow-[var(--glow-cyan)] animate-pulse" />
            SYSTEM OPERATIONAL
          </div>
        </div>
      </div>
    </footer>
  );
}
