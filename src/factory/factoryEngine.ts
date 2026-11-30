import { createDefaultSkillTree } from './rosterBlueprints.ts';
import type {
  CharacterQualityReport,
  CharacterRecord,
  CombatBaseClass,
  FactoryMetrics,
  ProfessionBranch,
} from './types.ts';

const RACES_BY_BRANCH: Record<ProfessionBranch, string[]> = {
  WARRIOR: ['Human', 'Highborn Human', 'Nordic Half-Giant', 'Dragonkin', 'Valkyrie-Kin'],
  RANGER: ['Wood Elf', 'High Elf', 'Shadow-Kin', 'Beastkin', 'Sylph'],
  MYSTIC: ['Human', 'Astral Elf', 'Fae-Blooded', 'Star-Kin', 'Ember-Born'],
  DIVINE: ['Human', 'Aasimar', 'Celestial-Born', 'Moon-Elf'],
  DARK: ['Dusk Elf', 'Shadow-Kin', 'Tiefling-Kin', 'Revenant'],
  HYBRID: ['Half-Elf', 'Dragonkin', 'Astral Human', 'Spirit-Kin'],
};

const ELEMENTS_BY_BRANCH: Record<ProfessionBranch, string[]> = {
  WARRIOR: ['Arcane Steel', 'Solar Fire', 'Storm Lightning', 'Radiant Gale'],
  RANGER: ['Verdant Wind', 'Frost Gale', 'Aether Spark', 'Starlight'],
  MYSTIC: ['Astral Arcane', 'Prismatic Frost', 'Celestial Nebula', 'Resonance Light'],
  DIVINE: ['Holy Light', 'Radiant Dawn', 'Pure Starlight', 'Sanctuary Aura'],
  DARK: ['Abyssal Shadow', 'Void Flame', 'Phantom Frost', 'Eclipse'],
  HYBRID: ['Chronos Gold', 'Draconic Flame', 'Aether Threads', 'Azure Arcane'],
};

const PREFIX_NAMES_MALE = [
  'Aether', 'Caelum', 'Darius', 'Elion', 'Freyr', 'Galahad', 'Hadrian', 'Icarus',
  'Jareth', 'Kaelith', 'Leander', 'Magnus', 'Nero', 'Orion', 'Percival', 'Quentin',
  'Ronan', 'Sylas', 'Tiberius', 'Ulric', 'Valen', 'Wren', 'Xander', 'Zane',
];

const PREFIX_NAMES_FEMALE = [
  'Alina', 'Brienne', 'Calypso', 'Daphne', 'Elara', 'Fiora', 'Giselle', 'Helena',
  'Ilyana', 'Juno', 'Kiana', 'Lavinia', 'Mira', 'Naomi', 'Ophelia', 'Paloma',
  'Quinn', 'Rosalia', 'Sylvia', 'Thea', 'Ursula', 'Valeria', 'Wisteria', 'Yuna',
];

const WEAPON_TEMPLATES: Record<ProfessionBranch, string[]> = {
  WARRIOR: ['Astral Claymore', 'Sun-Forged Halberd', 'Tempest Greatsword', 'Runic War-Hammer'],
  RANGER: ['Zephyr Longbow', 'Aether Repeating Crossbow', 'Starlight Twin Blades', 'Magitek Carbine'],
  MYSTIC: ['Celestial Astrolabe Staff', 'Prismatic Orb Rod', 'Runic Codex Scepter', 'Nebula Grimoire'],
  DIVINE: ['Seraphic Dawn Mace', 'Aureole Banner-Staff', 'Sanctuary Warblade', 'Halo Cenotaph'],
  DARK: ['Eclipse Crescent Scythe', 'Obsidian Soulblade', 'Nether Lantern Rod', 'Abyssal Thorn Spear'],
  HYBRID: ['Clockwork Rune-Rapier', 'Wyrmbone Lance-Blade', 'Astral Silk Chakram', 'Chronos Edge Staff'],
};

const PERSONALITIES = [
  'Resolute', 'Gallant', 'Contemplative', 'Vigilant', 'Bold', 'Serene', 'Sharp-witted', 'Compassionate',
];

