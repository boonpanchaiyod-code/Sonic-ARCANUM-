import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyExpAndLevelUp,
  calculateDamage,
  calculateRankAndScore,
  calculateStageStars,
  canEnterStage,
  checkAttackHit,
  computeFourWayDashVector,
  computeHeroStats,
  createEnemyFromKind,
  evaluateBossPhase,
  getExpRequiredForLevel,
  normalizeSaveData,
  stepEnemyAI,
  tryUpgradeWeapon,
} from './rules';
import { DEFAULT_SAVE_DATA, HERO_CLASSES } from './data';

test('all three hero classes provide 5 active combat skills', () => {
  assert.equal(HERO_CLASSES.swordsman.skills.length, 5);
  assert.equal(HERO_CLASSES.archer.skills.length, 5);
  assert.equal(HERO_CLASSES.mage.skills.length, 5);
});

test('damage calculation applies skill multiplier, defense mitigation, combo, and crit', () => {
  const normalHit = calculateDamage({
    attackerAtk: 30,
    defenderDef: 10,
    skillMultiplier: 1.0,
    comboCount: 0,
    isCrit: false,
  });
  assert.equal(normalHit, 26);

  const critComboHit = calculateDamage({
    attackerAtk: 30,
    defenderDef: 10,
    skillMultiplier: 2.0,
    comboCount: 20,
    isCrit: true,
  });
  assert.equal(critComboHit, 109);
});

test('EXP and level-up progression carries overflow EXP and computes stat deltas', () => {
  const reqLv1 = getExpRequiredForLevel(1);
  assert.equal(reqLv1, 100);

  const res = applyExpAndLevelUp({
    classId: 'swordsman',
    currentLevel: 1,
    currentExp: 40,
    gainedExp: 100,
  });
  assert.equal(res.newLevel, 2);
  assert.equal(res.newExp, 40);
  assert.ok(res.levelUpResult !== null);
  assert.equal(res.levelUpResult?.oldLevel, 1);
  assert.equal(res.levelUpResult?.newLevel, 2);
  assert.equal(res.levelUpResult?.statDeltas.hp, 24);
  assert.equal(res.levelUpResult?.statDeltas.atk, 5);
});

test('stage star ratings evaluate victory, HP > 50%, and time target accurately', () => {
  const threeStars = calculateStageStars({
    victory: true,
    hpRemainingPct: 80,
    clearTimeSec: 60,
    targetTimeSec: 95,
  });
  assert.equal(threeStars.stars, 3);

  const twoStars = calculateStageStars({
    victory: true,
    hpRemainingPct: 45,
    clearTimeSec: 70,
    targetTimeSec: 95,
  });
  assert.equal(twoStars.stars, 2);
  assert.equal(twoStars.objectives.hpAboveHalf, false);

  const zeroStars = calculateStageStars({
    victory: false,
    hpRemainingPct: 0,
    clearTimeSec: 40,
    targetTimeSec: 95,
  });
  assert.equal(zeroStars.stars, 0);
});

test('rank and score calculator produces accurate S/A/B/C/D grades', () => {
  const sRank = calculateRankAndScore({
    victory: true,
    hpRemainingPct: 95,
    clearTimeSec: 50,
    targetTimeSec: 95,
    maxCombo: 15,
  });
  assert.equal(sRank.rank, 'S');
  assert.ok(sRank.score >= 90);

  const dRank = calculateRankAndScore({
    victory: false,
    hpRemainingPct: 0,
    clearTimeSec: 40,
    targetTimeSec: 95,
    maxCombo: 3,
  });
  assert.equal(dRank.rank, 'D');
});

test('four-way dash vector resolves forward, backward, left, and right directions', () => {
  assert.equal(computeFourWayDashVector(0, 1).direction, 'forward');
  assert.equal(computeFourWayDashVector(0, -1).direction, 'backward');
  assert.equal(computeFourWayDashVector(-1, 0).direction, 'left');
  assert.equal(computeFourWayDashVector(1, 0).direction, 'right');
  assert.equal(computeFourWayDashVector(0, 0).direction, 'forward');
});

