import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SonicArcanumLogo } from './HeroArt';
import titleKeyArt from '../assets/images/title_key_art_1796035289165.jpg';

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
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-between py-10 px-6 bg-[#060D21] cursor-pointer"
    >
      {!bgFailed && (
        <img
          src={titleKeyArt}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#060D21]/80 via-[#081536]/35 to-[#04091A]/92 pointer-events-none" />

      <div className="relative z-10 animate-float-slow flex flex-col items-center gap-3 text-center mt-4 sm:mt-8">
        <SonicArcanumLogo size="lg" subtitle="ASTRAL FANTASY RPG" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3 mb-2">
        <div className="px-4 py-2 rounded-lg bg-[#060D21]/85 border border-amber-400/50 flex items-center gap-2 text-xs sm:text-sm font-display tracking-widest uppercase text-amber-300">
          <Sparkles className="w-4 h-4 animate-spin" aria-hidden="true" />
          Awakening the Arcanum...
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFinish();
          }}
          className="text-xs text-sky-100/90 hover:text-amber-200 tracking-wider uppercase cursor-pointer"
        >
          Tap or press Enter to skip
        </button>
      </div>
    </main>
  );
}