const COMBAT_BASE_BY_BRANCH: Record<ProfessionBranch, CombatBaseClass> = {
  WARRIOR: 'swordsman',
  RANGER: 'archer',
  MYSTIC: 'mage',
  DIVINE: 'mage',
  DARK: 'swordsman',
  HYBRID: 'swordsman',
};

const NEW_JOBS_BY_BRANCH: Record<ProfessionBranch, Array<{ coreJob: string; secondary: string; spec: string; hybrid: string; evo: string; role: string }>> = {
  WARRIOR: [
    { coreJob: 'Valkyrie', secondary: 'Skyblade', spec: 'Aegis Striker', hybrid: 'Astral Crusader', evo: 'Celestial War-Marshal', role: 'Aerial Vanguard' },
    { coreJob: 'Blade Sentinel', secondary: 'Guard Captain', spec: 'Runic Bulwark', hybrid: 'Citadel Warden', evo: 'Grand Bastion Sovereign', role: 'Frontline Defender' },
  ],
  RANGER: [
    { coreJob: 'Sky Stalker', secondary: 'Gale Scout', spec: 'Horizon Marksman', hybrid: 'Tempest Falconer', evo: 'Astral Wind Monarch', role: 'Skirmish Marksman' },
    { coreJob: 'Rune Musketeer', secondary: 'Machinist', spec: 'Arcane Sniper', hybrid: 'Aether Ballistician', evo: 'Solar Rail-Sovereign', role: 'Precision Caster' },
  ],
  MYSTIC: [
    { coreJob: 'Star Weaver', secondary: 'Astronomer', spec: 'Nebula Conduit', hybrid: 'Cosmic Archivist', evo: 'Infinite Star Archon', role: 'Cosmic Artillery' },
    { coreJob: 'Crystal Sage', secondary: 'Geomancer', spec: 'Prism Warden', hybrid: 'Diamond Arcanist', evo: 'Radiant Prism Monarch', role: 'Barrier & Burst' },
  ],
  DIVINE: [
    { coreJob: 'Templar', secondary: 'Dawn Squire', spec: 'Light Justiciar', hybrid: 'Radiant Inquisitor', evo: 'Seraphic High Paladin', role: 'Holy Bruiser' },
    { coreJob: 'Luminarch', secondary: 'Choir Herald', spec: 'Halo Chanter', hybrid: 'Astral Bishop', evo: 'Sovereign of Sanctuary', role: 'Aura Support' },
  ],
  DARK: [
    { coreJob: 'Voidwarden', secondary: 'Shade Stalker', spec: 'Dusk Sentinel', hybrid: 'Abyssal Spellblade', evo: 'Eclipse Monarch', role: 'Shadow Bruiser' },
    { coreJob: 'Bloodbinder', secondary: 'Coven Scholar', spec: 'Crimson Hexer', hybrid: 'Nether Sovereign', evo: 'Eternal Dusk Archmage', role: 'DoT & Control' },
  ],
  HYBRID: [
    { coreJob: 'Aether Dancer', secondary: 'Wind Fencer', spec: 'Harmonic Blade', hybrid: 'Astral Duelist', evo: 'Celestial Blade Maestro', role: 'Agile Hybrid' },
    { coreJob: 'Rune Alchemist', secondary: 'Artificer', spec: 'Elixir Savant', hybrid: 'Transmutation Knight', evo: 'Philosopher Sovereign', role: 'Tactical Hybrid' },
  ],
};

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ');
}

