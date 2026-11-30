import React, { useState } from 'react';
import { ArrowLeft, Lock, Skull, Star, Swords } from 'lucide-react';
import { REGIONS, STAGES } from '../game/data';
import { canEnterStage } from '../game/rules';
import type { SaveData, StageDifficulty } from '../game/types';
import mushroomForestVista from '../assets/images/mushroom_forest_vista_1795998760520.jpg';
import bossForestGuardian from '../assets/images/boss_forest_guardian_1796035288861.jpg';

interface DungeonSelectScreenProps {
  save: SaveData;
  regionId: string;
  onEnterStage: (stageId: string, difficulty: StageDifficulty) => void;
  onBackMap: () => void;
}

export function DungeonSelectScreen({
  save,
  regionId,
  onEnterStage,
  onBackMap,
}: DungeonSelectScreenProps) {
  const region = REGIONS.find((r) => r.id === regionId) ?? REGIONS[0];
  const stages = STAGES.filter((s) => s.regionId === region.id);
  const [selectedIdx, setSelectedIdx] = useState<number>(
    Math.min(save.unlockedStageIndex, Math.max(0, stages.length - 1))
  );
  const [difficulty, setDifficulty] = useState<StageDifficulty>('normal');
  const [vistaFailed, setVistaFailed] = useState(false);

  const selectedStage = stages[selectedIdx] ?? stages[0];
  const globalIdx = STAGES.findIndex((s) => s.id === selectedStage.id);
  const isUnlocked = canEnterStage(globalIdx, save.unlockedStageIndex);
  const starsEarned = save.stageStars[selectedStage.id] ?? 0;
  const rankEarned = save.stageRanks[selectedStage.id];
  const bestTime = save.bestTimes[selectedStage.id];

  return (
    <main className="relative w-full h-full overflow-y-auto bg-gradient-to-b from-[#091538] via-[#10255E] to-[#060D21] p-4 sm:p-6 flex flex-col">
      {/* Header */}
      <header className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-amber-400/25">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackMap}
            className="arcanum-btn-blue px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            World Map
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-amber-300 tracking-wide">
              Dungeon Selection — {region.name}
            </h1>
            <p className="text-xs text-sky-200/80">{region.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm font-mono-num">
          <span className="text-amber-300 font-semibold">Gold: {save.gold.toLocaleString()}</span>
          <span className="text-sky-300 font-semibold">Shards: {save.crystals}</span>
        </div>
      </header>

      {/* Dungeon List + Detail Panel */}
      <div className="max-w-5xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 py-5 items-stretch">
        {/* Left: Stage 01, Stage 02, Boss Stage List */}
        <section
          aria-label="Dungeon Stages"
          className="lg:col-span-5 flex flex-col gap-3"
        >
          {stages.map((stage, idx) => {
            const unlocked = canEnterStage(
              STAGES.findIndex((s) => s.id === stage.id),
              save.unlockedStageIndex
            );
            const active = idx === selectedIdx;
            const stars = save.stageStars[stage.id] ?? 0;
            const rank = save.stageRanks[stage.id];
            const isBoss = Boolean(stage.bossId);

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`arcanum-panel rounded-xl p-4 text-left transition-transform cursor-pointer ${
                  active ? 'ring-2 ring-amber-300 translate-x-1' : 'opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {!unlocked ? (
                      <Lock className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    ) : isBoss ? (
                      <Skull className="w-4 h-4 text-rose-400" aria-hidden="true" />
                    ) : (
                      <Swords className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    )}
                    <span className="font-display font-bold text-sm text-amber-300">
                      {stage.code}
                    </span>
                    {rank && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-[10px] font-mono-num font-bold text-amber-200">
                        Rank {rank}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= stars ? 'text-amber-300 fill-amber-300' : 'text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-1.5 font-semibold text-white text-sm">{stage.name}</div>
                <div className="mt-1 text-xs text-sky-200/75 flex items-center justify-between">
                  <span>Rec. Lv.{stage.recommendedLevel}</span>
                  <span>Boss: {stage.bossName}</span>
                </div>
              </button>
            );
          })}
        </section>

        {/* Right: Selected Stage Briefing */}
        <section className="lg:col-span-7 arcanum-panel rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            {!vistaFailed && (
              <div className="relative h-32 sm:h-40 w-full rounded-lg overflow-hidden border border-amber-400/45 mb-4 bg-[#081330]">
                <img
                  src={selectedStage.bossId ? bossForestGuardian : mushroomForestVista}
                  alt={selectedStage.name}
                  referrerPolicy="no-referrer"
                  onError={() => setVistaFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070F27] via-transparent to-transparent" />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  {selectedStage.code} {selectedStage.bossId ? `· ${selectedStage.bossId}` : ''}
                </div>
                <h2 className="font-display text-2xl font-bold text-amber-300 mt-0.5">
                  {selectedStage.name}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {rankEarned && (
                  <span className="px-2.5 py-1 rounded-md bg-amber-400 text-slate-950 font-display font-extrabold text-sm">
                    {rankEarned}
                  </span>
                )}
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= starsEarned ? 'text-amber-300 fill-amber-300' : 'text-slate-600'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>
            </div>

            <p className="text-xs text-sky-200/80 mt-2">
              Recommended Lv.{selectedStage.recommendedLevel} · Guardian: {selectedStage.bossName}
              {bestTime ? ` · Best Clear: ${Math.round(bestTime)}s` : ''}
            </p>

            <p className="mt-4 text-sm text-sky-100/90 leading-relaxed">
              {selectedStage.description}
            </p>

            {/* Difficulty */}
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">
                Difficulty Mode
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['normal', 'hard'] as StageDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficulty(diff)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider border transition-colors cursor-pointer ${
                      difficulty === diff
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-[#081330] text-sky-200 border-blue-800/70 hover:text-white'
                    }`}
                  >
                    {diff === 'normal' ? 'Normal (1.0x)' : 'Hard (1.5x Rewards)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Mission Objectives & Rewards */}
            <div className="mt-5 p-3.5 rounded-lg bg-[#081330]/90 border border-blue-800/60 space-y-2 text-xs">
              <div className="font-semibold text-amber-300 uppercase tracking-wider">
                Objectives & Rank Criteria
              </div>
              <ul className="space-y-1 text-sky-100/90">
                <li>1. Clear all waves and step through the glowing Stage Portal</li>
                <li>2. Finish with HP above 50% for bonus Star & Rank points</li>
                <li>3. Clear within {selectedStage.targetTimeSec} seconds for S-Rank pace</li>
              </ul>
              <div className="pt-2 border-t border-blue-800/60 flex items-center justify-between text-amber-200 font-mono-num">
                <span>
                  EXP +{Math.round(selectedStage.rewards.exp * (difficulty === 'hard' ? 1.5 : 1))}
                </span>
                <span>
                  Gold +{Math.round(selectedStage.rewards.gold * (difficulty === 'hard' ? 1.5 : 1))}
                </span>
                <span>Shards +{selectedStage.rewards.crystals}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!isUnlocked}
            data-start="true"
            onClick={() => onEnterStage(selectedStage.id, difficulty)}
            className="arcanum-btn-gold w-full py-3.5 px-6 rounded-lg font-display font-bold text-base tracking-wider uppercase flex items-center justify-center gap-2 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Swords className="w-5 h-5" aria-hidden="true" />
            {isUnlocked ? 'Enter Stage' : 'Complete Previous Stage First'}
          </button>
        </section>
      </div>
    </main>
  );
}
