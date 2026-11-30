export type OriginVerse = 'male' | 'female';
export type HeroClassId = 'swordsman' | 'archer' | 'mage';
export type StageDifficulty = 'normal' | 'hard';
export type RankGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export type GameScreen =
  | 'STARTUP'
  | 'TITLE'
  | 'CHARACTER_SELECT'
  | 'CHARACTER_PROFILE'
  | 'LOBBY'
  | 'WORLD_MAP'
  | 'DUNGEON_SELECT'
  | 'LOADING'
  | 'BATTLE'
  | 'CHARACTER_FACTORY';

export type BattlePhase =
  | 'PLAYING'
  | 'PAUSED'
  | 'CUTSCENE'
  | 'VICTORY'
  | 'DEFEAT';

export type SkillSlot = 'basic' | 'skill1' | 'skill2' | 'skill3' | 'ultimate';

export type BossPhase = 'phase1' | 'phase2' | 'enrage';
export type BossAttackPattern =
  | 'root_strike'
  | 'vine_sweep'
  | 'ground_slam'
  | 'summon_minions';

export interface HeroStats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface SkillDefinition {
  id: string;
  slot: SkillSlot;
  name: string;
  hotkey: string;
  mpCost: number;
  cooldownSec: number;
  powerMultiplier: number;
  aoeRadius: number;
  description: string;
  accentHex: string;
  kind?: 'melee' | 'ranged' | 'dash_attack' | 'whirlwind' | 'backstep' | 'shield' | 'wave' | 'ultimate';
}

export interface HeroClassDefinition {
  id: HeroClassId;
  title: string;
  subtitle: string;
  weaponName: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  names: Record<OriginVerse, string>;
  baseStats: HeroStats;
  growthPerLevel: HeroStats;
  skills: SkillDefinition[];
  keyFeatures: string[];
}

export type EnemyArchetype = 'swarmer' | 'kiter' | 'charger' | 'boss';

export type EnemyKind =
  | 'slime'
  | 'mushroom'
  | 'goblin'
  | 'wisp'
  | 'golem'
  | 'treant_boss'
  | 'sentinel_boss'
  | 'dragon_boss';

export interface StageWave {
  label?: string;
  enemies: Array<{
    kind: EnemyKind;
    count: number;
  }>;
  isBossWave?: boolean;
  hasPortalAfter?: boolean;
}

export interface RegionDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  unlocked: boolean;
  recommendedRange: string;
  accentHex: string;
  mapPosition: { xPercent: number; yPercent: number };
}

export interface StageDefinition {
  id: string;
  regionId: string;
  code: string;
  name: string;
  chapter: string;
  environment: 'forest' | 'ruins' | 'citadel';
  recommendedLevel: number;
  targetTimeSec: number;
  description: string;
  bossName: string;
  bossId?: string;
  rewards: {
    exp: number;
    gold: number;
    crystals: number;
  };
  waves: StageWave[];
  mapPosition: { xPercent: number; yPercent: number };
}

export interface EnemyEntity {
  uid: string;
  kind: EnemyKind;
  name: string;
  archetype: EnemyArchetype;
  /** Arena lateral position: -1.1 (left) to +1.1 (right) */
  x: number;
  /** Depth distance in arena: 0.12 (near player start) to 1.0 (far glade) */
  z: number;
  /** Vertical bounce / float offset */
  yOffset: number;
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  aiState: 'advance' | 'telegraph' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  telegraphDuration: number;
  hitFlashTimer: number;
  strafeDir: number;
  koTimer: number;
  scale: number;
  bossPhase?: BossPhase;
  bossPattern?: BossAttackPattern;
  phase2Triggered?: boolean;
  enrageTriggered?: boolean;
  summonCount?: number;
}

export interface ProjectileEntity {
  uid: string;
  fromPlayer: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  color: string;
  radius: number;
  isCrit: boolean;
}

export interface RunSummary {
  runToken: string;
  stageId: string;
  stageCode: string;
  stageName: string;
  difficulty: StageDifficulty;
  victory: boolean;
  clearTimeSec: number;
  hpRemainingPct: number;
  damageTakenPct: number;
  maxCombo: number;
  totalDamage: number;
  enemiesDefeated: number;
  score: number;
  rank: RankGrade;
  stars: number;
  objectives: {
    cleared: boolean;
    hpAboveHalf: boolean;
    withinTime: boolean;
  };
  rewards: {
    exp: number;
    gold: number;
    crystals: number;
  };
  levelUpResult: LevelUpResult | null;
}

export interface LevelUpResult {
  oldLevel: number;
  newLevel: number;
  statDeltas: HeroStats;
}

export interface QuestProgress {
  id: string;
  title: string;
  target: number;
  current: number;
  rewardGold: number;
  claimed: boolean;
}

export interface SaveData {
  hasStarted: boolean;
  origin: OriginVerse;
  heroClass: HeroClassId;
  activeFactoryHeroId?: string | null;
  level: number;
  exp: number;
  gold: number;
  crystals: number;
  weaponLevel: number;
  potions: number;
  unlockedStageIndex: number;
  stageStars: Record<string, number>;
  stageRanks: Record<string, RankGrade>;
  bestTimes: Record<string, number>;
  totalKills: number;
  totalClears: number;
  claimedQuests: string[];
  claimedRunTokens: string[];
  settings: {
    soundEnabled: boolean;
    screenShake: boolean;
    reducedEffects: boolean;
  };
}