export function detectDuplicateCharacter(
  candidate: Pick<CharacterRecord, 'id' | 'name' | 'coreJob' | 'gender' | 'weapon' | 'element'>,
  existingRecords: CharacterRecord[]
): { isDuplicate: boolean; risk: 'none' | 'low' | 'high'; reasons: string[] } {
  const reasons: string[] = [];
  const normName = normalizeText(candidate.name);
  const normWeapon = normalizeText(candidate.weapon);

  for (const existing of existingRecords) {
    if (existing.id === candidate.id) continue;
    if (normalizeText(existing.name) === normName) {
      reasons.push(`Duplicate character name "${candidate.name}" matches existing record ${existing.id}.`);
    }
    if (
      normalizeText(existing.coreJob) === normalizeText(candidate.coreJob) &&
      existing.gender === candidate.gender &&
      normalizeText(existing.weapon) === normWeapon &&
      normalizeText(existing.element) === normalizeText(candidate.element)
    ) {
      reasons.push(`Duplicate job/gender/weapon/element signature with ${existing.name} (${existing.id}).`);
    }
  }

  if (reasons.length > 0) {
    return { isDuplicate: true, risk: 'high', reasons };
  }

  // Check softer weapon overlap within the same job & gender
  for (const existing of existingRecords) {
    if (existing.id === candidate.id) continue;
    if (
      normalizeText(existing.coreJob) === normalizeText(candidate.coreJob) &&
      existing.gender === candidate.gender &&
      normalizeText(existing.weapon) === normWeapon
    ) {
      return {
        isDuplicate: false,
        risk: 'low',
        reasons: [`Shares weapon silhouette "${candidate.weapon}" with ${existing.name}.`],
      };
    }
  }

  return { isDuplicate: false, risk: 'none', reasons: [] };
}

