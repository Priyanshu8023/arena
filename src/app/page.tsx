import React from 'react';
import HeroSection from '@/components/landing/HeroSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import GameTimeline from '@/components/landing/GameTimeline';
import AIOpponentShowcase from '@/components/landing/AIOpponentShowcase';
import LeaderboardPreview from '@/components/landing/LeaderboardPreview';
import Testimonials from '@/components/landing/Testimonials';
import Footer from '@/components/landing/Footer';

export default function LandingPage() {
  return (
    <main className="bg-[var(--color-cq-bg)] min-h-screen text-white overflow-hidden selection:bg-[var(--color-cq-pink)] selection:text-white">
      {/* Global Navigation could go here, but for now we rely on Hero CTAs */}
      
      <HeroSection />
      
      <div className="relative">
        {/* Connection line between sections */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[rgba(0,245,255,0.2)] to-transparent -translate-x-1/2 z-0 hidden md:block" />
        
        <FeaturesSection />
        <AIOpponentShowcase />
        <GameTimeline />
        <LeaderboardPreview />
        <Testimonials />
      </div>

      <Footer />
    </main>
  );
}
