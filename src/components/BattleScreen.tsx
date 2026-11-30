import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  Map as MapIcon,
  Home,
  Heart,
  Sparkles,
  Shield,
} from 'lucide-react';
import { HERO_CLASSES, STAGES } from '../game/data';
import {
  calculateDamage,
  calculateRankAndScore,
  calculateStageStars,
  checkAttackHit,
  computeFourWayDashVector,
  computeHeroStats,
  createEnemyFromKind,
  stepEnemyAI,
} from '../game/rules';
import { Battle3DController, type Weapon3DAnimState } from '../game/threeBattleScene';
import { scheduleAfterDraw } from '../game/threeTextures';
import { soundEngine } from '../game/audio';
import type {
  BattlePhase,
  BossAttackPattern,
  BossPhase,
  EnemyEntity,
  ProjectileEntity,
  RunSummary,
  SaveData,
  SkillDefinition,
  SkillSlot,
  StageDifficulty,
} from '../game/types';
import type { CharacterRecord } from '../factory/types';
import { HeroPortrait, SkillGlyph } from './HeroArt';

interface BattleScreenProps {
  save: SaveData;
  activeFactoryHero?: CharacterRecord | null;
  stageId: string;
  difficulty: StageDifficulty;
  onToggleSound: () => void;
  onCompleteRun: (summary: RunSummary) => RunSummary;
  onUsePotionSave: () => void;
  onNextStage: (nextStageId: string) => void;
  onReturnLobby: () => void;
  onReturnMap: () => void;
  onReturnTitle: () => void;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  waveIndex: number;
  totalWaves: number;
  waveLabel: string;
  combo: number;
  elapsedSec: number;
  potions: number;
  shieldTimer: number;
  portalActive: boolean;
  cooldowns: Record<SkillSlot | 'dash', number>;
  boss: {
    name: string;
    hp: number;
    maxHp: number;
    phase: BossPhase;
    pattern?: BossAttackPattern;
    isTelegraphing: boolean;
  } | null;
}

