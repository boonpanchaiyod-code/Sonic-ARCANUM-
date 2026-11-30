import React, { useState } from 'react';
import type { HeroClassId, OriginVerse } from '../game/types';
import swordsmanMaleArt from '../assets/images/swordsman_chibi_art_1795998757755.jpg';
import swordsmanFemaleArt from '../assets/images/swordsman_female_hero_1796035285309.jpg';
import archerMaleArt from '../assets/images/archer_male_hero_1796035286775.jpg';
import archerFemaleArt from '../assets/images/archer_chibi_art_1795998758536.jpg';
import mageMaleArt from '../assets/images/mage_chibi_art_1795998759294.jpg';
import mageFemaleArt from '../assets/images/mage_female_hero_1796035287257.jpg';

const HERO_ART_MAP: Record<HeroClassId, Record<OriginVerse, string>> = {
  swordsman: {
    male: swordsmanMaleArt,
    female: swordsmanFemaleArt,
  },
  archer: {
    male: archerMaleArt,
    female: archerFemaleArt,
  },
  mage: {
    male: mageMaleArt,
    female: mageFemaleArt,
  },
};

export function SonicArcanumLogo({
  size = 'lg',
  subtitle = 'RISE OF THE VOICE',
}: {
  size?: 'sm' | 'lg';
  subtitle?: string;
}) {
  const isLg = size === 'lg';
  return (
    <div className="flex flex-col items-center select-none">
      <svg
        viewBox="0 0 560 190"
        className={isLg ? 'w-[320px] sm:w-[480px] h-auto drop-shadow-[0_10px_28px_rgba(0,0,0,0.8)]' : 'w-[210px] h-auto'}
        role="img"
        aria-label="Sonic Arcanum"
      >
        <defs>
          <linearGradient id="saGoldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id="saBlueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id="saCrystal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="50%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
        </defs>

        {/* Outer Arcane Ring */}
        <ellipse
          cx="280"
          cy="94"
          rx="236"
          ry="44"
          fill="none"
          stroke="url(#saGoldGrad)"
          strokeWidth="2.2"
          opacity="0.72"
          transform="rotate(-7 280 94)"
        />
        <circle
          cx="280"
          cy="90"
          r="66"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.6"
          strokeDasharray="6 6"
          opacity="0.6"
        />

        {/* Winged Crest Silhouettes */}
        <path
          d="M110 88 L46 66 L76 92 L50 112 L124 106 Z"
          fill="url(#saBlueGrad)"
          stroke="#FEF08A"
          strokeWidth="1.5"
          opacity="0.9"
        />
        <path
          d="M450 88 L514 66 L484 92 L510 112 L436 106 Z"
          fill="url(#saBlueGrad)"
          stroke="#FEF08A"
          strokeWidth="1.5"
          opacity="0.9"
        />

        {/* Top Crystal Spire */}
        <polygon
          points="280,10 296,42 280,58 264,42"
          fill="url(#saCrystal)"
          stroke="#FEF08A"
          strokeWidth="2"
        />

        {/* SONIC (Ice Blue Metallic) */}
        <text
          x="280"
          y="78"
          textAnchor="middle"
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="800"
          fontSize="50"
          letterSpacing="5"
          fill="url(#saBlueGrad)"
          stroke="#091534"
          strokeWidth="6"
          style={{ paintOrder: 'stroke fill' }}
        >
          SONIC
        </text>

        {/* ARCANUM (Radiant Gold Metallic) */}
        <text
          x="280"
          y="134"
          textAnchor="middle"
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="800"
          fontSize="60"
          letterSpacing="4"
          fill="url(#saGoldGrad)"
          stroke="#1E1004"
          strokeWidth="7"
          style={{ paintOrder: 'stroke fill' }}
        >
          ARCANUM
        </text>

        {/* Banner Plaque */}
        <path
          d="M108 148 L452 148 L466 162 L452 176 L108 176 L94 162 Z"
          fill="#0B183B"
          stroke="url(#saGoldGrad)"
          strokeWidth="1.8"
        />
        <text
          x="280"
          y="166"
          textAnchor="middle"
          fontFamily="Cinzel, Georgia, serif"
          fontWeight="700"
          fontSize="11.5"
          letterSpacing="2.8"
          fill="#FDE68A"
        >
          {subtitle}
        </text>
      </svg>
    </div>
  );
}

