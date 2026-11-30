import React, { useState } from 'react';
import { Compass, Hammer, ScrollText, Users, ArrowLeft, Sparkles, Heart, UserCheck, Wand2 } from 'lucide-react';
import { HERO_CLASSES } from '../game/data';
import {
  computeHeroStats,
  getExpRequiredForLevel,
  getQuestsStatus,
  getWeaponUpgradeCost,
} from '../game/rules';
import type { SaveData } from '../game/types';
import type { CharacterRecord } from '../factory/types';
import { Hero3DPreview } from './Hero3DPreview';
import { HeroPortrait } from './HeroArt';
import mushroomForestVista from '../assets/images/mushroom_forest_vista_1795998760520.jpg';

interface LobbyScreenProps {
  save: SaveData;
  activeFactoryHero?: CharacterRecord | null;
  onEnterWorldMap: () => void;
  onSwitchHero: () => void;
  onViewProfile: () => void;
  onOpenFactory: () => void;
  onBackTitle: () => void;
  onUpgradeWeapon: () => void;
  onBuyPotion: () => void;
  onClaimQuest: (questId: string, rewardGold: number) => void;
}

export function LobbyScreen({
  save,
  activeFactoryHero,
  onEnterWorldMap,
  onSwitchHero,
  onViewProfile,
  onOpenFactory,
  onBackTitle,
  onUpgradeWeapon,
  onBuyPotion,
  onClaimQuest,
}: LobbyScreenProps) {
  const [tab, setTab] = useState<'status' | 'forge' | 'quests'>('status');
  const heroDef = HERO_CLASSES[save.heroClass];
  const heroName = activeFactoryHero ? activeFactoryHero.name : heroDef.names[save.origin];
  const heroJobDisplay = activeFactoryHero ? activeFactoryHero.coreJob : heroDef.title;
  const heroWeaponDisplay = activeFactoryHero ? activeFactoryHero.weapon : heroDef.weaponName;
  const stats = computeHeroStats(save.heroClass, save.level, save.weaponLevel);
  const expReq = getExpRequiredForLevel(save.level);
  const upgradeCost = getWeaponUpgradeCost(save.weaponLevel);
  const quests = getQuestsStatus(save);

  return (
    <main className="relative w-full h-full overflow-y-auto bg-gradient-to-b from-[#0A173B] via-[#10255E] to-[#060D21] p-4 sm:p-6 flex flex-col">
      {/* Header Currency & Navigation */}
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-amber-400/25">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackTitle}
            className="arcanum-btn-blue px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Title
          </button>
          <span className="font-display text-lg sm:text-xl font-bold text-amber-300 tracking-wide">
            Hero Sanctuary (Lobby)
          </span>
        </div>

        <div className="flex items-center gap-5 text-sm font-mono-num">
          <div className="text-amber-300 font-semibold">
            Gold: {save.gold.toLocaleString()}
          </div>
          <div className="text-sky-300 font-semibold">
            Shards: {save.crystals}
          </div>
          <div className="text-rose-300 font-semibold">
            Potions: {save.potions}
          </div>
        </div>
      </header>

      {/* Main Split */}
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 py-5 items-stretch">
        {/* Left 3D Chibi Hero Showcase */}
        <section className="lg:col-span-5 arcanum-panel rounded-xl p-5 flex flex-col items-center justify-between text-center">
          <div className="w-full flex items-center justify-between text-xs text-sky-200/85">
            <span>
              Lv.{save.level} · {heroJobDisplay}
            </span>
            <span className="font-mono-num text-amber-300">
              EXP {save.exp}/{expReq}
            </span>
          </div>

          <div className="w-full my-2 flex items-center justify-center">
            <Hero3DPreview
              heroClass={save.heroClass}
              origin={save.origin}
              weaponLevel={save.weaponLevel}
              className="w-full h-60 sm:h-72"
            />
          </div>

          <div className="w-full space-y-3">
            <div className="flex items-center gap-3 text-left">
              <HeroPortrait
                heroClass={save.heroClass}
                origin={save.origin}
                overrideSrc={activeFactoryHero?.imageAssetRef}
                overrideAlt={heroName}
                variant="bust"
                className="w-12 h-14 shrink-0"
              />
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-bold text-white truncate">{heroName}</h2>
                <p className="text-xs text-amber-200/90 truncate">
                  {heroWeaponDisplay} +{save.weaponLevel} · {save.origin === 'male' ? 'Male Verse' : 'Female Verse'}
                </p>
              </div>
            </div>

            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.min(100, (save.exp / expReq) * 100)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onViewProfile}
                className="arcanum-btn-blue py-2.5 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                Skills & Profile
              </button>
              <button
                type="button"
                onClick={onSwitchHero}
                className="arcanum-btn-blue py-2.5 px-3 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                Switch Hero
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenFactory}
              className="arcanum-btn-blue w-full py-2 px-3 rounded-lg text-xs font-semibold border-amber-400/50 text-amber-200 uppercase tracking-wider flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              AI Character Factory
            </button>
          </div>
        </section>

        {/* Right Sanctuary Panel */}
        <section className="lg:col-span-7 arcanum-panel rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            {/* Mode Tabs */}
            <div className="flex flex-wrap gap-2 pb-4 border-b border-blue-800/60">
              <button
                type="button"
                onClick={() => setTab('status')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider whitespace-nowrap cursor-pointer ${
                  tab === 'status'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[#081330] text-sky-200 hover:text-white'
                }`}
              >
                Status & Attributes
              </button>
              <button
                type="button"
                onClick={() => setTab('forge')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  tab === 'forge'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[#081330] text-sky-200 hover:text-white'
                }`}
              >
                <Hammer className="w-3.5 h-3.5" aria-hidden="true" />
                Forge & Supplies
              </button>
              <button
                type="button"
                onClick={() => setTab('quests')}
                className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  tab === 'quests'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[#081330] text-sky-200 hover:text-white'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" aria-hidden="true" />
                Quests
              </button>
            </div>

            {/* Tab Content */}
            {tab === 'status' && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'Max HP', value: stats.hp },
                    { label: 'Max MP', value: stats.mp },
                    { label: 'Attack', value: stats.atk },
                    { label: 'Defense', value: stats.def },
                    { label: 'Speed', value: stats.spd },
                    { label: 'Monsters Slain', value: save.totalKills },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-3 rounded-lg bg-[#081330]/90 border border-blue-800/60"
                    >
                      <div className="text-xs text-sky-200/75">{item.label}</div>
                      <div className="text-xl font-mono-num font-bold text-amber-200 mt-1">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="relative rounded-lg overflow-hidden border border-amber-400/35 bg-[#081330]">
                  <img
                    src={mushroomForestVista}
                    alt="Mushroom Forest expedition region"
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#060D21]/90 via-[#081330]/75 to-transparent p-3.5 flex items-center">
                    <p className="text-xs sm:text-sm text-sky-100/95 leading-relaxed max-w-md">
                      Prepare for expedition into Mushroom Forest. Enhance your{' '}
                      {heroDef.weaponName} at the Forge or carry Healing Potions before confronting
                      the Forest Guardian.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {tab === 'forge' && (
              <div className="mt-4 space-y-4">
                <div className="p-4 rounded-lg bg-[#081330]/90 border border-amber-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-amber-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                      Enhance {heroDef.weaponName} (+{save.weaponLevel} → +{Math.min(10, save.weaponLevel + 1)})
                    </div>
                    <div className="text-xs text-sky-200/85 mt-1">
                      Grants +5 ATK, +10 HP, and +2 DEF per rank.
                    </div>
                    {!upgradeCost.maxed && (
                      <div className="text-xs font-mono-num text-amber-200 mt-2">
                        Cost: {upgradeCost.gold} Gold · {upgradeCost.crystals} Arcane Shards
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={
                      upgradeCost.maxed ||
                      save.gold < upgradeCost.gold ||
                      save.crystals < upgradeCost.crystals
                    }
                    onClick={onUpgradeWeapon}
                    className="arcanum-btn-gold px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    {upgradeCost.maxed ? 'Maxed' : 'Enhance'}
                  </button>
                </div>

                <div className="p-4 rounded-lg bg-[#081330]/90 border border-blue-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-rose-300 flex items-center gap-2">
                      <Heart className="w-4 h-4" aria-hidden="true" />
                      Crimson Vitality Potion (Owned: {save.potions})
                    </div>
                    <div className="text-xs text-sky-200/85 mt-1">
                      Press [H] or tap Potion in battle to restore 45% Max HP immediately.
                    </div>
                    <div className="text-xs font-mono-num text-amber-200 mt-2">
                      Cost: 180 Gold
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={save.gold < 180}
                    onClick={onBuyPotion}
                    className="arcanum-btn-blue px-4 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    Buy Potion
                  </button>
                </div>
              </div>
            )}

            {tab === 'quests' && (
              <div className="mt-4 space-y-3">
                {quests.map((q) => {
                  const ready = q.current >= q.target && !q.claimed;
                  return (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-lg bg-[#081330]/90 border border-blue-800/60 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{q.title}</div>
                        <div className="text-xs font-mono-num text-sky-200/80 mt-0.5">
                          Progress: {q.current}/{q.target} · Reward: {q.rewardGold} Gold
                        </div>
                      </div>
                      {q.claimed ? (
                        <span className="text-xs font-semibold text-emerald-300">Claimed</span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => onClaimQuest(q.id, q.rewardGold)}
                          className="arcanum-btn-gold px-4 py-2 rounded-lg text-xs font-bold uppercase disabled:opacity-40 whitespace-nowrap cursor-pointer"
                        >
                          Claim
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onEnterWorldMap}
            className="arcanum-btn-gold w-full py-3.5 px-6 rounded-lg font-display font-bold text-base tracking-wider uppercase flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-5 h-5" aria-hidden="true" />
            Adventure — World Map
          </button>
        </section>
      </div>
    </main>
  );
}