export function generateWeightedCharacterDesign(params: {
  existingRecords: CharacterRecord[];
  seedOffset?: number;
  gender?: 'male' | 'female';
  branchBias?: ProfessionBranch;
  theme?: string;
}): CharacterRecord {
  const { existingRecords, seedOffset = 0, branchBias, theme } = params;
  const branches: ProfessionBranch[] = ['WARRIOR', 'RANGER', 'MYSTIC', 'DIVINE', 'DARK', 'HYBRID'];
  const idx = existingRecords.length + seedOffset;
  const branch = branchBias ?? branches[idx % branches.length];
  const gender: 'male' | 'female' = params.gender ?? (idx % 2 === 0 ? 'male' : 'female');

  const jobPool = NEW_JOBS_BY_BRANCH[branch];
  const jobSpec = jobPool[idx % jobPool.length];
  const races = RACES_BY_BRANCH[branch];
  const elements = ELEMENTS_BY_BRANCH[branch];
  const weapons = WEAPON_TEMPLATES[branch];
  const namePool = gender === 'male' ? PREFIX_NAMES_MALE : PREFIX_NAMES_FEMALE;

  const existingNames = new Set(existingRecords.map((r) => normalizeText(r.name)));
  let chosenName = namePool[idx % namePool.length];
  for (let attempt = 0; attempt < namePool.length * 3; attempt++) {
    const base = namePool[(idx + attempt) % namePool.length];
    const candidateName = attempt < namePool.length ? base : `${base} ${['V', 'IX', 'Sol', 'Arc', 'Lux'][attempt % 5]}`;
    if (!existingNames.has(normalizeText(candidateName))) {
      chosenName = candidateName;
      break;
    }
  }

  const race = races[(idx + 1) % races.length];
  const element = elements[(idx + 2) % elements.length];
  const weapon = `${element.split(' ')[0]} ${weapons[idx % weapons.length]}`;
  const personality = PERSONALITIES[idx % PERSONALITIES.length];
  const combatBaseClass = COMBAT_BASE_BY_BRANCH[branch];
  const skillTree = createDefaultSkillTree({
    coreJob: jobSpec.coreJob,
    element,
    weapon,
    combatBaseClass,
  });

  const themeNote = theme?.trim() ? ` Theme accent: ${theme.trim()}.` : '';
  const now = new Date().toISOString();
  const uniqueId = `custom-${branch.toLowerCase()}-${gender}-${Date.now().toString(36)}-${(idx + 1).toString(36)}`;

  return {
    id: uniqueId,
    name: chosenName,
    gender,
    race,
    branch,
    coreJob: jobSpec.coreJob,
    secondaryClass: jobSpec.secondary,
    specialization: jobSpec.spec,
    hybridClass: jobSpec.hybrid,
    evolutionClass: jobSpec.evo,
    combatRole: jobSpec.role,
    combatBaseClass,
    weapon,
    element,
    personality,
    visualDescription: `${personality} ${race} ${jobSpec.coreJob} wearing royal sapphire-and-gold ${branch.toLowerCase()} regalia, carrying ${weapon} glowing with ${element}.${themeNote}`,
    stats: {
      hp: branch === 'WARRIOR' ? 146 : branch === 'MYSTIC' ? 106 : 124,
      mp: branch === 'MYSTIC' || branch === 'DIVINE' ? 124 : 88,
      atk: branch === 'DARK' || branch === 'MYSTIC' ? 32 : 28,
      def: branch === 'WARRIOR' ? 23 : 16,
      spd: branch === 'RANGER' ? 134 : 114,
    },
    skillTree,
    ultimate: skillTree[4].name,
    synchroAbility: skillTree[5].name,
    evolutionPath: [jobSpec.coreJob, jobSpec.spec, jobSpec.hybrid, jobSpec.evo],
    imageAssetRef: null,
    variantAssets: {},
    generationStatus: 'queued',
    approvalStatus: 'pending',
    integratedInGame: false,
    isCoreRoster: false,
    isAutonomousRandom: true,
    batchIndex: Math.ceil((existingRecords.length + 1) / 4),
    lastError: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function inspectCharacterQuality(
  record: CharacterRecord,
  existingRecords: CharacterRecord[]
): CharacterQualityReport {
  const issues: string[] = [];
  const dup = detectDuplicateCharacter(record, existingRecords);
  if (dup.isDuplicate) {
    issues.push(...dup.reasons);
  }
  if (!record.imageAssetRef) {
    issues.push('Missing generated 2D image asset reference.');
  }
  if (!record.skillTree || record.skillTree.length < 6) {
    issues.push('Incomplete skill tree: expected all 6 branches (SK-01 to SK-06).');
  }
  if (!record.evolutionPath || record.evolutionPath.length < 3) {
    issues.push('Incomplete class evolution path.');
  }

  const score = Math.max(
    0,
    100 - (dup.isDuplicate ? 45 : dup.risk === 'low' ? 10 : 0) - (!record.imageAssetRef ? 35 : 0) - (record.skillTree.length < 6 ? 15 : 0)
  );

  return {
    score,
    duplicateRisk: dup.risk,
    styleCompliance: Boolean(record.visualDescription && record.weapon && record.element),
    issues,
    inspectorNotes:
      issues.length === 0
        ? 'Approved: Unique identity, 6-branch skills verified, and artwork registered cleanly.'
        : issues.join(' '),
    checkedAt: new Date().toISOString(),
  };
}

export function computeFactoryMetrics(records: CharacterRecord[]): FactoryMetrics {
  const baseRoster = records.filter((r) => r.isCoreRoster);
  const imagesGenerated = records.filter((r) => r.generationStatus === 'generated' && Boolean(r.imageAssetRef)).length;
  const imagesSaved = records.reduce(
    (sum, r) => sum + (r.imageAssetRef ? Math.max(1, Object.keys(r.variantAssets ?? {}).length) : 0),
    0
  );
  const charactersApproved = records.filter((r) => r.approvalStatus === 'approved').length;
  const charactersIntegrated = records.filter((r) => r.integratedInGame).length;
  const failedGenerations = records.filter((r) => r.generationStatus === 'failed').length;
  const remainingWork = baseRoster.filter((r) => r.generationStatus !== 'generated').length;

  return {
    totalRosterTarget: baseRoster.length,
    imagesGenerated,
    imagesSaved,
    charactersRegistered: records.length,
    charactersApproved,
    charactersIntegrated,
    failedGenerations,
    remainingWork,
  };
}

export function selectNextBatch(records: CharacterRecord[], batchSize = 4): CharacterRecord[] {
  const safeBatch = Math.max(1, Math.min(4, batchSize));
  return records
    .filter((r) => r.generationStatus === 'queued' && r.approvalStatus !== 'approved')
    .slice(0, safeBatch);
}
