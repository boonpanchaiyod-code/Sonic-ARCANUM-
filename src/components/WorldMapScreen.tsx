import React, { useState } from 'react';
import { ArrowLeft, Compass, Lock, Sparkles } from 'lucide-react';
import { REGIONS, STAGES } from '../game/data';
import type { SaveData } from '../game/types';
import worldMapKingdom from '../assets/images/world_map_kingdom_1795998759508.jpg';
import mushroomForestVista from '../assets/images/mushroom_forest_vista_1795998760520.jpg';
import iceTowerVista from '../assets/images/ice_tower_vista_1796035288882.jpg';

interface WorldMapScreenProps {
  save: SaveData;
  onSelectRegion: (regionId: string) => void;
  onBackLobby: () => void;
}

export function WorldMapScreen({
  save,
  onSelectRegion,
  onBackLobby,
}: WorldMapScreenProps) {
  const [selectedRegionId, setSelectedRegionId] = useState<string>(REGIONS[0].id);
  const [mapImgFailed, setMapImgFailed] = useState(false);
  const selectedRegion = REGIONS.find((r) => r.id === selectedRegionId) ?? REGIONS[0];
  const regionStages = STAGES.filter((s) => s.regionId === selectedRegion.id);
  const totalStars = regionStages.reduce((acc, s) => acc + (save.stageStars[s.id] ?? 0), 0);

  return (
    <main className="relative w-full h-full overflow-y-auto bg-gradient-to-b from-[#091538] via-[#10255E] to-[#060D21] p-4 sm:p-6 flex flex-col">
      {/* Header */}
      <header className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-amber-400/25">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackLobby}
            className="arcanum-btn-blue px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Sanctuary
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-amber-300 tracking-wide">
              World Map
            </h1>
            <p className="text-xs text-sky-200/80">Select a Region to Explore</p>
          </div>
        </div>

        <div className="flex items-center gap-5 text-sm font-mono-num">
          <span className="text-amber-300 font-semibold">Gold: {save.gold.toLocaleString()}</span>
          <span className="text-sky-300 font-semibold">Shards: {save.crystals}</span>
        </div>
      </header>

      {/* Map + Region Detail Split */}
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 py-5 items-stretch">
        {/* Interactive Floating Islands Region Map */}
        <section
          aria-label="Sonic Arcanum World Regions"
          className="lg:col-span-7 arcanum-panel rounded-xl relative min-h-[320px] sm:min-h-[420px] overflow-hidden p-4 flex flex-col justify-between"
        >
          {!mapImgFailed ? (
            <>
              <img
                src={worldMapKingdom}
                alt="Floating islands of the Lost Kingdom"
                onError={() => setMapImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060D21]/65 via-transparent to-[#060D21]/45 pointer-events-none" />
            </>
          ) : (
            <svg
              viewBox="0 0 800 480"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="worldSky" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#0F2C73" />
                  <stop offset="100%" stopColor="#071230" />
                </linearGradient>
              </defs>
              <rect width="800" height="480" fill="url(#worldSky)" />

              {/* Golden Ley-Line Path Connecting Mushroom Forest -> Ice Tower */}
              <path
                d="M 256 288 Q 415 215, 576 154"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="4"
                strokeDasharray="10 8"
                opacity="0.78"
              />

              {/* Region 1 Island: Mushroom Forest */}
              <g>
                <ellipse cx="256" cy="306" rx="115" ry="42" fill="#166534" stroke="#F59E0B" strokeWidth="2.5" />
                <polygon points="156,318 356,318 256,404" fill="#1E3A5F" />
                <circle cx="215" cy="285" r="14" fill="#DC2626" />
                <circle cx="290" cy="292" r="11" fill="#38BDF8" />
              </g>

              {/* Region 2 Island: Ice Tower (Locked) */}
              <g opacity="0.72">
                <ellipse cx="576" cy="172" rx="108" ry="38" fill="#1E3A8A" stroke="#38BDF8" strokeWidth="2" />
                <polygon points="480,182 672,182 576,265" fill="#1E293B" />
                <polygon points="576,82 606,158 546,158" fill="#7DD3FC" opacity="0.75" />
              </g>
            </svg>
          )}

          <div className="relative z-10 self-start px-2.5 py-1 rounded bg-[#060D21]/75 border border-amber-400/40 text-xs font-semibold uppercase tracking-wider text-amber-200">
            Chapter 1 · The Lost Kingdom
          </div>

          <div className="relative z-10 flex-1">
            {REGIONS.map((region) => {
              const active = region.id === selectedRegionId;
              return (
                <button
                  key={region.id}
                  type="button"
                  onClick={() => setSelectedRegionId(region.id)}
                  style={{
                    left: `${region.mapPosition.xPercent}%`,
                    top: `${region.mapPosition.yPercent}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-4 py-3 rounded-xl border-2 transition-transform flex flex-col items-center gap-1 cursor-pointer ${
                    !region.unlocked
                      ? active
                        ? 'bg-slate-900/95 border-sky-400 text-slate-200 scale-105'
                        : 'bg-slate-900/90 border-slate-600 text-slate-400 opacity-85'
                      : active
                        ? 'bg-[#1D4ED8] border-amber-300 text-white scale-105 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                        : 'bg-[#0B1B46]/95 border-emerald-400/75 text-sky-100 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-sm font-display font-bold whitespace-nowrap">
                    {!region.unlocked && <Lock className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />}
                    <span>{region.name}</span>
                  </div>
                  <span className="text-[11px] font-mono-num text-amber-200 whitespace-nowrap">
                    {region.unlocked ? `${region.recommendedRange}` : 'Locked'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Region Briefing Card */}
        <section
          aria-label="Region Briefing"
          className="lg:col-span-5 arcanum-panel rounded-xl p-5 flex flex-col justify-between gap-4"
        >
          <div>
            <div className="relative h-32 sm:h-36 w-full rounded-lg overflow-hidden border border-amber-400/45 mb-4 bg-[#081330]">
              <img
                src={selectedRegion.id === 'ice-tower' ? iceTowerVista : mushroomForestVista}
                alt={selectedRegion.name}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${!selectedRegion.unlocked ? 'grayscale-[30%] opacity-85' : ''}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070F27] via-transparent to-transparent" />
              <div className="absolute bottom-2 left-3 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                {selectedRegion.unlocked ? 'Expedition Active' : 'Sealed Future Region'}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  {selectedRegion.subtitle}
                </div>
                <h2 className="font-display text-2xl font-bold text-amber-300 mt-0.5">
                  {selectedRegion.name}
                </h2>
              </div>
              {!selectedRegion.unlocked && (
                <span className="px-2.5 py-1 rounded bg-slate-800 border border-slate-600 text-xs font-semibold text-slate-300 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Locked
                </span>
              )}
            </div>

            <p className="mt-4 text-sm text-sky-100/90 leading-relaxed">
              {selectedRegion.description}
            </p>

            <div className="mt-5 p-3.5 rounded-lg bg-[#081330]/90 border border-blue-800/60 space-y-2 text-xs">
              <div className="font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Region Summary
              </div>
              {selectedRegion.unlocked ? (
                <>
                  <div className="flex justify-between text-sky-100">
                    <span>Dungeons Available</span>
                    <span className="font-mono-num font-bold">{regionStages.length} Stages</span>
                  </div>
                  <div className="flex justify-between text-sky-100">
                    <span>Stars Collected</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {totalStars} / {regionStages.length * 3}
                    </span>
                  </div>
                  <div className="flex justify-between text-sky-100">
                    <span>Region Boss</span>
                    <span className="font-semibold text-rose-300">MF_BOSS_001 Forest Guardian</span>
                  </div>
                </>
              ) : (
                <p className="text-sky-200/80">
                  Ice Tower will unlock after mastering the Mushroom Forest Guardian expedition.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!selectedRegion.unlocked}
            onClick={() => onSelectRegion(selectedRegion.id)}
            className="arcanum-btn-gold w-full py-3.5 px-6 rounded-lg font-display font-bold text-base tracking-wider uppercase flex items-center justify-center gap-2 disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-5 h-5" aria-hidden="true" />
            {selectedRegion.unlocked ? `Enter ${selectedRegion.name}` : 'Region Locked'}
          </button>
        </section>
      </div>
    </main>
  );
}
