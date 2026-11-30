import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SonicArcanumLogo } from './HeroArt';
import mushroomForestVista from '../assets/images/mushroom_forest_vista_1795998760520.jpg';

interface StartupScreenProps {
  onFinish: () => void;
}

export function StartupScreen({ onFinish }: StartupScreenProps) {
  const [bgFailed, setBgFailed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(onFinish, 950);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onFinish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onFinish]);

  return (
    <main
      onClick={onFinish}
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center bg-[#060D21] p-6 cursor-pointer"
    >
      {!bgFailed && (
        <img
          src={mushroomForestVista}
          alt=""
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(23,50,117,0.55)_0%,rgba(8,18,46,0.88)_62%,rgba(4,9,26,0.97)_100%)] pointer-events-none" />

      <div className="relative z-10 animate-float-slow flex flex-col items-center gap-4 text-center">
        <SonicArcanumLogo size="lg" subtitle="ASTRAL STUDIO ENGINE" />
        <div className="flex items-center gap-2 text-xs sm:text-sm font-display tracking-widest uppercase text-amber-300/95">
          <Sparkles className="w-4 h-4 animate-spin" aria-hidden="true" />
          Awakening the Arcanum...
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onFinish();
        }}
        className="relative z-10 mt-10 text-xs text-sky-200/80 hover:text-amber-200 tracking-wider uppercase cursor-pointer"
      >
        Tap or press Enter to skip
      </button>
    </main>
  );
}
