import { ENEMY_CONFIGS, HERO_CLASSES, STAGES } from './data';
import type {
  BossAttackPattern,
  BossPhase,
  EnemyEntity,
  EnemyKind,
  HeroClassId,
  HeroStats,
  LevelUpResult,
  QuestProgress,
  RankGrade,
  SaveData,
  StageDifficulty,
} from './types';

export function getExpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 75;
}

export function computeHeroStats(
  classId: HeroClassId,
  level: number,
  weaponLevel: number
): HeroStats {
  const def = HERO_CLASSES[classId];
  const lvOffset = Math.max(0, level - 1);
  const wpnBonus = Math.max(0, weaponLevel);
  return {
    hp: def.baseStats.hp + lvOffset * def.growthPerLevel.hp + wpnBonus * 10,
    mp: def.baseStats.mp + lvOffset * def.growthPerLevel.mp,
    atk: def.baseStats.atk + lvOffset * def.growthPerLevel.atk + wpnBonus * 5,
    def: def.baseStats.def + lvOffset * def.growthPerLevel.def + wpnBonus * 2,
    spd: def.baseStats.spd + lvOffset * def.growthPerLevel.spd,
  };
}

export function calculateDamage(params: {
  attackerAtk: number;
  defenderDef: number;
  skillMultiplier: number;
  comboCount: number;
  isCrit: boolean;
}): number {
  const raw = params.attackerAtk * params.skillMultiplier;
  const mitigated = Math.max(raw * 0.35, raw - params.defenderDef * 0.42);
  const comboFactor = 1 + Math.min(params.comboCount, 30) * 0.015;
  const critFactor = params.isCrit ? 1.5 : 1.0;
  return Math.max(1, Math.round(mitigated * comboFactor * critFactor));
}

export function applyExpAndLevelUp(params: {
  classId: HeroClassId;
  currentLevel: number;
  currentExp: number;
  gainedExp: number;
}): {
  newLevel: number;
  newExp: number;
  levelUpResult: LevelUpResult | null;
} {
  let level = Math.max(1, params.currentLevel);
  let exp = Math.max(0, params.currentExp) + Math.max(0, params.gainedExp);
  const oldLevel = level;
  const growth = HERO_CLASSES[params.classId].growthPerLevel;

  while (exp >= getExpRequiredForLevel(level)) {
    exp -= getExpRequiredForLevel(level);
    level += 1;
  }

  const levelsGained = level - oldLevel;
  if (levelsGained <= 0) {
    return { newLevel: level, newExp: exp, levelUpResult: null };
  }

  return {
    newLevel: level,
    newExp: exp,
    levelUpResult: {
      oldLevel,
      newLevel: level,
      statDeltas: {
        hp: growth.hp * levelsGained,
        mp: growth.mp * levelsGained,
        atk: growth.atk * levelsGained,
        def: growth.def * levelsGained,
        spd: growth.spd * levelsGained,
      },
    },
  };
}

export function calculateStageStars(params: {
  victory: boolean;
  hpRemainingPct: number;
  clearTimeSec: number;
  targetTimeSec: number;
}): {
  stars: number;
  objectives: { cleared: boolean; hpAboveHalf: boolean; withinTime: boolean };
} {
  if (!params.victory) {
    return {
      stars: 0,
      objectives: { cleared: false, hpAboveHalf: false, withinTime: false },
    };
  }
  const cleared = true;
  const hpAboveHalf = params.hpRemainingPct >= 50;
  const withinTime = params.clearTimeSec <= params.targetTimeSec;
  const stars = 1 + (hpAboveHalf ? 1 : 0) + (withinTime ? 1 : 0);
  return {
    stars,
    objectives: { cleared, hpAboveHalf, withinTime },
  };
}

