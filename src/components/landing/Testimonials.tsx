'use client';
import React from 'react';

const reviews = [
  {
    name: "Alex C.",
    role: "Senior SWE @ TechGiant",
    text: "This completely changed how I practice for interviews. The AI actually punished my O(N^2) solution by overwhelming me with attacks. Never writing unoptimized code again.",
    rating: 5
  },
  {
    name: "Sarah M.",
    role: "CompSci Student",
    text: "CodeQuest AI is insane. The aesthetic is like Cyberpunk and the gameplay makes learning Data Structures actually fun. The boss on Level 3 is brutal.",
    rating: 5
  },
  {
    name: "David K.",
    role: "Indie Game Dev",
    text: "The reinforcement learning implementation of the enemy is fascinating. It genuinely feels like playing against another human who learns your patterns.",
    rating: 4
  }
];

export default function Testimonials() {
  return (
    <section className="relative py-24 bg-[var(--color-cq-bg)] z-10">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-white mb-4">
            System <span className="text-gradient-cq">Logs</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {reviews.map((review, idx) => (
            <div key={idx} className="cq-glass-card p-8 flex flex-col relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 font-heading text-6xl text-[var(--color-cq-cyan)] group-hover:scale-110 transition-transform">
                "
              </div>
              
              <div className="flex gap-1 mb-6">
                {[...Array(review.rating)].map((_, i) => (
                  <span key={i} className="text-[var(--color-cq-pink)] drop-shadow-[var(--glow-cq-pink)] text-sm">★</span>
                ))}
                {[...Array(5 - review.rating)].map((_, i) => (
                  <span key={i} className="text-gray-700 text-sm">★</span>
                ))}
              </div>

              <p className="text-gray-300 font-body text-sm leading-relaxed mb-8 flex-grow">
                "{review.text}"
              </p>

              <div className="flex items-center gap-4 mt-auto">
                <div className="w-10 h-10 rounded-full bg-[rgba(255,255,255,0.1)] border border-[rgba(255,255,255,0.2)] flex items-center justify-center font-heading font-bold text-[var(--color-cq-cyan)]">
                  {review.name.charAt(0)}
                </div>
                <div>
                  <h4 className="text-white font-bold text-sm">{review.name}</h4>
                  <span className="text-[10px] font-mono text-[var(--color-cq-purple)]">{review.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
