import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { STAGES } from '../game/data';
import mushroomForestVista from '../assets/images/mushroom_forest_vista_1795998760520.jpg';
import bossForestGuardian from '../assets/images/boss_forest_guardian_1796035288861.jpg';

interface StageLoadingScreenProps {
  stageId: string;
  onReady: () => void;
}

const TIPS = [
  'Use WASD or the touch joystick to move in all 4 directions around Mushroom Forest clearings.',
  'Press Shift (or tap Dash) while holding a direction to dodge Forward, Backward, Left, or Right!',
  'When your Ultimate Skill is charged, unleash it to trigger a 3D Chibi Ultimate Cinematic.',
  'Defeat enemies in Section 1 then walk into the glowing Stage Portal to advance!',
];

export function StageLoadingScreen({ stageId, onReady }: StageLoadingScreenProps) {
  const stage = STAGES.find((s) => s.id === stageId) ?? STAGES[0];
  const [progress, setProgress] = useState(12);
  const [bgFailed, setBgFailed] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
    const t1 = window.setTimeout(() => setProgress(48), 160);
    const t2 = window.setTimeout(() => setProgress(86), 340);
    const t3 = window.setTimeout(() => {
      setProgress(100);
      if (!completedRef.current) {
        completedRef.current = true;
        onReady();
      }
    }, 560);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onReady, stageId]);

  const tip = TIPS[Math.max(0, STAGES.findIndex((s) => s.id === stage.id)) % TIPS.length];

  return (
    <main className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center bg-[#07112B] p-6 text-center">
      {!bgFailed && (
        <img
          src={stage.bossId ? bossForestGuardian : mushroomForestVista}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#07112B]/70 via-[#0F245D]/75 to-[#050A1C]/95 pointer-events-none" />

      <div className="relative z-10 arcanum-panel max-w-md w-full rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-300">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          Preparing 3D Combat Arena
        </div>

        <div>
          <div className="text-xs font-mono-num text-amber-200">{stage.code}</div>
          <h1 className="font-display text-2xl font-bold text-amber-300 mt-1">{stage.name}</h1>
          <p className="text-xs text-sky-200/80 mt-1">Guardian: {stage.bossName}</p>
        </div>

        <div className="space-y-2">
          <div className="h-3 w-full rounded-full bg-slate-950 border border-amber-400/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-emerald-400 to-amber-400 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="text-xs font-mono-num text-sky-200">
            Loading 3D Forest & Models... {progress}%
          </div>
        </div>

        <p className="text-xs text-sky-100/85 bg-[#081330]/90 border border-blue-800/60 rounded-lg p-3 leading-relaxed">
          Tip: {tip}
        </p>
      </div>
    </main>
  );
}
