import React from 'react';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { HERO_CLASSES } from '../game/data';
import { computeHeroStats } from '../game/rules';
import type { HeroClassId, OriginVerse } from '../game/types';
import type { CharacterRecord } from '../factory/types';
import { Hero3DPreview } from './Hero3DPreview';
import { HeroPortrait, SkillGlyph } from './HeroArt';

interface CharacterProfileScreenProps {
  origin: OriginVerse;
  heroClass: HeroClassId;
  activeFactoryHero?: CharacterRecord | null;
  level: number;
  weaponLevel: number;
  onBack: () => void;
  onConfirm: () => void;
}

export function CharacterProfileScreen({
  origin,
  heroClass,
  activeFactoryHero,
  level,
  weaponLevel,
  onBack,
  onConfirm,
}: CharacterProfileScreenProps) {
  const activeDef = HERO_CLASSES[heroClass];
  const stats = computeHeroStats(heroClass, level, weaponLevel);
  const heroName = activeFactoryHero ? activeFactoryHero.name : activeDef.names[origin];
  const jobLabel = activeFactoryHero ? activeFactoryHero.coreJob : activeDef.title;
  const subLabel = activeFactoryHero
    ? `${activeFactoryHero.race} · ${activeFactoryHero.specialization}`
    : activeDef.subtitle;
  const weaponLabel = activeFactoryHero ? activeFactoryHero.weapon : activeDef.weaponName;
  const bioLabel = activeFactoryHero ? activeFactoryHero.visualDescription : activeDef.description;

  return (
    <main className="relative w-full h-full overflow-y-auto bg-gradient-to-b from-[#0A173B] via-[#0F245D] to-[#060D21] p-4 sm:p-6 flex flex-col">
      {/* Header */}
      <header className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-amber-400/25">
        <button
          type="button"
          onClick={onBack}
          className="arcanum-btn-blue px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Select
        </button>

        <div className="text-center">
          <h1 className="font-display text-xl sm:text-2xl font-bold text-amber-300 tracking-wider uppercase">
            Character Profile
          </h1>
          <p className="text-xs text-sky-200/80">
            {jobLabel} · {origin === 'male' ? 'Male Verse' : 'Female Verse'}
          </p>
        </div>

        <span className="text-xs font-mono-num text-amber-200 px-3 py-1.5 rounded-lg bg-[#071330] border border-amber-400/40">
          Lv.{level} · {weaponLabel} +{weaponLevel}
        </span>
      </header>

      {/* Main Content */}
      <div className="max-w-5xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 py-5 items-stretch">
        {/* Left: Interactive 3D Hero Showcase + Portrait Card */}
        <section className="lg:col-span-5 arcanum-panel rounded-xl p-5 flex flex-col items-center justify-between text-center">
          <div className="w-full flex items-center justify-between text-xs text-sky-200/85">
            <span className="font-semibold text-amber-300 uppercase tracking-wider">
              3D Hero Form
            </span>
            <span className="text-[11px] text-sky-300/80">Drag to rotate</span>
          </div>

          <div className="w-full flex-1 flex items-center justify-center my-2">
            <Hero3DPreview
              heroClass={heroClass}
              origin={origin}
              weaponLevel={weaponLevel}
              className="w-full h-64 sm:h-72"
            />
          </div>

          <div className="w-full pt-3 border-t border-blue-800/60 flex items-center gap-3.5 text-left">
            <HeroPortrait
              heroClass={heroClass}
              origin={origin}
              overrideSrc={activeFactoryHero?.imageAssetRef}
              overrideAlt={heroName}
              className="w-16 h-20 shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                {heroName}
              </h2>
              <p className="text-xs text-amber-200">
                {jobLabel} · {subLabel}
              </p>
              <p className="text-xs text-sky-100/85 leading-relaxed line-clamp-3">
                {bioLabel}
              </p>
            </div>
          </div>
        </section>

        {/* Right: Character Status & 5 Class Skills */}
        <section className="lg:col-span-7 arcanum-panel rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* Stats */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-3 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Character Status
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                {[
                  { label: 'HP', val: stats.hp, max: 300, color: 'bg-rose-500' },
                  { label: 'MP', val: stats.mp, max: 240, color: 'bg-sky-400' },
                  { label: 'ATK', val: stats.atk, max: 90, color: 'bg-amber-400' },
                  { label: 'DEF', val: stats.def, max: 70, color: 'bg-emerald-400' },
                  { label: 'SPD', val: stats.spd, max: 180, color: 'bg-indigo-400' },
                ].map((st) => (
                  <div
                    key={st.label}
                    className="p-2.5 rounded-lg bg-[#081330]/90 border border-blue-800/60"
                  >
                    <div className="flex justify-between mb-1">
                      <span className="text-sky-200 font-semibold">{st.label}</span>
                      <span className="font-mono-num text-white font-bold">{st.val}</span>
                    </div>
                    <div className="h-2 rounded bg-slate-950 overflow-hidden">
                      <div
                        className={`h-full ${st.color}`}
                        style={{ width: `${Math.min(100, (st.val / st.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 5 Active Skills */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2.5">
                Combat Skills (5 Arts)
              </h3>
              <div className="space-y-2">
                {activeDef.skills.map((sk, idx) => (
                  <div
                    key={sk.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg bg-[#081330]/90 border border-blue-800/60"
                  >
                    <div
                      className="w-9 h-9 rounded-md flex items-center justify-center shrink-0 border border-amber-400/50 bg-[#0F2252]"
                      style={{ color: sk.accentHex }}
                    >
                      <SkillGlyph heroClass={heroClass} slot={sk.slot} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">
                          {idx + 1}. {sk.name}
                        </span>
                        <span className="text-[11px] font-mono-num text-amber-200 shrink-0">
                          [{sk.hotkey}] {sk.mpCost > 0 ? `· ${sk.mpCost} MP` : '· Free'}
                        </span>
                      </div>
                      <p className="text-[11px] text-sky-200/80">{sk.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="arcanum-btn-blue sm:w-40 py-3 px-4 rounded-lg text-sm font-semibold uppercase tracking-wider cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="arcanum-btn-gold flex-1 py-3 px-6 rounded-lg font-display font-bold text-base tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              Confirm Character
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