export function HeroPortrait({
  heroClass,
  origin,
  className = 'w-40 h-48',
  variant = 'full',
  overrideSrc,
  overrideAlt,
}: {
  heroClass: HeroClassId;
  origin: OriginVerse;
  className?: string;
  variant?: 'full' | 'bust';
  overrideSrc?: string | null;
  overrideAlt?: string;
}) {
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const currentKey = overrideSrc ? `custom-${overrideSrc}` : `${heroClass}-${origin}`;

  if (failedKey !== currentKey) {
    const imgSrc = overrideSrc || HERO_ART_MAP[heroClass][origin];
    const verseTint =
      origin === 'female'
        ? 'ring-amber-300/35 border-amber-300/80'
        : 'ring-sky-400/35 border-amber-300/80';
    return (
      <div
        className={`relative overflow-hidden rounded-xl border ${verseTint} bg-[#081433] shadow-[0_8px_22px_rgba(2,6,23,0.7)] ${className}`}
      >
        <img
          src={imgSrc}
          alt={overrideAlt || `${heroClass} ${origin}`}
          referrerPolicy="no-referrer"
          onError={() => setFailedKey(currentKey)}
          className={`w-full h-full object-cover ${
            variant === 'bust' ? 'object-[50%_18%] scale-125' : 'object-top'
          }`}
        />
      </div>
    );
  }

  const palette =
    heroClass === 'swordsman'
      ? {
          hair: origin === 'male' ? '#1E1B2E' : '#DC2626',
          hairHi: origin === 'male' ? '#4338CA' : '#F87171',
          eyes: origin === 'male' ? '#F59E0B' : '#EF4444',
          armor: '#1E293B',
          trim: '#F59E0B',
          cloth: '#B91C1C',
          glow: '#EF4444',
        }
      : heroClass === 'archer'
        ? {
            hair: origin === 'male' ? '#78350F' : '#FBBF24',
            hairHi: origin === 'male' ? '#B45309' : '#FEF08A',
            eyes: '#10B981',
            armor: '#064E3B',
            trim: '#FCD34D',
            cloth: '#059669',
            glow: '#34D399',
          }
        : {
            hair: origin === 'male' ? '#E2E8F0' : '#A855F7',
            hairHi: origin === 'male' ? '#F8FAFC' : '#E9D5FF',
            eyes: '#A855F7',
            armor: '#1E1B4B',
            trim: '#FDE047',
            cloth: '#4F46E5',
            glow: '#818CF8',
          };

  const viewBox = variant === 'bust' ? '30 12 140 135' : '0 0 200 240';

  return (
    <svg viewBox={viewBox} className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`aura-${heroClass}-${origin}`} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor={palette.glow} stopOpacity="0.48" />
          <stop offset="70%" stopColor={palette.glow} stopOpacity="0.12" />
          <stop offset="100%" stopColor={palette.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`skin-${heroClass}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFE8D6" />
          <stop offset="100%" stopColor="#F5CBB0" />
        </linearGradient>
      </defs>

      {/* Arcane Aura Circle */}
      <circle cx="100" cy="120" r="88" fill={`url(#aura-${heroClass}-${origin})`} />
      <ellipse
        cx="100"
        cy="214"
        rx="58"
        ry="12"
        fill="none"
        stroke={palette.glow}
        strokeWidth="2"
        opacity="0.7"
      />

      {/* Flowing Cloak / Cape */}
      <path
        d={
          origin === 'female'
            ? 'M62 110 C42 148, 36 186, 48 206 L152 206 C164 186, 158 148, 138 110 Z'
            : 'M56 108 C34 150, 32 190, 44 212 L156 212 C168 190, 166 150, 144 108 Z'
        }
        fill={palette.cloth}
        stroke="#0F172A"
        strokeWidth="2.5"
      />

      {/* Long Female Back Hair */}
      {origin === 'female' && (
        <path
          d="M58 58 C42 96, 44 154, 58 184 L142 184 C156 154, 158 96, 142 58 Z"
          fill={palette.hair}
          stroke="#0F172A"
          strokeWidth="2.2"
        />
      )}

      {/* Class Weapon Behind / Beside */}
      {heroClass === 'swordsman' && (
        <g transform="translate(132, 34) rotate(22)">
          <rect x="6" y="10" width="12" height="122" rx="3" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2.2" />
          <rect x="10" y="16" width="4" height="106" fill="#38BDF8" opacity="0.85" />
          <path d="M0 128 L24 128 L19 138 L5 138 Z" fill={palette.trim} stroke="#0F172A" strokeWidth="2" />
          <rect x="9" y="138" width="6" height="22" fill="#451A03" stroke="#0F172A" strokeWidth="1.8" />
        </g>
      )}
      {heroClass === 'archer' && (
        <g transform="translate(132, 42)">
          <path
            d="M12 8 C42 36, 42 112, 12 140"
            fill="none"
            stroke={palette.trim}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M12 8 C42 36, 42 112, 12 140"
            fill="none"
            stroke="#065F46"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <line x1="12" y1="8" x2="12" y2="140" stroke="#A7F3D0" strokeWidth="1.6" />
          <circle cx="34" cy="74" r="5" fill="#34D399" stroke="#FEF08A" strokeWidth="1.5" />
        </g>
      )}
      {heroClass === 'mage' && (
        <g transform="translate(144, 24) rotate(10)">
          <rect x="7" y="40" width="6" height="148" rx="2" fill="#312E81" stroke="#0F172A" strokeWidth="2" />
          <circle cx="10" cy="24" r="15" fill="none" stroke={palette.trim} strokeWidth="3" />
          <circle cx="10" cy="24" r="8" fill="#A855F7" stroke="#E0F2FE" strokeWidth="2" />
          <circle cx="10" cy="24" r="18" fill="none" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
        </g>
      )}

      {/* Legs & Boots */}
      <rect x="76" y="164" width="17" height="44" rx="5" fill={palette.armor} stroke="#0F172A" strokeWidth="2.2" />
      <rect x="107" y="164" width="17" height="44" rx="5" fill={palette.armor} stroke="#0F172A" strokeWidth="2.2" />
      <path d="M74 196 L95 196 L95 212 L70 212 Z" fill={palette.trim} stroke="#0F172A" strokeWidth="2" />
      <path d="M105 196 L126 196 L130 212 L105 212 Z" fill={palette.trim} stroke="#0F172A" strokeWidth="2" />

      {/* Torso / Armor / Tunic */}
      <path
        d="M68 106 L132 106 L126 168 L74 168 Z"
        fill={palette.armor}
        stroke="#0F172A"
        strokeWidth="2.5"
      />
      {/* Chest Gold Filigree & Crest */}
      <path d="M74 110 L100 132 L126 110" fill="none" stroke={palette.trim} strokeWidth="3" />
      <polygon points="100,116 108,128 100,140 92,128" fill={palette.glow} stroke="#FEF08A" strokeWidth="1.5" />
      <rect x="73" y="152" width="54" height="9" rx="2" fill={palette.trim} stroke="#0F172A" strokeWidth="1.8" />

      {/* Shoulder Pauldrons */}
      <path d="M52 108 C54 92, 74 92, 78 108 L68 122 L52 118 Z" fill={palette.armor} stroke={palette.trim} strokeWidth="2.4" />
      <path d="M148 108 C146 92, 126 92, 122 108 L132 122 L148 118 Z" fill={palette.armor} stroke={palette.trim} strokeWidth="2.4" />

      {/* Arms */}
      <path d="M56 118 L46 154 L59 158 L69 124 Z" fill={palette.armor} stroke="#0F172A" strokeWidth="2" />
      <path d="M144 118 L154 154 L141 158 L131 124 Z" fill={palette.armor} stroke="#0F172A" strokeWidth="2" />
      <circle cx="52" cy="158" r="7" fill={palette.trim} stroke="#0F172A" strokeWidth="2" />
      <circle cx="148" cy="158" r="7" fill={palette.trim} stroke="#0F172A" strokeWidth="2" />

      {/* Neck & Head */}
      <rect x="92" y="90" width="16" height="18" fill={`url(#skin-${heroClass})`} />
      <path
        d="M68 62 C68 38, 132 38, 132 62 C132 84, 118 98, 100 98 C82 98, 68 84, 68 62 Z"
        fill={`url(#skin-${heroClass})`}
        stroke="#0F172A"
        strokeWidth="2.3"
      />

      {/* Anime Eyes */}
      <ellipse cx="85" cy="70" rx="6.5" ry="7.5" fill="#FFFFFF" />
      <ellipse cx="115" cy="70" rx="6.5" ry="7.5" fill="#FFFFFF" />
      <ellipse cx="86" cy="71" rx="4.5" ry="6" fill={palette.eyes} />
      <ellipse cx="114" cy="71" rx="4.5" ry="6" fill={palette.eyes} />
      <circle cx="84.5" cy="68.5" r="2" fill="#FFFFFF" />
      <circle cx="112.5" cy="68.5" r="2" fill="#FFFFFF" />
      <path d="M77 61 L92 63" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M123 61 L108 63" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M95 85 Q100 88 105 85" fill="none" stroke="#9A3412" strokeWidth="1.8" strokeLinecap="round" />

      {/* Front Hair & Class Headgear */}
      <path
        d="M64 64 C62 34, 86 22, 100 24 C118 22, 138 34, 136 64 C132 50, 122 44, 114 54 C106 42, 94 42, 86 54 C78 44, 68 50, 64 64 Z"
        fill={palette.hair}
        stroke="#0F172A"
        strokeWidth="2.2"
      />
      <path
        d="M78 36 Q100 28 122 36"
        fill="none"
        stroke={palette.hairHi}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Mage Witch/Arcanist Hat or Archer Crown */}
      {heroClass === 'mage' && origin === 'female' && (
        <g>
          <path d="M52 44 Q100 32 148 44 L100 6 Z" fill="#1E1B4B" stroke={palette.trim} strokeWidth="2.2" />
          <polygon points="100,24 106,33 100,41 94,33" fill="#38BDF8" stroke="#FEF08A" strokeWidth="1.2" />
        </g>
      )}
      {heroClass === 'archer' && (
        <path
          d="M74 42 L84 32 L100 40 L116 32 L126 42"
          fill="none"
          stroke={palette.trim}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function SkillGlyph({
  heroClass,
  slot,
  className = 'w-6 h-6',
}: {
  heroClass: HeroClassId;
  slot: 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ultimate' | 'dash';
  className?: string;
}) {
  if (slot === 'dash') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M4 12h11m0 0-4-4m4 4-4 4M18 6v12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (slot === 'ultimate') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2Z"
          fill="currentColor"
          stroke="#1E1004"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (heroClass === 'swordsman') {
    if (slot === 'basic') {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M19 4L9 14l-3-3-2 2 3 3-3 3 2 2 3-3 3 3 2-2-3-3L21 6z"
            fill="currentColor"
            stroke="#0F172A"
            strokeWidth="1.2"
          />
        </svg>
      );
    }
    if (slot === 'skill1') {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M5 17L17 5m-8 14l10-10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    }
    if (slot === 'skill2') {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M3 12h14m0 0-5-5m5 5-5 5M21 5v14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 3a9 9 0 1 1-6.36 2.64"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <polygon points="6,3 10,7 4,8" fill="currentColor" />
      </svg>
    );
  }
  if (heroClass === 'archer') {
    if (slot === 'basic') {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M5 19L19 5m0 0h-6m6 0v6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    }
    if (slot === 'skill1') {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M3 12h17m0 0-4-4m4 4-4 4M6 7l3 5-3 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    }
    if (slot === 'skill2') {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M19 12H5m0 0l5-5m-5 5l5 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M5 5l6 6m-6 8l6-6m2-8l6 6m-6 8l6-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  // mage
  if (slot === 'basic') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="5" fill="currentColor" />
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 3" />
      </svg>
    );
  }
  if (slot === 'skill1') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <polygon points="12,3 20,12 12,21 4,12" fill="currentColor" stroke="#0F172A" strokeWidth="1.2" />
      </svg>
    );
  }
  if (slot === 'skill2') {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path
          d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