export function calculateRankAndScore(params: {
  victory: boolean;
  hpRemainingPct: number;
  clearTimeSec: number;
  targetTimeSec: number;
  maxCombo: number;
}): { score: number; rank: RankGrade } {
  if (!params.victory) {
    const partial = Math.min(39, Math.round(params.maxCombo * 1.2 + params.hpRemainingPct * 0.2));
    return { score: Math.max(0, partial), rank: 'D' };
  }

  const hpPts = Math.min(40, Math.round((Math.max(0, params.hpRemainingPct) / 100) * 40));
  const timeRatio =
    params.targetTimeSec > 0 ? params.clearTimeSec / params.targetTimeSec : 1;
  const timePts =
    timeRatio <= 0.75
      ? 40
      : timeRatio <= 1.0
        ? Math.round(30 + (1.0 - timeRatio) * 40)
        : Math.max(10, Math.round(30 - (timeRatio - 1.0) * 20));
  const comboPts = Math.min(20, Math.round(params.maxCombo * 1.4));
  const score = Math.max(40, Math.min(100, hpPts + timePts + comboPts));

  const rank: RankGrade =
    score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 60 ? 'B' : score >= 45 ? 'C' : 'D';
  return { score, rank };
}

export function computeFourWayDashVector(
  inputX: number,
  inputZ: number,
  dashSpeed = 2.6
): { vx: number; vz: number; direction: 'forward' | 'backward' | 'left' | 'right' } {
  const ax = Math.abs(inputX);
  const az = Math.abs(inputZ);
  if (ax < 0.15 && az < 0.15) {
    // Default quick forward surge if no direction held
    return { vx: 0, vz: dashSpeed, direction: 'forward' };
  }
  if (ax >= az) {
    return inputX < 0
      ? { vx: -dashSpeed, vz: 0, direction: 'left' }
      : { vx: dashSpeed, vz: 0, direction: 'right' };
  }
  return inputZ >= 0
    ? { vx: 0, vz: dashSpeed, direction: 'forward' }
    : { vx: 0, vz: -dashSpeed, direction: 'backward' };
}

export function canEnterStage(stageIndex: number, unlockedStageIndex: number): boolean {
  return stageIndex >= 0 && stageIndex <= unlockedStageIndex;
}

export function getWeaponUpgradeCost(currentWeaponLevel: number): {
  gold: number;
  crystals: number;
  maxed: boolean;
} {
  if (currentWeaponLevel >= 10) {
    return { gold: 0, crystals: 0, maxed: true };
  }
  return {
    gold: 250 + currentWeaponLevel * 200,
    crystals: 1 + Math.floor(currentWeaponLevel / 2),
    maxed: false,
  };
}

export function tryUpgradeWeapon(save: SaveData): {
  updated: SaveData;
  success: boolean;
  reason?: string;
} {
  const cost = getWeaponUpgradeCost(save.weaponLevel);
  if (cost.maxed) {
    return { updated: save, success: false, reason: 'Weapon is already at max level (+10).' };
  }
  if (save.gold < cost.gold || save.crystals < cost.crystals) {
    return { updated: save, success: false, reason: 'Not enough Gold or Arcane Shards.' };
  }
  return {
    updated: {
      ...save,
      gold: save.gold - cost.gold,
      crystals: save.crystals - cost.crystals,
      weaponLevel: save.weaponLevel + 1,
    },
    success: true,
  };
}