test('stage locking and weapon enhancement guardrails enforce progression limits', () => {
  assert.equal(canEnterStage(0, 0), true);
  assert.equal(canEnterStage(1, 0), false);
  assert.equal(canEnterStage(1, 1), true);

  const upgraded = tryUpgradeWeapon({
    ...DEFAULT_SAVE_DATA,
    gold: 500,
    crystals: 3,
    weaponLevel: 0,
  });
  assert.equal(upgraded.success, true);
  assert.equal(upgraded.updated.weaponLevel, 1);
  assert.equal(upgraded.updated.gold, 250);
  assert.equal(upgraded.updated.crystals, 2);

  const failed = tryUpgradeWeapon({
    ...DEFAULT_SAVE_DATA,
    gold: 50,
    crystals: 0,
    weaponLevel: 2,
  });
  assert.equal(failed.success, false);
});

test('computeHeroStats scales with level and weapon level', () => {
  const lv1 = computeHeroStats('mage', 1, 0);
  const lv3Wpn2 = computeHeroStats('mage', 3, 2);
  assert.equal(lv3Wpn2.hp, lv1.hp + 16 * 2 + 2 * 10);
  assert.equal(lv3Wpn2.atk, lv1.atk + 7 * 2 + 2 * 5);
});

test('enemy AI transitions from advance to telegraph to attack cleanly across archetypes', () => {
  const wisp = createEnemyFromKind('wisp', 'e1', 0, 1, 'normal', 0);
  wisp.stateTimer = 0.05;
  const r1 = stepEnemyAI(wisp, 0, 0.1, 0, 3);
  assert.equal(wisp.aiState, 'telegraph');
  assert.equal(r1.spawnRangedProjectile, false);

  stepEnemyAI(wisp, 0, wisp.telegraphDuration + 0.05, 1, 3);
  assert.equal(wisp.aiState, 'attack');
  const r2 = stepEnemyAI(wisp, 0, 0.2, 1, 3);
  assert.equal(wisp.aiState, 'recover');
  assert.equal(r2.spawnRangedProjectile, true);
});

test('MF_BOSS_001 boss triggers Phase 2 and Enrage transitions once per threshold', () => {
  const boss = createEnemyFromKind('treant_boss', 'boss-1', 0, 1, 'normal', 2);
  assert.equal(boss.bossPhase, 'phase1');

  boss.hp = Math.round(boss.maxHp * 0.48);
  const p2First = evaluateBossPhase(boss);
  assert.equal(p2First.phase, 'phase2');
  assert.equal(p2First.justEnteredPhase2, true);

  const p2Repeat = evaluateBossPhase(boss);
  assert.equal(p2Repeat.justEnteredPhase2, false);

  boss.hp = Math.round(boss.maxHp * 0.18);
  const enrageFirst = evaluateBossPhase(boss);
  assert.equal(enrageFirst.phase, 'enrage');
  assert.equal(enrageFirst.justEnteredEnrage, true);
});

test('checkAttackHit validates lateral AoE and depth reach around playerZ', () => {
  assert.equal(
    checkAttackHit({ playerX: 0, playerZ: 0.2, enemyX: 0.25, enemyZ: 0.45, aoeRadius: 0.4, maxDepthReach: 0.5 }),
    true
  );
  assert.equal(
    checkAttackHit({ playerX: 0, playerZ: 0.2, enemyX: 0.7, enemyZ: 0.45, aoeRadius: 0.4, maxDepthReach: 0.5 }),
    false
  );
});

test('normalizeSaveData handles malformed inputs safely', () => {
  const clean = normalizeSaveData({ level: -5, heroClass: 'unknown', unlockedStageIndex: 99 });
  assert.equal(clean.level, 1);
  assert.equal(clean.heroClass, 'swordsman');
  assert.equal(clean.unlockedStageIndex, 2);
});
