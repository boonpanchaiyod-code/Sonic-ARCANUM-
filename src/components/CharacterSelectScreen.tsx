import React from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { HERO_CLASSES } from '../game/data';
import { computeHeroStats } from '../game/rules';
import type { HeroClassId, OriginVerse } from '../game/types';
import type { CharacterRecord } from '../factory/types';
import { HeroPortrait } from './HeroArt';

interface CharacterSelectScreenProps {
  origin: OriginVerse;
  heroClass: HeroClassId;
  activeFactoryHeroId?: string | null;
  integratedFactoryHeroes: CharacterRecord[];
  level: number;
  weaponLevel: number;
  onSelectOrigin: (origin: OriginVerse) => void;
  onSelectClass: (heroClass: HeroClassId) => void;
  onSelectFactoryHero: (hero: CharacterRecord) => void;
  onNextProfile: () => void;
  onBack: () => void;
}

const CLASS_ORDER: HeroClassId[] = ['swordsman', 'archer', 'mage'];

export function CharacterSelectScreen({
  origin,
  heroClass,
  activeFactoryHeroId,
  integratedFactoryHeroes,
  level,
  weaponLevel,
  onSelectOrigin,
  onSelectClass,
  onSelectFactoryHero,
  onNextProfile,
  onBack,
}: CharacterSelectScreenProps) {
  const activeDef = HERO_CLASSES[heroClass];
  const activeCustomHero = activeFactoryHeroId
    ? integratedFactoryHeroes.find((h) => h.id === activeFactoryHeroId) ?? null
    : null;
  const stats = computeHeroStats(heroClass, level, weaponLevel);
  const heroName = activeCustomHero ? activeCustomHero.name : activeDef.names[origin];
  const extraFactoryHeroes = integratedFactoryHeroes.filter((h) => !h.id.startsWith('core-'));

  return (
    <main className="relative w-full h-full overflow-y-auto bg-gradient-to-b from-[#0A173B] via-[#0E2154] to-[#060D21] p-4 sm:p-6 flex flex-col">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-amber-400/25">
        <button
          type="button"
          onClick={onBack}
          className="arcanum-btn-blue px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>

        <h1 className="font-display text-xl sm:text-2xl font-bold text-amber-300 tracking-wider uppercase">
          Select Origin & Hero
        </h1>

        {/* Origin Verse Toggle */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#060D21] border border-amber-400/40">
          <button
            type="button"
            onClick={() => onSelectOrigin('male')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              origin === 'male'
                ? 'bg-blue-600 text-white'
                : 'text-sky-200/80 hover:text-white'
            }`}
          >
            Male Verse
          </button>
          <button
            type="button"
            onClick={() => onSelectOrigin('female')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              origin === 'female'
                ? 'bg-rose-600 text-white'
                : 'text-sky-200/80 hover:text-white'
            }`}
          >
            Female Verse
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 py-5 items-start">
        {/* Left: 3 Core Class Cards + Integrated Factory Expansion Roster */}
        <section
          aria-label="Hero Classes"
          className="lg:col-span-7 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
            {CLASS_ORDER.map((cid) => {
              const def = HERO_CLASSES[cid];
              const isSelected = !activeCustomHero && heroClass === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onSelectClass(cid)}
                  aria-pressed={isSelected}
                  className={`arcanum-panel rounded-xl p-4 flex flex-col items-center text-center transition-transform cursor-pointer ${
                    isSelected
                      ? 'ring-2 ring-amber-300 -translate-y-1'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div className="text-xs font-semibold tracking-wider uppercase text-amber-300">
                    {def.title}
                  </div>
                  <div className="text-xs text-sky-200/80 mb-2">{def.names[origin]}</div>

                  <HeroPortrait
                    heroClass={cid}
                    origin={origin}
                    className="w-full max-w-[185px] aspect-[3/4] my-2"
                  />

                  <div className="mt-2 pt-3 w-full border-t border-blue-700/50 space-y-1.5 text-xs text-sky-100/90">
                    <div className="font-semibold text-amber-200">{def.subtitle}</div>
                    <div className="text-sky-300/85">{def.weaponName}</div>
                    <ul className="pt-1 space-y-1 text-[11px] text-sky-200/75 text-left">
                      {def.keyFeatures.map((feat) => (
                        <li key={feat}>· {feat}</li>
                      ))}
                    </ul>
                  </div>
                </button>
              );
            })}
          </div>

          {extraFactoryHeroes.length > 0 && (
            <div className="arcanum-panel rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-display font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Factory Expansion Roster ({extraFactoryHeroes.length} Ready)
                </h2>
                <span className="text-[11px] text-sky-200/75">
                  24-Job Roster & AI-Forged Heroes
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {extraFactoryHeroes.map((fh) => {
                  const isSelected = activeCustomHero?.id === fh.id;
                  return (
                    <button
                      key={fh.id}
                      type="button"
                      onClick={() => onSelectFactoryHero(fh)}
                      aria-pressed={isSelected}
                      className={`rounded-xl p-2.5 bg-[#081330]/90 border text-left transition-transform cursor-pointer ${
                        isSelected
                          ? 'border-amber-300 ring-2 ring-amber-300/60 -translate-y-0.5'
                          : 'border-blue-800/70 hover:border-sky-400/60'
                      }`}
                    >
                      <HeroPortrait
                        heroClass={fh.combatBaseClass}
                        origin={fh.gender}
                        overrideSrc={fh.imageAssetRef}
                        overrideAlt={fh.name}
                        className="w-full aspect-[3/4] mb-2"
                      />
                      <div className="font-display font-bold text-xs text-white truncate">
                        {fh.name}
                      </div>
                      <div className="text-[10px] text-amber-200 truncate">
                        {fh.coreJob} · {fh.element}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Right: Hero Overview & Transition to STEP 04 Profile */}
        <section
          aria-label="Selected Hero Overview"
          className="lg:col-span-5 arcanum-panel rounded-xl p-5 flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-bold text-amber-300">
                  {heroName}
                </h2>
                <p className="text-xs text-sky-200/80">
                  {activeCustomHero
                    ? `${activeCustomHero.coreJob} · ${activeCustomHero.race} · Lv.${level}`
                    : `${activeDef.title} · ${origin === 'male' ? 'Male Verse' : 'Female Verse'} · Lv.${level}`}
                </p>
              </div>
              <span className="text-xs font-mono-num text-amber-200">
                {activeCustomHero ? activeCustomHero.weapon : activeDef.weaponName} +{weaponLevel}
              </span>
            </div>

            <p className="mt-3 text-sm text-sky-100/90 leading-relaxed">
              {activeCustomHero ? activeCustomHero.visualDescription : activeDef.description}
            </p>

            {/* Quick Stat Preview */}
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              {[
                { label: 'HP', val: stats.hp, max: 280, color: 'bg-rose-500' },
                { label: 'MP', val: stats.mp, max: 220, color: 'bg-sky-400' },
                { label: 'ATK', val: stats.atk, max: 80, color: 'bg-amber-400' },
                { label: 'DEF', val: stats.def, max: 60, color: 'bg-emerald-400' },
                { label: 'SPD', val: stats.spd, max: 180, color: 'bg-indigo-400' },
              ].map((st) => (
                <div key={st.label}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sky-200 font-medium">{st.label}</span>
                    <span className="font-mono-num text-white font-semibold">{st.val}</span>
                  </div>
                  <div className="h-2 rounded bg-slate-900/90 overflow-hidden">
                    <div
                      className={`h-full ${st.color}`}
                      style={{ width: `${Math.min(100, (st.val / st.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 p-3.5 rounded-lg bg-[#081330]/90 border border-blue-800/60 text-xs text-sky-100/90 space-y-1">
              <div className="font-semibold text-amber-300 uppercase tracking-wider">
                5 Signature Arts Ready
              </div>
              <p className="text-sky-200/80">
                Inspect {heroName}&apos;s full 3D Chibi model, combat attributes, and all 5 active
                skills on the Character Profile screen before entering the Sanctuary.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onNextProfile}
            className="arcanum-btn-gold w-full py-3.5 px-6 rounded-lg font-display font-bold text-base tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            Character Profile
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>
      </div>
    </main>
  );
}