export function createEnemyFromKind(
  kind: EnemyKind,
  uid: string,
  indexInWave: number,
  totalInWave: number,
  difficulty: StageDifficulty,
  stageIndex: number
): EnemyEntity {
  const cfg = ENEMY_CONFIGS[kind];
  const diffScale = difficulty === 'hard' ? 1.45 : 1.0;
  const stageScale = 1 + stageIndex * 0.22;
  const spread = totalInWave <= 1 ? 0 : (indexInWave / (totalInWave - 1)) * 1.3 - 0.65;
  const startZ = cfg.archetype === 'boss' ? 0.78 : 0.78 + (indexInWave % 2) * 0.14;

  const hp = Math.round(cfg.hp * diffScale * stageScale);
  const atk = Math.round(cfg.atk * (difficulty === 'hard' ? 1.3 : 1.0) * (1 + stageIndex * 0.15));

  return {
    uid,
    kind,
    name: cfg.name,
    archetype: cfg.archetype,
    x: spread,
    z: startZ,
    yOffset: 0,
    hp,
    maxHp: hp,
    atk,
    speed: cfg.speed,
    aiState: 'advance',
    stateTimer: 0.6 + (indexInWave % 3) * 0.35,
    telegraphDuration: cfg.telegraphDuration,
    hitFlashTimer: 0,
    strafeDir: indexInWave % 2 === 0 ? 1 : -1,
    koTimer: 0,
    scale: cfg.scale,
    bossPhase: cfg.archetype === 'boss' ? 'phase1' : undefined,
    bossPattern: cfg.archetype === 'boss' ? 'root_strike' : undefined,
    phase2Triggered: false,
    enrageTriggered: false,
    summonCount: 0,
  };
}

export function evaluateBossPhase(enemy: EnemyEntity): {
  phase: BossPhase;
  justEnteredPhase2: boolean;
  justEnteredEnrage: boolean;
} {
  if (enemy.archetype !== 'boss' || enemy.maxHp <= 0) {
    return { phase: 'phase1', justEnteredPhase2: false, justEnteredEnrage: false };
  }
  const hpRatio = enemy.hp / enemy.maxHp;
  let justEnteredPhase2 = false;
  let justEnteredEnrage = false;

  if (hpRatio <= 0.2) {
    if (!enemy.enrageTriggered) {
      enemy.enrageTriggered = true;
      justEnteredEnrage = true;
    }
    if (!enemy.phase2Triggered) {
      enemy.phase2Triggered = true;
    }
    enemy.bossPhase = 'enrage';
  } else if (hpRatio <= 0.5) {
    if (!enemy.phase2Triggered) {
      enemy.phase2Triggered = true;
      justEnteredPhase2 = true;
    }
    enemy.bossPhase = 'phase2';
  } else {
    enemy.bossPhase = 'phase1';
  }

  return {
    phase: enemy.bossPhase,
    justEnteredPhase2,
    justEnteredEnrage,
  };
}

export function selectBossAttackPattern(
  enemy: EnemyEntity,
  distZ: number,
  activeNonBossEnemies: number
): BossAttackPattern {
  const phase = enemy.bossPhase ?? 'phase1';
  const cycle = (enemy.summonCount ?? 0) + Math.round(enemy.hp);

  if (phase === 'enrage') {
    if (activeNonBossEnemies < 2 && (enemy.summonCount ?? 0) < 2) {
      return 'summon_minions';
    }
    return distZ <= 0.36 ? 'ground_slam' : cycle % 2 === 0 ? 'vine_sweep' : 'root_strike';
  }

  if (phase === 'phase2') {
    if (activeNonBossEnemies < 1 && (enemy.summonCount ?? 0) < 1) {
      return 'summon_minions';
    }
    return distZ <= 0.34 ? 'ground_slam' : 'vine_sweep';
  }

  return distZ <= 0.32 ? 'ground_slam' : 'root_strike';
}

export interface EnemyStepResult {
  meleeHitDamage: number;
  spawnRangedProjectile: boolean;
  summonMinionsCount: number;
  bossPatternExecuted?: BossAttackPattern;
  phaseTransition?: BossPhase;
}

/**
 * Pure simulation step for enemy AI with distinct archetype policies
 * (swarmer, kiter, charger, boss) and attack token throttling.
 */