interface FloatingLabel {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

const PATTERN_LABELS: Record<BossAttackPattern, string> = {
  root_strike: 'Root Strike!',
  vine_sweep: 'Vine Sweep!',
  ground_slam: 'Ground Slam!',
  summon_minions: 'Summoning Spores!',
};

export function BattleScreen({
  save,
  activeFactoryHero,
  stageId,
  difficulty,
  onToggleSound,
  onCompleteRun,
  onUsePotionSave,
  onNextStage,
  onReturnLobby,
  onReturnMap,
  onReturnTitle,
}: BattleScreenProps) {
  const stageIndex = Math.max(
    0,
    STAGES.findIndex((s) => s.id === stageId)
  );
  const stage = STAGES[stageIndex] ?? STAGES[0];
  const heroDef = HERO_CLASSES[save.heroClass];
  const heroName = activeFactoryHero ? activeFactoryHero.name : heroDef.names[save.origin];
  const heroStats = computeHeroStats(save.heroClass, save.level, save.weaponLevel);

  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Battle3DController | null>(null);

  const [phase, setPhase] = useState<BattlePhase>('PLAYING');
  const phaseRef = useRef<BattlePhase>('PLAYING');
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [cutsceneSkill, setCutsceneSkill] = useState<SkillDefinition | null>(null);
  const [hurtVignette, setHurtVignette] = useState(false);
  const [floatingLabels, setFloatingLabels] = useState<FloatingLabel[]>([]);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    hp: heroStats.hp,
    maxHp: heroStats.hp,
    mp: heroStats.mp,
    maxMp: heroStats.mp,
    waveIndex: 1,
    totalWaves: stage.waves.length,
    waveLabel: stage.waves[0]?.label ?? 'Mushroom Trail',
    combo: 0,
    elapsedSec: 0,
    potions: save.potions,
    shieldTimer: 0,
    portalActive: false,
    cooldowns: { basic: 0, skill1: 0, skill2: 0, skill3: 0, ultimate: 0, dash: 0 },
    boss: null,
  }));

  const simRef = useRef({
    hp: heroStats.hp,
    maxHp: heroStats.hp,
    mp: heroStats.mp,
    maxMp: heroStats.mp,
    playerX: 0,
    playerZ: 0.14,
    invulnTimer: 0,
    shieldTimer: 0,
    dashCooldown: 0,
    dashVelX: 0,
    dashVelZ: 0,
    cooldowns: { basic: 0, skill1: 0, skill2: 0, skill3: 0, ultimate: 0 },
    waveIdx: 0,
    portalActive: false,
    enemies: [] as EnemyEntity[],
    projectiles: [] as ProjectileEntity[],
    labels: [] as FloatingLabel[],
    elapsedSec: 0,
    combo: 0,
    comboTimer: 0,
    maxCombo: 0,
    totalDamage: 0,
    damageTakenTotal: 0,
    enemiesDefeated: 0,
    potions: save.potions,
    runEnded: false,
    runToken: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cutsceneTimer: 0,
    cutsceneTotal: 2.0,
    pendingUltimateSkill: null as SkillDefinition | null,
    uidCounter: 1,
  });

  const animRef = useRef<Weapon3DAnimState>({
    swingTimer: 0,
    swingDuration: 0.25,
    activeSkillSlot: 'basic',
    walkDist: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirZ: 0,
    hurtFlash: 0,
    shieldActive: false,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const joyInputRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const joyKnobRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onCompleteRun,
    onUsePotionSave,
    onToggleSound,
  });
  callbacksRef.current = { onCompleteRun, onUsePotionSave, onToggleSound };

  const pushFloatingLabel = useCallback(
    (normX: number, normZ: number, text: string, color: string, scale = 1.0) => {
      const ctrl = controllerRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const proj = ctrl
        ? ctrl.projectWorldToScreen(normX, normZ, 1.85, w, h)
        : { sx: w * 0.5, sy: h * 0.45 };
      const sim = simRef.current;
      sim.labels.push({
        id: sim.uidCounter++,
        x: Math.max(58, Math.min(w - 68, proj.sx)),
        y: Math.max(76, Math.min(h - 96, proj.sy)),
        text,
        color,
        scale,
        life: 0,
        maxLife: 0.72,
      });
      if (sim.labels.length > 8) sim.labels.shift();
    },
    []
  );

  const spawnWave = useCallback(
    (waveIdx: number) => {
      const wave = stage.waves[waveIdx];
      if (!wave) return;
      const flatKinds = wave.enemies.flatMap((entry) =>
        Array.from({ length: entry.count }, () => entry.kind)
      );
      const sim = simRef.current;
      sim.portalActive = false;
      sim.enemies = flatKinds.map((kind, idx) =>
        createEnemyFromKind(
          kind,
          `w${waveIdx}-e${idx}-${sim.uidCounter++}`,
          idx,
          flatKinds.length,
          difficulty,
          stageIndex
        )
      );
    },
    [difficulty, stage.waves, stageIndex]
  );

  const enterNextPortalSection = useCallback(() => {
    const sim = simRef.current;
    if (!sim.portalActive || sim.runEnded) return;
    if (sim.waveIdx + 1 < stage.waves.length) {
      soundEngine.playMagic();
      sim.waveIdx += 1;
      sim.playerX = 0;
      sim.playerZ = 0.14;
      sim.projectiles = [];
      spawnWave(sim.waveIdx);
      pushFloatingLabel(0, 0.45, 'Entering Next Section!', '#38BDF8', 1.15);
    }
  }, [pushFloatingLabel, spawnWave, stage.waves.length]);

  const resetBattle = useCallback(() => {
    const freshStats = computeHeroStats(save.heroClass, save.level, save.weaponLevel);
    simRef.current = {
      hp: freshStats.hp,
      maxHp: freshStats.hp,
      mp: freshStats.mp,
      maxMp: freshStats.mp,
      playerX: 0,
      playerZ: 0.14,
      invulnTimer: 0,
      shieldTimer: 0,
      dashCooldown: 0,
      dashVelX: 0,
      dashVelZ: 0,
      cooldowns: { basic: 0, skill1: 0, skill2: 0, skill3: 0, ultimate: 0 },
      waveIdx: 0,
      portalActive: false,
      enemies: [],
      projectiles: [],
      labels: [],
      elapsedSec: 0,
      combo: 0,
      comboTimer: 0,
      maxCombo: 0,
      totalDamage: 0,
      damageTakenTotal: 0,
      enemiesDefeated: 0,
      potions: save.potions,
      runEnded: false,
      runToken: `run-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      cutsceneTimer: 0,
      cutsceneTotal: 2.0,
      pendingUltimateSkill: null,
      uidCounter: 1,
    };
    keysRef.current.clear();
    spawnWave(0);
    setRunSummary(null);
    setCutsceneSkill(null);
    setFloatingLabels([]);
    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
    document.body.dataset.state = 'playing';
  }, [save.heroClass, save.level, save.potions, save.weaponLevel, spawnWave]);

  useEffect(() => {
    resetBattle();
    return () => {
      keysRef.current.clear();
    };
  }, [resetBattle]);

  useEffect(() => {
    phaseRef.current = phase;
    if (phase === 'PLAYING' || phase === 'CUTSCENE') {
      document.body.dataset.state = 'playing';
    } else if (phase === 'PAUSED') {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'gameover';
    }
  }, [phase]);

  const getMoveInputs = useCallback(() => {
    let moveX = 0;
    let moveZ = 0;
    if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) moveX -= 1;
    if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) moveX += 1;
    if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) moveZ += 1;
    if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) moveZ -= 1;
    if (joyInputRef.current.active) {
      moveX += joyInputRef.current.x;
      // Joystick up (negative dy) moves forward (+playerZ)
      moveZ -= joyInputRef.current.y;
    }
    return {
      x: Math.max(-1, Math.min(1, moveX)),
      z: Math.max(-1, Math.min(1, moveZ)),
    };
  }, []);

  const triggerSkill = useCallback(
    (slot: SkillSlot) => {
      if (phaseRef.current !== 'PLAYING') return;
      const sim = simRef.current;
      if (sim.runEnded) return;
      const skill = heroDef.skills.find((s) => s.slot === slot);
      if (!skill) return;
      if (sim.cooldowns[slot] > 0 || sim.mp < skill.mpCost) return;

      sim.mp = Math.max(0, sim.mp - skill.mpCost);
      sim.cooldowns[slot] = skill.cooldownSec;

      if (slot === 'ultimate') {
        soundEngine.playUltimate();
        sim.pendingUltimateSkill = skill;
        sim.cutsceneTimer = 2.0;
        sim.cutsceneTotal = 2.0;
        sim.invulnTimer = 1.8;
        setCutsceneSkill(skill);
        phaseRef.current = 'CUTSCENE';
        setPhase('CUTSCENE');
        return;
      }

      animRef.current.swingDuration = slot === 'basic' ? 0.22 : 0.34;
      animRef.current.swingTimer = animRef.current.swingDuration;
      animRef.current.activeSkillSlot = slot;

      if (save.heroClass === 'swordsman') {
        soundEngine.playSlash();
      } else if (save.heroClass === 'archer') {
        soundEngine.playArrow();
      } else {
        soundEngine.playMagic();
      }

      // Special movement / utility skills across 5-skill kit
      if (skill.kind === 'dash_attack') {
        sim.dashVelZ = 2.4;
        sim.invulnTimer = Math.max(sim.invulnTimer, 0.25);
        animRef.current.dashTimer = 0.2;
      } else if (skill.kind === 'backstep') {
        sim.dashVelZ = -2.3;
        sim.invulnTimer = Math.max(sim.invulnTimer, 0.35);
        animRef.current.dashTimer = 0.22;
      } else if (skill.kind === 'shield') {
        sim.shieldTimer = 3.5;
        animRef.current.shieldActive = true;
        pushFloatingLabel(sim.playerX, sim.playerZ + 0.15, 'MAGIC SHIELD!', '#38BDF8', 1.1);
      }

      if (save.heroClass === 'swordsman' || skill.kind === 'shield' || skill.kind === 'whirlwind') {
        const reach =
          skill.kind === 'whirlwind'
            ? 0.95
            : skill.kind === 'dash_attack'
              ? 0.85
              : slot === 'basic'
                ? 0.62
                : 0.72;
        let hitAny = false;
        for (const enemy of sim.enemies) {
          if (enemy.aiState === 'ko') continue;
          if (
            checkAttackHit({
              playerX: sim.playerX,
              playerZ: sim.playerZ,
              enemyX: enemy.x,
              enemyZ: enemy.z,
              aoeRadius: skill.aoeRadius,
              maxDepthReach: reach,
            })
          ) {
            hitAny = true;
            const isCrit = Math.random() < (slot === 'basic' ? 0.16 : 0.28);
            const dmg = calculateDamage({
              attackerAtk: heroStats.atk,
              defenderDef: 8,
              skillMultiplier: skill.powerMultiplier,
              comboCount: sim.combo,
              isCrit,
            });
            enemy.hp = Math.max(0, enemy.hp - dmg);
            enemy.hitFlashTimer = 0.1;
            enemy.z = Math.min(0.95, enemy.z + (skill.kind === 'whirlwind' ? 0.16 : 0.06));
            sim.totalDamage += dmg;
            sim.combo += 1;
            sim.comboTimer = 2.6;
            sim.maxCombo = Math.max(sim.maxCombo, sim.combo);

            controllerRef.current?.spawnWorldBurst(
              enemy.x,
              enemy.z,
              skill.accentHex,
              save.settings.reducedEffects ? 5 : 12
            );
            pushFloatingLabel(
              enemy.x,
              enemy.z,
              isCrit ? `CRIT -${dmg}` : `-${dmg}`,
              isCrit ? '#FDE047' : '#FFFFFF',
              isCrit ? 1.25 : 1.0
            );

            if (enemy.hp <= 0) {
              enemy.aiState = 'ko';
              enemy.koTimer = 0;
              sim.enemiesDefeated += 1;
            }
          }
        }
        if (hitAny) {
          soundEngine.playHit(slot !== 'basic');
          if (save.settings.screenShake) {
            controllerRef.current?.addTrauma(slot === 'basic' ? 0.22 : 0.42);
          }
        }
      }

      if (save.heroClass === 'archer' || (save.heroClass === 'mage' && skill.kind !== 'shield')) {
        const count =
          skill.kind === 'wave'
            ? save.heroClass === 'archer'
              ? 5
              : 4
            : skill.id === 'ar_s1'
              ? 3
              : 1;
        for (let i = 0; i < count; i++) {
          const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 0.22;
          const isCrit = Math.random() < (save.heroClass === 'archer' ? 0.26 : 0.18);
          const dmg = calculateDamage({
            attackerAtk: heroStats.atk,
            defenderDef: 6,
            skillMultiplier: skill.powerMultiplier / (count > 1 ? 1.75 : 1),
            comboCount: sim.combo,
            isCrit,
          });
          sim.projectiles.push({
            uid: `p-${sim.uidCounter++}`,
            fromPlayer: true,
            x: sim.playerX + spread * 0.25,
            z: sim.playerZ + 0.04,
            vx: spread * 0.85,
            vz: 1.55,
            damage: dmg,
            color: skill.accentHex,
            radius: slot === 'basic' ? 0.34 : 0.52,
            isCrit,
          });
        }
      }
    },
    [
      heroDef.skills,
      heroStats.atk,
      pushFloatingLabel,
      save.heroClass,
      save.settings.reducedEffects,
      save.settings.screenShake,
    ]
  );

  const triggerDash = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    const sim = simRef.current;
    if (sim.dashCooldown > 0) return;

    const mv = getMoveInputs();
    const dashVec = computeFourWayDashVector(mv.x, mv.z, 2.75);
    sim.dashVelX = dashVec.vx;
    sim.dashVelZ = dashVec.vz;
    sim.invulnTimer = 0.36;
    sim.dashCooldown = 1.15;
    animRef.current.dashTimer = 0.22;
    animRef.current.dashDirX = Math.sign(dashVec.vx);
    animRef.current.dashDirZ = Math.sign(dashVec.vz);
    soundEngine.playDash();
  }, [getMoveInputs]);

  const triggerPotion = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    const sim = simRef.current;
    if (sim.potions <= 0 || sim.hp >= sim.maxHp) return;
    sim.potions -= 1;
    const heal = Math.round(sim.maxHp * 0.45);
    sim.hp = Math.min(sim.maxHp, sim.hp + heal);
    soundEngine.playMagic();
    pushFloatingLabel(sim.playerX, sim.playerZ + 0.2, `+${heal} HP`, '#4ADE80', 1.2);
    callbacksRef.current.onUsePotionSave();
  }, [pushFloatingLabel]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      keysRef.current.clear();
      phaseRef.current = 'PAUSED';
      setPhase('PAUSED');
    } else if (phaseRef.current === 'PAUSED') {
      keysRef.current.clear();
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
    }
  }, []);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (phaseRef.current !== 'PLAYING') return;
      keysRef.current.add(e.code);

      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'KeyJ') {
        e.preventDefault();
        triggerSkill('basic');
      } else if (e.code === 'KeyQ' || e.code === 'Digit1') {
        triggerSkill('skill1');
      } else if (e.code === 'KeyE' || e.code === 'Digit2') {
        triggerSkill('skill2');
      } else if (e.code === 'KeyF' || e.code === 'Digit3') {
        triggerSkill('skill3');
      } else if (e.code === 'KeyR' || e.code === 'Digit4') {
        triggerSkill('ultimate');
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
        triggerDash();
      } else if (e.code === 'KeyH') {
        triggerPotion();
      } else if (e.code === 'Enter' && simRef.current.portalActive) {
        enterNextPortalSection();
      } else if (e.code === 'KeyM') {
        callbacksRef.current.onToggleSound();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearHeld = () => {
      keysRef.current.clear();
      joyInputRef.current.active = false;
      joyInputRef.current.x = 0;
      joyInputRef.current.y = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [enterNextPortalSection, togglePause, triggerDash, triggerPotion, triggerSkill]);

  // Main Three.js 3D Engine & Simulation Loop
  useEffect(() => {
    const mount = stageMountRef.current;
    if (!mount) return;

    const controller = new Battle3DController(
      mount,
      save.heroClass,
      save.origin,
      save.weaponLevel,
      stage.environment
    );
    controllerRef.current = controller;

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;
    let labelSyncAcc = 0;

    const onResize = () => {
      controller.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    const finalizeRun = (victory: boolean) => {
      const sim = simRef.current;
      if (sim.runEnded) return;
      sim.runEnded = true;
      const hpRemainingPct = Math.max(0, Math.round((sim.hp / sim.maxHp) * 100));
      const damageTakenPct = Math.min(100, Math.round((sim.damageTakenTotal / sim.maxHp) * 100));
      const diffMult = difficulty === 'hard' ? 1.5 : 1.0;

      const { stars, objectives } = calculateStageStars({
        victory,
        hpRemainingPct,
        clearTimeSec: sim.elapsedSec,
        targetTimeSec: stage.targetTimeSec,
      });

      const { score, rank } = calculateRankAndScore({
        victory,
        hpRemainingPct,
        clearTimeSec: sim.elapsedSec,
        targetTimeSec: stage.targetTimeSec,
        maxCombo: sim.maxCombo,
      });

      const summary: RunSummary = {
        runToken: sim.runToken,
        stageId: stage.id,
        stageCode: stage.code,
        stageName: stage.name,
        difficulty,
        victory,
        clearTimeSec: Math.round(sim.elapsedSec),
        hpRemainingPct,
        damageTakenPct,
        maxCombo: sim.maxCombo,
        totalDamage: sim.totalDamage,
        enemiesDefeated: sim.enemiesDefeated,
        score,
        rank,
        stars,
        objectives,
        rewards: victory
          ? {
              exp: Math.round(stage.rewards.exp * diffMult),
              gold: Math.round(stage.rewards.gold * diffMult),
              crystals: stage.rewards.crystals,
            }
          : {
              exp: Math.round(stage.rewards.exp * 0.25),
              gold: Math.round(stage.rewards.gold * 0.2),
              crystals: 0,
            },
        levelUpResult: null,
      };

      if (victory) soundEngine.playVictory();
      else soundEngine.playDefeat();

      const persistedSummary = callbacksRef.current.onCompleteRun(summary);
      setRunSummary(persistedSummary);
      phaseRef.current = victory ? 'VICTORY' : 'DEFEAT';
      setPhase(victory ? 'VICTORY' : 'DEFEAT');
    };

    const tick = (now: number) => {
      if (disposed) return;
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const sim = simRef.current;
      const anim = animRef.current;

      // 3D Chibi Ultimate Cutscene step
      if (phaseRef.current === 'CUTSCENE') {
        sim.cutsceneTimer -= dt;
        if (sim.cutsceneTimer <= 0 && sim.pendingUltimateSkill) {
          const ultSkill = sim.pendingUltimateSkill;
          sim.pendingUltimateSkill = null;
          setCutsceneSkill(null);
          phaseRef.current = 'PLAYING';
          setPhase('PLAYING');

          for (const enemy of sim.enemies) {
            if (enemy.aiState === 'ko') continue;
            const dmg = calculateDamage({
              attackerAtk: heroStats.atk,
              defenderDef: 5,
              skillMultiplier: ultSkill.powerMultiplier,
              comboCount: sim.combo,
              isCrit: true,
            });
            enemy.hp = Math.max(0, enemy.hp - dmg);
            enemy.hitFlashTimer = 0.16;
            sim.totalDamage += dmg;
            sim.combo += 1;
            sim.comboTimer = 3.0;
            sim.maxCombo = Math.max(sim.maxCombo, sim.combo);

            controller.spawnWorldBurst(
              enemy.x,
              enemy.z,
              ultSkill.accentHex,
              save.settings.reducedEffects ? 6 : 16,
              4.8
            );
            pushFloatingLabel(enemy.x, enemy.z, `-${dmg}`, '#FDE047', 1.45);
            if (enemy.hp <= 0) {
              enemy.aiState = 'ko';
              enemy.koTimer = 0;
              sim.enemiesDefeated += 1;
            }
          }
          soundEngine.playHit(true);
          if (save.settings.screenShake) {
            controller.addTrauma(0.65);
          }
        }
      }

      // Active combat step
      if (phaseRef.current === 'PLAYING' && !sim.runEnded) {
        sim.elapsedSec += dt;
        sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
        sim.shieldTimer = Math.max(0, sim.shieldTimer - dt);
        anim.shieldActive = sim.shieldTimer > 0;
        sim.dashCooldown = Math.max(0, sim.dashCooldown - dt);
        sim.cooldowns.basic = Math.max(0, sim.cooldowns.basic - dt);
        sim.cooldowns.skill1 = Math.max(0, sim.cooldowns.skill1 - dt);
        sim.cooldowns.skill2 = Math.max(0, sim.cooldowns.skill2 - dt);
        sim.cooldowns.skill3 = Math.max(0, sim.cooldowns.skill3 - dt);
        sim.cooldowns.ultimate = Math.max(0, sim.cooldowns.ultimate - dt);

        sim.mp = Math.min(sim.maxMp, sim.mp + (save.heroClass === 'mage' ? 6.8 : 4.0) * dt);

        if (sim.comboTimer > 0) {
          sim.comboTimer -= dt;
          if (sim.comboTimer <= 0) sim.combo = 0;
        }

        // 4-way movement + 4-way directional dash
        const mv = getMoveInputs();
        const moveSpeed = (heroStats.spd / 100) * 0.92;
        const deltaX = (mv.x * moveSpeed + sim.dashVelX) * dt;
        const deltaZ = (mv.z * moveSpeed * 0.72 + sim.dashVelZ) * dt;

        const maxPlayerZ = sim.portalActive ? 0.88 : 0.62;
        sim.playerX = Math.max(-0.92, Math.min(0.92, sim.playerX + deltaX));
        sim.playerZ = Math.max(0.06, Math.min(maxPlayerZ, sim.playerZ + deltaZ));
        sim.dashVelX *= Math.pow(0.015, dt);
        sim.dashVelZ *= Math.pow(0.015, dt);

        anim.walkDist += Math.hypot(deltaX, deltaZ);
        anim.swingTimer = Math.max(0, anim.swingTimer - dt);
        anim.dashTimer = Math.max(0, anim.dashTimer - dt);
        anim.hurtFlash = Math.max(0, anim.hurtFlash - dt);
        setHurtVignette(anim.hurtFlash > 0.02 || sim.hp < sim.maxHp * 0.28);

        // If portal is active and player walks near portal at far end (z >= 0.78), enter!
        if (sim.portalActive && sim.playerZ >= 0.78 && Math.abs(sim.playerX) <= 0.45) {
          enterNextPortalSection();
        }

        // Step Projectiles
        for (let i = sim.projectiles.length - 1; i >= 0; i--) {
          const p = sim.projectiles[i];
          p.x += p.vx * dt;
          p.z += p.vz * dt;

          if (p.fromPlayer) {
            let consumed = false;
            for (const enemy of sim.enemies) {
              if (enemy.aiState === 'ko') continue;
              if (Math.abs(enemy.x - p.x) <= p.radius && Math.abs(enemy.z - p.z) <= 0.14) {
                consumed = true;
                enemy.hp = Math.max(0, enemy.hp - p.damage);
                enemy.hitFlashTimer = 0.09;
                sim.totalDamage += p.damage;
                sim.combo += 1;
                sim.comboTimer = 2.6;
                sim.maxCombo = Math.max(sim.maxCombo, sim.combo);

                controller.spawnWorldBurst(
                  enemy.x,
                  enemy.z,
                  p.color,
                  save.settings.reducedEffects ? 4 : 10
                );
                pushFloatingLabel(
                  enemy.x,
                  enemy.z,
                  p.isCrit ? `CRIT -${p.damage}` : `-${p.damage}`,
                  p.isCrit ? '#FDE047' : '#FFFFFF',
                  p.isCrit ? 1.2 : 1.0
                );
                soundEngine.playHit(p.isCrit);
                if (enemy.hp <= 0) {
                  enemy.aiState = 'ko';
                  enemy.koTimer = 0;
                  sim.enemiesDefeated += 1;
                }
                break;
              }
            }
            if (consumed || p.z > 1.15) {
              sim.projectiles.splice(i, 1);
            }
          } else {
            if (Math.abs(p.z - sim.playerZ) <= 0.12 && Math.abs(p.x - sim.playerX) <= 0.26) {
              if (sim.invulnTimer <= 0) {
                const shieldMult = sim.shieldTimer > 0 ? 0.3 : 1.0;
                const mitigated = Math.max(
                  1,
                  Math.round((p.damage - heroStats.def * 0.3) * shieldMult)
                );
                sim.hp = Math.max(0, sim.hp - mitigated);
                sim.damageTakenTotal += mitigated;
                sim.invulnTimer = 0.45;
                anim.hurtFlash = 0.28;
                soundEngine.playHurt();
                if (save.settings.screenShake) controller.addTrauma(0.35);
              }
              sim.projectiles.splice(i, 1);
            } else if (p.z < -0.05) {
              sim.projectiles.splice(i, 1);
            }
          }
        }

        // Step Enemies & MF_BOSS_001 Boss Patterns
        const activeAttackers = sim.enemies.filter(
          (e) => e.aiState === 'telegraph' || e.aiState === 'attack'
        ).length;
        const activeNonBoss = sim.enemies.filter(
          (e) => e.archetype !== 'boss' && e.aiState !== 'ko'
        ).length;

        for (let i = sim.enemies.length - 1; i >= 0; i--) {
          const enemy = sim.enemies[i];
          const prevState = enemy.aiState;
          const res = stepEnemyAI(
            enemy,
            sim.playerX,
            dt,
            activeAttackers,
            2,
            sim.playerZ,
            activeNonBoss
          );
          if (enemy.aiState !== 'ko' && enemy.z < sim.playerZ + 0.14) {
            enemy.z = Math.min(0.94, sim.playerZ + 0.14);
          }

          if (res.phaseTransition) {
            pushFloatingLabel(
              enemy.x,
              enemy.z,
              res.phaseTransition === 'enrage' ? 'BOSS ENRAGE!' : 'BOSS PHASE 2!',
              '#FB7185',
              1.35
            );
            soundEngine.playUltimate();
          }

          if (prevState !== 'telegraph' && enemy.aiState === 'telegraph') {
            soundEngine.playTelegraph();
          }

          if (res.summonMinionsCount > 0 && sim.enemies.length < 5) {
            for (let m = 0; m < res.summonMinionsCount; m++) {
              const minion = createEnemyFromKind(
                'mushroom',
                `summon-${sim.uidCounter++}`,
                m,
                res.summonMinionsCount,
                difficulty,
                stageIndex
              );
              minion.z = Math.max(0.45, enemy.z - 0.12);
              sim.enemies.push(minion);
            }
            pushFloatingLabel(enemy.x, enemy.z, 'Spore Summon!', '#34D399', 1.15);
          }

          if (res.meleeHitDamage > 0 && sim.invulnTimer <= 0) {
            const shieldMult = sim.shieldTimer > 0 ? 0.3 : 1.0;
            const mitigated = Math.max(
              2,
              Math.round((res.meleeHitDamage - heroStats.def * 0.35) * shieldMult)
            );
            sim.hp = Math.max(0, sim.hp - mitigated);
            sim.damageTakenTotal += mitigated;
            sim.invulnTimer = 0.5;
            anim.hurtFlash = 0.28;
            soundEngine.playHurt();
            if (save.settings.screenShake) controller.addTrauma(0.42);
          }

          if (res.spawnRangedProjectile) {
            const dx = sim.playerX - enemy.x;
            const dz = sim.playerZ - enemy.z;
            const len = Math.hypot(dx, dz) || 1;
            const projCount = enemy.bossPattern === 'vine_sweep' ? 3 : 1;
            for (let k = 0; k < projCount; k++) {
              const spread = projCount === 1 ? 0 : (k - 1) * 0.25;
              sim.projectiles.push({
                uid: `ep-${sim.uidCounter++}`,
                fromPlayer: false,
                x: enemy.x,
                z: enemy.z,
                vx: (dx / len) * 0.65 + spread,
                vz: (dz / len) * 0.65,
                damage: enemy.atk,
                color: enemy.bossPhase === 'enrage' ? '#EF4444' : '#F43F5E',
                radius: 0.35,
                isCrit: false,
              });
            }
          }

          if (enemy.aiState === 'ko' && enemy.koTimer >= 0.35) {
            sim.enemies.splice(i, 1);
          }
        }

        // Check Defeat / Portal / Victory
        if (sim.hp <= 0) {
          finalizeRun(false);
        } else if (sim.enemies.length === 0 && !sim.portalActive) {
          const currentWave = stage.waves[sim.waveIdx];
          if (sim.waveIdx + 1 < stage.waves.length) {
            if (currentWave?.hasPortalAfter) {
              sim.portalActive = true;
              soundEngine.playMagic();
            } else {
              sim.waveIdx += 1;
              spawnWave(sim.waveIdx);
            }
          } else {
            finalizeRun(true);
          }
        }
      }

      // Render 3D Scene (pause idle skips redundant software GL redraws)
      if (!controller.isSoftwareGl || phaseRef.current !== 'PAUSED') {
        const cutProg =
          sim.cutsceneTotal > 0
            ? Math.min(1, Math.max(0, 1 - sim.cutsceneTimer / sim.cutsceneTotal))
            : 0;
        controller.updateAndRender({
          dt,
          elapsedSec: sim.elapsedSec,
          playerX: sim.playerX,
          playerZ: sim.playerZ,
          enemies: sim.enemies,
          projectiles: sim.projectiles,
          anim,
          heroClass: save.heroClass,
          portalActive: sim.portalActive,
          inCutscene: phaseRef.current === 'CUTSCENE',
          cutsceneProgress: cutProg,
          screenShakeEnabled: save.settings.screenShake,
        });
      }

      // Floating damage labels lifecycle (~20Hz)
      for (let i = sim.labels.length - 1; i >= 0; i--) {
        const lb = sim.labels[i];
        lb.life += dt;
        lb.y -= 44 * dt;
        if (lb.life >= lb.maxLife) sim.labels.splice(i, 1);
      }
      labelSyncAcc += dt;
      if (labelSyncAcc >= 0.08) {
        labelSyncAcc = 0;
        setFloatingLabels(sim.labels.map((l) => ({ ...l })));
      }

      // HUD sync (~10Hz)
      hudSyncAcc += dt;
      if (hudSyncAcc >= 0.1) {
        hudSyncAcc = 0;
        const activeBoss = sim.enemies.find((e) => e.archetype === 'boss' && e.aiState !== 'ko');
        setHud({
          hp: Math.round(sim.hp),
          maxHp: sim.maxHp,
          mp: Math.round(sim.mp),
          maxMp: sim.maxMp,
          waveIndex: sim.waveIdx + 1,
          totalWaves: stage.waves.length,
          waveLabel: stage.waves[sim.waveIdx]?.label ?? stage.name,
          combo: sim.combo,
          elapsedSec: Math.floor(sim.elapsedSec),
          potions: sim.potions,
          shieldTimer: Number(sim.shieldTimer.toFixed(1)),
          portalActive: sim.portalActive,
          cooldowns: {
            basic: Number(sim.cooldowns.basic.toFixed(1)),
            skill1: Number(sim.cooldowns.skill1.toFixed(1)),
            skill2: Number(sim.cooldowns.skill2.toFixed(1)),
            skill3: Number(sim.cooldowns.skill3.toFixed(1)),
            ultimate: Number(sim.cooldowns.ultimate.toFixed(1)),
            dash: Number(sim.dashCooldown.toFixed(1)),
          },
          boss: activeBoss
            ? {
                name: activeBoss.name,
                hp: activeBoss.hp,
                maxHp: activeBoss.maxHp,
                phase: activeBoss.bossPhase ?? 'phase1',
                pattern: activeBoss.bossPattern,
                isTelegraphing: activeBoss.aiState === 'telegraph',
              }
            : null,
        });
      }

      if (controller.isSoftwareGl) {
        timerId = scheduleAfterDraw(controller.renderer.getContext(), 520, () =>
          tick(performance.now())
        );
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (controller.isSoftwareGl) {
      tick(performance.now());
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      controller.dispose();
      controllerRef.current = null;
    };
  }, [
    difficulty,
    enterNextPortalSection,
    getMoveInputs,
    heroStats.atk,
    heroStats.def,
    heroStats.spd,
    pushFloatingLabel,
    save.heroClass,
    save.origin,
    save.settings.reducedEffects,
    save.settings.screenShake,
    save.weaponLevel,
    spawnWave,
    stage,
    stageIndex,
  ]);

  // Touch Virtual Joystick Handlers
  const handleJoystickMove = (clientX: number, clientY: number, rect: DOMRect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 0 ? (dx / dist) * (clamped / maxR) : 0;
    const ny = dist > 0 ? (dy / dist) * (clamped / maxR) : 0;
    joyInputRef.current.x = nx;
    joyInputRef.current.y = ny;
    joyInputRef.current.active = true;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(${nx * maxR}px, ${ny * maxR}px)`;
    }
  };

  const resetJoystick = () => {
    joyInputRef.current.active = false;
    joyInputRef.current.x = 0;
    joyInputRef.current.y = 0;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(0px, 0px)';
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const nextStage = STAGES[stageIndex + 1];

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#060D21]">
      {/* Isolated 3D WebGL Mount */}
      <div
        ref={stageMountRef}
        onClick={() => triggerSkill('basic')}
        className="w-full h-full cursor-crosshair"
      />

      {/* Aiming Reticle & Hurt Border */}
      {phase === 'PLAYING' && (
        <div
          className="fixed inset-0 pointer-events-none flex items-center justify-center z-[5]"
          aria-hidden="true"
        >
          <div className="w-6 h-6 rounded-full border-2 border-amber-300/60 flex items-center justify-center">
            <div className="w-1 h-1 rounded-full bg-amber-200" />
          </div>
        </div>
      )}

      {hurtVignette && (
        <div
          className="fixed inset-0 pointer-events-none z-[6] border-[14px] border-rose-600/45"
          aria-hidden="true"
        />
      )}

      {/* Floating Damage Numbers */}
      <div className="fixed inset-0 pointer-events-none z-[8] overflow-hidden" aria-hidden="true">
        {floatingLabels.map((lb) => (
          <div
            key={lb.id}
            style={{
              left: lb.x,
              top: lb.y,
              color: lb.color,
              opacity: Math.max(0, 1 - lb.life / lb.maxLife),
              transform: `translate(-50%, -50%) scale(${lb.scale})`,
            }}
            className="absolute font-mono-num font-extrabold text-lg drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] whitespace-nowrap"
          >
            {lb.text}
          </div>
        ))}
      </div>

      {/* Perimeter HUD */}
      <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 z-10">
        {/* Top Perimeter Row */}
        <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 sm:gap-3">
          {/* Top-Left: Hero Vitality Cluster */}
          <div className="arcanum-hud-panel rounded-xl p-1.5 sm:p-2.5 flex items-center gap-2 pointer-events-auto shrink-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-[#091536] border border-amber-400/70 overflow-hidden shrink-0 flex items-center justify-center">
              <HeroPortrait
                heroClass={save.heroClass}
                origin={save.origin}
                overrideSrc={activeFactoryHero?.imageAssetRef}
                overrideAlt={heroName}
                variant="bust"
                className="w-10 h-10 sm:w-12 sm:h-12"
              />
            </div>
            <div className="w-28 sm:w-44 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-display font-bold text-amber-200 truncate">{heroName}</span>
                <span className="font-mono-num text-[11px] text-sky-200">Lv.{save.level}</span>
              </div>
              <div className="relative h-3 bg-slate-950 rounded-sm overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-rose-600 transition-all duration-150"
                  style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono-num font-bold text-white drop-shadow">
                  HP {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="relative h-2.5 bg-slate-950 rounded-sm overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-sky-500 transition-all duration-150"
                  style={{ width: `${Math.max(0, (hud.mp / hud.maxMp) * 100)}%` }}
                />
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-mono-num font-semibold text-white">
                  MP {hud.mp}/{hud.maxMp}
                </span>
              </div>
            </div>
          </div>

          {/* Top-Center: Wave, Boss HP & Portal Alert */}
          <div className="order-last sm:order-none flex flex-col items-center gap-1.5 w-full sm:max-w-md sm:mx-auto">
            <div className="arcanum-hud-panel px-3 py-1 rounded-lg text-xs font-medium text-amber-200 whitespace-nowrap flex items-center gap-2">
              <span>
                {stage.code} · {hud.waveLabel} ({hud.waveIndex}/{hud.totalWaves})
              </span>
              {hud.shieldTimer > 0 && (
                <span className="text-sky-300 flex items-center gap-0.5 font-mono-num">
                  <Shield className="w-3 h-3" aria-hidden="true" /> {hud.shieldTimer}s
                </span>
              )}
            </div>

            {hud.boss && (
              <div className="w-full rounded-xl p-2 px-3.5 bg-[#120714]/90 border-2 border-rose-500/70 shadow-[0_6px_22px_rgba(190,18,60,0.45)]">
                <div className="flex justify-between items-center text-[11px] font-display font-bold text-rose-200 mb-1.5">
                  <span className="truncate">
                    {hud.boss.name}{' '}
                    <span className="ml-1 text-amber-300 uppercase">
                      [{hud.boss.phase === 'enrage' ? 'ENRAGE' : hud.boss.phase === 'phase2' ? 'PHASE 2' : 'PHASE 1'}]
                    </span>
                  </span>
                  <span className="font-mono-num text-amber-200 shrink-0 ml-2">
                    {hud.boss.hp}/{hud.boss.maxHp}
                  </span>
                </div>
                <div className="h-3 bg-slate-950 rounded-sm overflow-hidden border border-amber-400/50">
                  <div
                    className={`h-full transition-all duration-150 ${
                      hud.boss.phase === 'enrage'
                        ? 'bg-gradient-to-r from-red-700 via-rose-500 to-amber-400'
                        : 'bg-gradient-to-r from-rose-600 to-amber-500'
                    }`}
                    style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
                {hud.boss.isTelegraphing && hud.boss.pattern && (
                  <div className="mt-1.5 text-center text-[11px] font-bold text-amber-300 tracking-wider uppercase">
                    Warning: {PATTERN_LABELS[hud.boss.pattern]}
                  </div>
                )}
              </div>
            )}

            {hud.portalActive && (
              <button
                type="button"
                onClick={enterNextPortalSection}
                className="pointer-events-auto arcanum-btn-gold px-4 py-1.5 rounded-lg text-xs font-display font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Portal Open! Walk Forward [W] or Tap to Enter
              </button>
            )}

            {hud.combo >= 2 && (
              <div className="font-display font-extrabold text-lg sm:text-xl text-amber-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                {hud.combo} COMBO!
              </div>
            )}
          </div>

          {/* Top-Right: Timer & Utility Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
            <div className="arcanum-hud-panel px-2.5 py-1.5 rounded-lg text-xs font-mono-num font-bold text-sky-100 hidden sm:block">
              {formatTimer(hud.elapsedSec)}
            </div>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                triggerPotion();
              }}
              aria-label={`Use Healing Potion (${hud.potions} left)`}
              className="arcanum-hud-panel h-9 sm:h-10 px-2 sm:px-2.5 rounded-lg flex items-center gap-1 text-xs font-mono-num text-rose-300 hover:border-amber-300 cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-rose-500/40" aria-hidden="true" />
              <span>{hud.potions}</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              aria-label={save.settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="arcanum-hud-panel w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-sky-200 hover:text-amber-300 cursor-pointer"
            >
              {save.settings.soundEnabled ? (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              aria-label="Pause Game"
              className="arcanum-hud-panel w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-amber-300 hover:border-amber-300 cursor-pointer"
            >
              <Pause className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Bottom Perimeter Row: 4-Way Touch Joystick + 5-Skill Action Cluster + Dash */}
        <div className="flex items-end justify-between gap-2 sm:gap-4">
          {/* Bottom-Left: Touch Joystick */}
          <div
            aria-label="4-Way Movement Joystick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleJoystickMove(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
            }}
            onPointerMove={(e) => {
              if (!joyInputRef.current.active) return;
              handleJoystickMove(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            className="pointer-events-auto relative shrink-0 w-20 h-20 sm:w-28 sm:h-28 rounded-full border-2 border-sky-300/40 bg-slate-950/50 flex items-center justify-center touch-none"
          >
            <div
              ref={joyKnobRef}
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-amber-400/80 border-2 border-amber-100 shadow-lg pointer-events-none"
            />
          </div>

          {/* Bottom-Right: Mobile RPG Radial-Cluster (2-row arc around prominent ATK) */}
          <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
            {/* Upper arc row: Dash + Q / E / F */}
            <div className="flex items-center gap-1.5 sm:gap-2 pr-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  triggerDash();
                }}
                aria-label="4-Way Dash [Shift]"
                className="relative w-9 h-9 sm:w-12 sm:h-12 rounded-full arcanum-hud-panel flex flex-col items-center justify-center text-sky-200 hover:border-amber-300 shadow-[0_4px_14px_rgba(2,6,23,0.65)] cursor-pointer"
              >
                <SkillGlyph heroClass={save.heroClass} slot="dash" className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
                <span className="text-[7px] sm:text-[9px] font-mono-num text-amber-200">
                  {hud.cooldowns.dash > 0 ? `${hud.cooldowns.dash}s` : 'Dash'}
                </span>
              </button>

              {heroDef.skills
                .filter((s) => s.slot !== 'basic' && s.slot !== 'ultimate')
                .map((sk) => {
                  const cd = hud.cooldowns[sk.slot];
                  const lowMp = hud.mp < sk.mpCost;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        triggerSkill(sk.slot);
                      }}
                      aria-label={`${sk.name} [${sk.hotkey}]`}
                      className={`relative w-10 h-10 sm:w-13 sm:h-13 rounded-full arcanum-hud-panel text-white flex flex-col items-center justify-center border-2 shadow-[0_4px_14px_rgba(2,6,23,0.65)] transition-transform active:scale-95 cursor-pointer ${
                        cd > 0 || lowMp ? 'opacity-55' : ''
                      }`}
                      style={{ color: sk.accentHex }}
                    >
                      <SkillGlyph heroClass={save.heroClass} slot={sk.slot} className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-[7px] sm:text-[9px] font-mono-num font-bold text-sky-100">
                        {cd > 0 ? `${cd}s` : sk.hotkey}
                      </span>
                    </button>
                  );
                })}
            </div>

            {/* Lower primary row: Ultimate [R] + Prominent Basic Attack [ATK] */}
            <div className="flex items-end gap-2 sm:gap-2.5">
              {heroDef.skills
                .filter((s) => s.slot === 'ultimate')
                .map((sk) => {
                  const cd = hud.cooldowns[sk.slot];
                  const lowMp = hud.mp < sk.mpCost;
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        triggerSkill(sk.slot);
                      }}
                      aria-label={`${sk.name} [${sk.hotkey}]`}
                      className={`relative w-12 h-12 sm:w-15 sm:h-15 rounded-full bg-gradient-to-b from-amber-400 via-amber-500 to-amber-700 border-2 border-amber-100 text-slate-950 shadow-[0_6px_18px_rgba(245,158,11,0.45)] flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                        cd > 0 || lowMp ? 'opacity-55' : ''
                      }`}
                    >
                      <SkillGlyph heroClass={save.heroClass} slot={sk.slot} className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="text-[8px] sm:text-[9px] font-mono-num font-extrabold text-slate-950">
                        {cd > 0 ? `${cd}s` : sk.hotkey}
                      </span>
                    </button>
                  );
                })}

              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  triggerSkill('basic');
                }}
                aria-label="Basic Attack [Space]"
                className="w-14 h-14 sm:w-18 sm:h-18 rounded-full arcanum-btn-blue border-2 border-amber-300 shadow-[0_8px_22px_rgba(37,99,235,0.55)] flex flex-col items-center justify-center text-white active:scale-95 cursor-pointer"
              >
                <SkillGlyph heroClass={save.heroClass} slot="basic" className="w-6 h-6 sm:w-8 sm:h-8" />
                <span className="text-[9px] sm:text-[10px] font-mono-num font-bold text-amber-200">ATK</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3D Chibi Ultimate Cinematic Banner Overlay (Hero renders directly in 3D Scene!) */}
      {phase === 'CUTSCENE' && cutsceneSkill && (
        <div
          className="fixed inset-x-0 top-24 sm:top-20 z-30 flex flex-col items-center pointer-events-none text-center px-4"
          role="status"
          aria-live="polite"
        >
          <div className="px-5 py-2 rounded-xl bg-[#060D21]/88 border border-amber-400/75 shadow-2xl">
            <div className="font-display font-extrabold text-lg sm:text-3xl text-amber-300 tracking-wider uppercase">
              Ultimate Skill — {heroName}!
            </div>
            <div className="mt-0.5 font-display text-xs sm:text-base font-bold text-sky-100 tracking-wider uppercase">
              {cutsceneSkill.name}
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {phase === 'PAUSED' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
        >
          <div className="arcanum-panel w-full max-w-sm rounded-xl p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-amber-300 tracking-wider uppercase">
              Paused
            </h2>
            <p className="text-xs text-sky-200/80">
              {stage.code} {stage.name} · Section {hud.waveIndex}/{hud.totalWaves}
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={togglePause}
                className="arcanum-btn-gold w-full py-3 rounded-lg font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                Resume Battle
              </button>
              <button
                type="button"
                onClick={resetBattle}
                className="arcanum-btn-blue w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Restart Stage
              </button>
              <button
                type="button"
                onClick={onReturnMap}
                className="arcanum-btn-blue w-full py-2.5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapIcon className="w-4 h-4" aria-hidden="true" />
                World Map
              </button>
              <button
                type="button"
                onClick={onReturnLobby}
                className="w-full py-2 text-xs text-sky-300 hover:text-white cursor-pointer"
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 11 & 12: Stage Result & Return / Next Stage */}
      {(phase === 'VICTORY' || phase === 'DEFEAT') && runSummary && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={runSummary.victory ? 'Stage Clear' : 'Stage Failed'}
        >
          <div className="arcanum-panel w-full max-w-md rounded-xl p-6 text-center space-y-4">
            <div className="flex items-center justify-between gap-3 text-left">
              <HeroPortrait
                heroClass={save.heroClass}
                origin={save.origin}
                overrideSrc={activeFactoryHero?.imageAssetRef}
                overrideAlt={heroName}
                className="w-16 h-20 shrink-0"
              />
              <div className="min-w-0 flex-1 text-center">
                <h2
                  className={`font-display text-2xl sm:text-3xl font-extrabold tracking-wider uppercase ${
                    runSummary.victory ? 'text-amber-300' : 'text-rose-400'
                  }`}
                >
                  {runSummary.victory ? 'Stage Clear' : 'Stage Failed'}
                </h2>
                <div className="text-xs text-sky-200/85 mt-0.5 truncate">{runSummary.stageName}</div>
              </div>
              <div className="w-14 h-14 shrink-0 rounded-xl bg-gradient-to-b from-amber-300 to-amber-600 border-2 border-amber-100 flex flex-col items-center justify-center text-slate-950 shadow-lg">
                <span className="text-[9px] font-bold uppercase tracking-wider">Rank</span>
                <span className="font-display text-2xl font-extrabold leading-none">
                  {runSummary.rank}
                </span>
              </div>
            </div>

            {runSummary.victory && (
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`w-7 h-7 ${
                      n <= runSummary.stars
                        ? 'text-amber-300 fill-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                        : 'text-slate-700'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            )}

            {/* Detailed Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded-lg bg-[#081330] border border-blue-800/60">
                <div className="text-sky-300/75">Score</div>
                <div className="font-mono-num font-bold text-amber-300 mt-0.5">
                  {runSummary.score}/100
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#081330] border border-blue-800/60">
                <div className="text-sky-300/75">Time</div>
                <div className="font-mono-num font-bold text-white mt-0.5">
                  {formatTimer(runSummary.clearTimeSec)}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#081330] border border-blue-800/60">
                <div className="text-sky-300/75">Defeated</div>
                <div className="font-mono-num font-bold text-emerald-300 mt-0.5">
                  {runSummary.enemiesDefeated}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-[#081330] border border-blue-800/60">
                <div className="text-sky-300/75">HP Left</div>
                <div className="font-mono-num font-bold text-rose-300 mt-0.5">
                  {runSummary.hpRemainingPct}%
                </div>
              </div>
            </div>

            {/* Rewards */}
            <div className="p-3 rounded-lg bg-[#081330]/90 border border-amber-400/35 flex items-center justify-around text-xs font-mono-num">
              <span className="text-sky-200">EXP +{runSummary.rewards.exp}</span>
              <span className="text-amber-300">Gold +{runSummary.rewards.gold}</span>
              <span className="text-purple-300">Shards +{runSummary.rewards.crystals}</span>
            </div>

            {runSummary.levelUpResult && (
              <div className="p-3.5 rounded-lg bg-gradient-to-r from-blue-900/70 via-indigo-900/70 to-blue-900/70 border border-amber-300/70 space-y-1.5">
                <div className="font-display font-bold text-amber-300 flex items-center justify-center gap-1.5 text-sm">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Level Up! Lv.{runSummary.levelUpResult.oldLevel} → Lv.
                  {runSummary.levelUpResult.newLevel}
                </div>
                <div className="flex items-center justify-center gap-4 text-xs font-mono-num text-emerald-300">
                  <span>HP +{runSummary.levelUpResult.statDeltas.hp}</span>
                  <span>ATK +{runSummary.levelUpResult.statDeltas.atk}</span>
                  <span>DEF +{runSummary.levelUpResult.statDeltas.def}</span>
                </div>
              </div>
            )}

            {/* STEP 12: Retry / Next Stage / Return to Lobby */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              {runSummary.victory && nextStage ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onNextStage(nextStage.id)}
                  className="arcanum-btn-gold flex-1 py-3 px-4 rounded-lg font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                >
                  Next Stage ({nextStage.code})
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={resetBattle}
                  className="arcanum-btn-gold flex-1 py-3 px-4 rounded-lg font-display font-bold text-sm uppercase tracking-wider cursor-pointer"
                >
                  {runSummary.victory ? 'Retry Stage' : 'Try Again'}
                </button>
              )}

              <button
                type="button"
                onClick={resetBattle}
                className="arcanum-btn-blue py-3 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Retry
              </button>

              <button
                type="button"
                onClick={onReturnLobby}
                className="arcanum-btn-blue py-3 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                Lobby
              </button>
            </div>
            <button
              type="button"
              onClick={onReturnTitle}
              className="text-xs text-sky-300/80 hover:text-white cursor-pointer"
            >
              Return to Title Screen
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
