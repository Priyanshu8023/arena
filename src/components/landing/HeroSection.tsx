'use client';
import React from 'react';
import Link from 'next/link';

export default function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20 pb-32">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 opacity-20">
        <div className="absolute top-0 -left-1/4 w-[800px] h-[800px] bg-[#00F5FF] rounded-full mix-blend-screen filter blur-[150px] opacity-30 animate-pulse-glow" />
        <div className="absolute bottom-0 -right-1/4 w-[800px] h-[800px] bg-[#8B5CF6] rounded-full mix-blend-screen filter blur-[150px] opacity-30 animate-pulse-glow" style={{ animationDelay: '2s' }} />
      </div>

      {/* Floating Particles */}
      <div className="absolute inset-0 z-0 bg-grid-pattern opacity-30" />

      <div className="container mx-auto px-6 relative z-10 flex flex-col md:flex-row items-center">
        {/* Left Content */}
        <div className="md:w-1/2 text-left mb-16 md:mb-0">
          <div className="animate-slide-up">
            <span className="inline-block py-1 px-3 rounded-full border border-[var(--color-cq-cyan)] bg-[rgba(0,245,255,0.1)] text-[var(--color-cq-cyan)] font-mono text-sm mb-6 shadow-[var(--glow-cyan)]">
              &gt; SYSTEM_ONLINE
            </span>
            <h1 className="text-5xl md:text-7xl font-bold font-heading text-white leading-tight mb-6 tracking-tight drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]">
              Solve. Survive.<br />
              <span className="text-gradient-cq">Level Up.</span>
            </h1>
            <p className="text-lg md:text-xl text-gray-300 font-body mb-10 max-w-lg leading-relaxed">
              An AI-powered adventure where coding and DSA challenges unlock new worlds. 
              Outsmart the Adaptive Enemy before time runs out.
            </p>
            <div className="flex flex-col sm:flex-row gap-5">
              <Link href="/play" className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-[var(--color-cq-cyan)] to-[var(--color-cq-pink)] rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-300"></div>
                <button className="relative px-8 py-4 bg-[var(--color-cq-bg)] border border-[rgba(255,255,255,0.1)] rounded-lg text-white font-heading font-bold tracking-widest uppercase hover:bg-black transition-all">
                  Start Playing
                </button>
              </Link>
              <button className="px-8 py-4 bg-transparent border border-[var(--color-cq-purple)] text-[var(--color-cq-purple)] rounded-lg font-heading font-bold tracking-widest uppercase hover:bg-[rgba(139,92,246,0.1)] transition-all shadow-[var(--glow-cq-purple)]">
                Explore Worlds
              </button>
            </div>
          </div>
        </div>

        {/* Right Content - 3D Character Hologram */}
        <div className="md:w-1/2 flex justify-center items-center relative animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="relative w-full max-w-lg aspect-square">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[var(--color-cq-bg)] z-10" />
            <img 
              src="/hero-character.png" 
              alt="Holographic AI Hacker" 
              className="w-full h-full object-contain animate-float-slow drop-shadow-[var(--glow-cq-pink)]"
            />
            
            {/* Holographic UI rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] border border-[var(--color-cq-cyan)] rounded-full opacity-20 border-dashed animate-spin-slow" style={{ animationDuration: '20s' }} />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] h-[90%] border border-[var(--color-cq-purple)] rounded-full opacity-30 border-dotted animate-spin-slow" style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
            
            {/* Floating Code Snippets */}
            <div className="absolute top-[20%] -right-4 glass-panel p-3 text-[10px] text-[var(--color-cq-cyan)] font-mono animate-float">
              {`function hack() {`} <br/>
              &nbsp;&nbsp;{`return 'access_granted';`} <br/>
              {`}`}
            </div>
            <div className="absolute bottom-[20%] -left-4 glass-panel p-3 text-[10px] text-[var(--color-cq-pink)] font-mono animate-float" style={{ animationDelay: '1s' }}>
              {`O(n log n) target`} <br/>
              {`> Q-Table Updated`}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