export function stepEnemyAI(
  enemy: EnemyEntity,
  playerX: number,
  dt: number,
  activeAttackers: number,
  maxConcurrentAttackers: number,
  playerZ = 0.14,
  activeNonBossEnemies = 0
): EnemyStepResult {
  if (enemy.hitFlashTimer > 0) {
    enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
  }

  if (enemy.aiState === 'ko') {
    enemy.koTimer += dt;
    return { meleeHitDamage: 0, spawnRangedProjectile: false, summonMinionsCount: 0 };
  }

  let phaseTransition: BossPhase | undefined;
  if (enemy.archetype === 'boss') {
    const phaseState = evaluateBossPhase(enemy);
    if (phaseState.justEnteredEnrage) phaseTransition = 'enrage';
    else if (phaseState.justEnteredPhase2) phaseTransition = 'phase2';
  }

  const dxToPlayer = playerX - enemy.x;
  const absDx = Math.abs(dxToPlayer);
  const distZ = Math.abs(enemy.z - playerZ);

  if (enemy.aiState === 'advance') {
    enemy.stateTimer -= dt;

    if (enemy.archetype === 'swarmer') {
      const targetZ = Math.min(0.92, playerZ + 0.08);
      if (enemy.z > targetZ) {
        enemy.z = Math.max(targetZ, enemy.z - enemy.speed * dt);
      } else if (enemy.z < targetZ - 0.06) {
        enemy.z = Math.min(targetZ, enemy.z + enemy.speed * 0.7 * dt);
      }
      enemy.x += Math.sign(dxToPlayer) * Math.min(absDx, enemy.speed * 0.65 * dt);
      if (distZ <= 0.22 && enemy.stateTimer <= 0 && activeAttackers < maxConcurrentAttackers) {
        enemy.aiState = 'telegraph';
        enemy.stateTimer = enemy.telegraphDuration;
      }
    } else if (enemy.archetype === 'kiter') {
      const preferredZ = Math.min(0.95, playerZ + 0.44);
      if (enemy.z > preferredZ + 0.05) {
        enemy.z -= enemy.speed * 0.7 * dt;
      } else if (enemy.z < preferredZ - 0.08) {
        enemy.z += enemy.speed * 0.55 * dt;
      }
      enemy.x += enemy.strafeDir * enemy.speed * 0.8 * dt;
      if (enemy.x > 0.92) enemy.strafeDir = -1;
      if (enemy.x < -0.92) enemy.strafeDir = 1;

      if (enemy.stateTimer <= 0 && activeAttackers < maxConcurrentAttackers) {
        enemy.aiState = 'telegraph';
        enemy.stateTimer = enemy.telegraphDuration;
      }
    } else if (enemy.archetype === 'charger') {
      const targetZ = Math.min(0.92, playerZ + 0.1);
      if (enemy.z > targetZ) {
        enemy.z = Math.max(targetZ, enemy.z - enemy.speed * dt);
      } else if (enemy.z < targetZ - 0.06) {
        enemy.z = Math.min(targetZ, enemy.z + enemy.speed * 0.6 * dt);
      }
      enemy.x += Math.sign(dxToPlayer) * Math.min(absDx, enemy.speed * 0.55 * dt);
      if (distZ <= 0.3 && enemy.stateTimer <= 0 && activeAttackers < maxConcurrentAttackers) {
        enemy.aiState = 'telegraph';
        enemy.stateTimer = enemy.telegraphDuration;
      }
    } else {
      // Boss: stalks smoothly and locks onto a telegraphed boss pattern
      const phaseSpeedBoost =
        enemy.bossPhase === 'enrage' ? 1.45 : enemy.bossPhase === 'phase2' ? 1.2 : 1.0;
      const targetZ = Math.min(0.88, playerZ + 0.28);
      if (enemy.z > targetZ) {
        enemy.z = Math.max(targetZ, enemy.z - enemy.speed * phaseSpeedBoost * dt);
      } else if (enemy.z < targetZ - 0.08) {
        enemy.z = Math.min(targetZ, enemy.z + enemy.speed * 0.5 * dt);
      }
      enemy.x += Math.sign(dxToPlayer) * Math.min(absDx, enemy.speed * 0.5 * phaseSpeedBoost * dt);
      if (enemy.stateTimer <= 0) {
        enemy.bossPattern = selectBossAttackPattern(enemy, distZ, activeNonBossEnemies);
        enemy.aiState = 'telegraph';
        enemy.stateTimer =
          enemy.telegraphDuration *
          (enemy.bossPhase === 'enrage' ? 0.72 : enemy.bossPhase === 'phase2' ? 0.85 : 1.0);
      }
    }
    return {
      meleeHitDamage: 0,
      spawnRangedProjectile: false,
      summonMinionsCount: 0,
      phaseTransition,
    };
  }

  if (enemy.aiState === 'telegraph') {
    enemy.stateTimer -= dt;
    if (enemy.stateTimer <= 0) {
      enemy.aiState = 'attack';
      enemy.stateTimer = 0.16;
    }
    return {
      meleeHitDamage: 0,
      spawnRangedProjectile: false,
      summonMinionsCount: 0,
      phaseTransition,
    };
  }

  if (enemy.aiState === 'attack') {
    enemy.stateTimer -= dt;
    if (enemy.stateTimer <= 0) {
      enemy.aiState = 'recover';
      const enrageRecover = enemy.bossPhase === 'enrage' ? 0.9 : 1.25;
      enemy.stateTimer = enemy.archetype === 'boss' ? enrageRecover : 1.05;

      if (enemy.archetype === 'kiter') {
        return {
          meleeHitDamage: 0,
          spawnRangedProjectile: true,
          summonMinionsCount: 0,
          phaseTransition,
        };
      }
      if (enemy.archetype === 'boss') {
        const pattern = enemy.bossPattern ?? 'root_strike';
        const enrageMult = enemy.bossPhase === 'enrage' ? 1.25 : 1.0;
        if (pattern === 'summon_minions') {
          enemy.summonCount = (enemy.summonCount ?? 0) + 1;
          return {
            meleeHitDamage: 0,
            spawnRangedProjectile: false,
            summonMinionsCount: 2,
            bossPatternExecuted: pattern,
            phaseTransition,
          };
        }
        if (pattern === 'ground_slam') {
          const hit = distZ <= 0.42 && absDx <= 0.72;
          return {
            meleeHitDamage: hit ? Math.round(enemy.atk * 1.2 * enrageMult) : 0,
            spawnRangedProjectile: true,
            summonMinionsCount: 0,
            bossPatternExecuted: pattern,
            phaseTransition,
          };
        }
        if (pattern === 'vine_sweep') {
          const hit = distZ <= 0.5 && absDx <= 0.88;
          return {
            meleeHitDamage: hit ? Math.round(enemy.atk * enrageMult) : 0,
            spawnRangedProjectile: true,
            summonMinionsCount: 0,
            bossPatternExecuted: pattern,
            phaseTransition,
          };
        }
        // root_strike
        const closeEnough = distZ <= 0.36 && absDx <= 0.55;
        return {
          meleeHitDamage: closeEnough ? Math.round(enemy.atk * enrageMult) : 0,
          spawnRangedProjectile: true,
          summonMinionsCount: 0,
          bossPatternExecuted: pattern,
          phaseTransition,
        };
      }
      // Swarmer / Charger melee strike
      const inStrikeCone = distZ <= 0.32 && absDx <= 0.54;
      return {
        meleeHitDamage: inStrikeCone ? enemy.atk : 0,
        spawnRangedProjectile: false,
        summonMinionsCount: 0,
        phaseTransition,
      };
    }
    return {
      meleeHitDamage: 0,
      spawnRangedProjectile: false,
      summonMinionsCount: 0,
      phaseTransition,
    };
  }

  // recover
  enemy.stateTimer -= dt;
  if (enemy.stateTimer <= 0) {
    enemy.aiState = 'advance';
    enemy.stateTimer = enemy.archetype === 'kiter' ? 1.1 : 0.85;
  }
  return {
    meleeHitDamage: 0,
    spawnRangedProjectile: false,
    summonMinionsCount: 0,
    phaseTransition,
  };
}

