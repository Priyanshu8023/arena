'use client';
import React from 'react';

const leaders = [
  { rank: 1, name: '0xCypher', score: 9942, dsa: 'Master', status: 'ONLINE' },
  { rank: 2, name: 'NeuralNinja', score: 8750, dsa: 'Diamond', status: 'IN_MATCH' },
  { rank: 3, name: 'BitShift_Queen', score: 8120, dsa: 'Diamond', status: 'OFFLINE' },
  { rank: 4, name: 'O(1)_Wizard', score: 7990, dsa: 'Platinum', status: 'ONLINE' },
  { rank: 5, name: 'StackOverflowed', score: 7430, dsa: 'Platinum', status: 'OFFLINE' },
];

export default function LeaderboardPreview() {
  return (
    <section className="relative py-24 bg-[#06060f] z-10">
      <div className="container mx-auto px-6 max-w-5xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-4 drop-shadow-[var(--glow-cq-purple)]">
            Global <span className="text-[var(--color-cq-purple)]">Leaderboard</span>
          </h2>
          <p className="text-gray-400 font-body">Only the most optimal survive.</p>
        </div>

        <div className="cq-glass-card overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 p-4 border-b border-[rgba(255,255,255,0.05)] text-xs font-mono text-gray-500 tracking-widest">
            <div className="col-span-2 text-center">RANK</div>
            <div className="col-span-4">HACKER_ID</div>
            <div className="col-span-3 text-right">ELO_SCORE</div>
            <div className="col-span-3 text-right pr-4">STATUS</div>
          </div>

          {/* Rows */}
          <div className="flex flex-col">
            {leaders.map((leader, idx) => (
              <div 
                key={idx} 
                className="grid grid-cols-12 gap-4 p-4 items-center border-b border-[rgba(255,255,255,0.02)] hover:bg-[rgba(139,92,246,0.05)] transition-colors group cursor-pointer"
              >
                <div className={`col-span-2 text-center font-heading text-lg font-bold
                  ${leader.rank === 1 ? 'text-[var(--color-cq-pink)] drop-shadow-[var(--glow-cq-pink)]' : 
                    leader.rank === 2 ? 'text-[var(--color-cq-cyan)]' : 
                    leader.rank === 3 ? 'text-[var(--color-cq-purple)]' : 'text-gray-500'}
                `}>
                  #{leader.rank}
                </div>
                <div className="col-span-4 font-mono text-white group-hover:text-[var(--color-cq-cyan)] transition-colors">
                  {leader.name}
                  <span className="hidden md:inline-block ml-3 text-[10px] bg-[#1a1a3e] px-2 py-0.5 rounded text-gray-400">
                    {leader.dsa}
                  </span>
                </div>
                <div className="col-span-3 text-right font-mono text-[var(--color-cq-cyan)]">
                  {leader.score}
                </div>
                <div className="col-span-3 text-right pr-4 flex items-center justify-end gap-2">
                  <span className={`w-2 h-2 rounded-full 
                    ${leader.status === 'ONLINE' ? 'bg-[var(--color-cq-cyan)] shadow-[var(--glow-cyan)]' : 
                      leader.status === 'IN_MATCH' ? 'bg-[var(--color-cq-pink)] shadow-[var(--glow-cq-pink)] animate-pulse' : 
                      'bg-gray-600'}
                  `} />
                  <span className="text-[10px] font-mono text-gray-500 hidden sm:inline-block">{leader.status}</span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="p-4 text-center bg-[rgba(0,0,0,0.2)] hover:bg-[rgba(139,92,246,0.1)] transition-colors cursor-pointer">
            <span className="text-[var(--color-cq-purple)] font-mono text-xs tracking-widest">VIEW FULL RANKINGS &gt;</span>
          </div>
        </div>
      </div>
    </section>
  );
}