export function checkAttackHit(params: {
  playerX: number;
  playerZ?: number;
  enemyX: number;
  enemyZ: number;
  aoeRadius: number;
  maxDepthReach: number;
}): boolean {
  const pz = params.playerZ ?? 0.14;
  const dx = Math.abs(params.enemyX - params.playerX);
  const dz = Math.abs(params.enemyZ - pz);
  return dx <= params.aoeRadius && dz <= params.maxDepthReach;
}

export function getQuestsStatus(save: SaveData): QuestProgress[] {
  return [
    {
      id: 'q-first-blood',
      title: 'Purge 10 Forest Monsters',
      target: 10,
      current: Math.min(10, save.totalKills),
      rewardGold: 400,
      claimed: save.claimedQuests.includes('q-first-blood'),
    },
    {
      id: 'q-forest-clear',
      title: 'Clear Mushroom Forest Stage 01',
      target: 1,
      current: (save.stageStars[STAGES[0].id] ?? 0) > 0 ? 1 : 0,
      rewardGold: 500,
      claimed: save.claimedQuests.includes('q-forest-clear'),
    },
    {
      id: 'q-forge-blade',
      title: 'Enhance Weapon to +2',
      target: 2,
      current: Math.min(2, save.weaponLevel),
      rewardGold: 650,
      claimed: save.claimedQuests.includes('q-forge-blade'),
    },
  ];
}

export function normalizeSaveData(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return {
      hasStarted: false,
      origin: 'male',
      heroClass: 'swordsman',
      level: 1,
      exp: 0,
      gold: 500,
      crystals: 3,
      weaponLevel: 0,
      potions: 2,
      unlockedStageIndex: 0,
      stageStars: {},
      stageRanks: {},
      bestTimes: {},
      totalKills: 0,
      totalClears: 0,
      claimedQuests: [],
      claimedRunTokens: [],
      settings: { soundEnabled: true, screenShake: true, reducedEffects: false },
    };
  }
  const obj = raw as Partial<SaveData>;
  return {
    hasStarted: Boolean(obj.hasStarted),
    origin: obj.origin === 'female' ? 'female' : 'male',
    heroClass:
      obj.heroClass === 'archer' || obj.heroClass === 'mage' ? obj.heroClass : 'swordsman',
    activeFactoryHeroId:
      typeof obj.activeFactoryHeroId === 'string' && obj.activeFactoryHeroId.trim().length > 0
        ? obj.activeFactoryHeroId
        : null,
    level: Math.max(1, Math.floor(Number(obj.level) || 1)),
    exp: Math.max(0, Math.floor(Number(obj.exp) || 0)),
    gold: Math.max(0, Math.floor(Number(obj.gold) || 0)),
    crystals: Math.max(0, Math.floor(Number(obj.crystals) || 0)),
    weaponLevel: Math.max(0, Math.min(10, Math.floor(Number(obj.weaponLevel) || 0))),
    potions: Math.max(0, Math.floor(Number(obj.potions) || 0)),
    unlockedStageIndex: Math.max(
      0,
      Math.min(STAGES.length - 1, Math.floor(Number(obj.unlockedStageIndex) || 0))
    ),
    stageStars: obj.stageStars && typeof obj.stageStars === 'object' ? obj.stageStars : {},
    stageRanks: obj.stageRanks && typeof obj.stageRanks === 'object' ? obj.stageRanks : {},
    bestTimes: obj.bestTimes && typeof obj.bestTimes === 'object' ? obj.bestTimes : {},
    totalKills: Math.max(0, Math.floor(Number(obj.totalKills) || 0)),
    totalClears: Math.max(0, Math.floor(Number(obj.totalClears) || 0)),
    claimedQuests: Array.isArray(obj.claimedQuests) ? obj.claimedQuests : [],
    claimedRunTokens: Array.isArray(obj.claimedRunTokens) ? obj.claimedRunTokens.slice(-30) : [],
    settings: {
      soundEnabled: obj.settings?.soundEnabled ?? true,
      screenShake: obj.settings?.screenShake ?? true,
      reducedEffects: obj.settings?.reducedEffects ?? false,
    },
  };
}
