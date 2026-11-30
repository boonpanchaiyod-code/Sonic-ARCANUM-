import React, { useCallback, useEffect, useState } from 'react';
import { DEFAULT_SAVE_DATA, REGIONS, STAGES } from './game/data';
import {
  applyExpAndLevelUp,
  canEnterStage,
  normalizeSaveData,
  tryUpgradeWeapon,
} from './game/rules';
import { soundEngine } from './game/audio';
import type {
  GameScreen,
  HeroClassId,
  OriginVerse,
  RankGrade,
  RunSummary,
  SaveData,
  StageDifficulty,
} from './game/types';
import { StartupScreen } from './components/StartupScreen';
import { TitleScreen } from './components/TitleScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { CharacterProfileScreen } from './components/CharacterProfileScreen';
import { LobbyScreen } from './components/LobbyScreen';
import { WorldMapScreen } from './components/WorldMapScreen';
import { DungeonSelectScreen } from './components/DungeonSelectScreen';
import { StageLoadingScreen } from './components/StageLoadingScreen';
import { BattleScreen } from './components/BattleScreen';
import { CharacterFactoryScreen } from './components/CharacterFactoryScreen';
import { buildInitial48Roster } from './factory/rosterBlueprints';
import type { CharacterRecord } from './factory/types';

const STORAGE_KEY = 'sonic_arcanum_save_v1';

const RANK_PRIORITY: Record<RankGrade, number> = { S: 5, A: 4, B: 3, C: 2, D: 1 };

function loadInitialSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE_DATA;
    return normalizeSaveData(JSON.parse(raw));
  } catch {
    return DEFAULT_SAVE_DATA;
  }
}

export default function App() {
  const [save, setSave] = useState<SaveData>(loadInitialSave);
  const [screen, setScreen] = useState<GameScreen>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'BATTLE';
    if (params.get('skipIntro') === '1') return 'TITLE';
    return 'STARTUP';
  });
  const [activeRegionId, setActiveRegionId] = useState<string>(REGIONS[0].id);
  const [activeStageId, setActiveStageId] = useState<string>(() => {
    const reqStage = new URLSearchParams(window.location.search).get('stage');
    return reqStage && STAGES.some((s) => s.id === reqStage) ? reqStage : STAGES[0].id;
  });
  const [activeDifficulty, setActiveDifficulty] = useState<StageDifficulty>('normal');
  const [factoryCharacters, setFactoryCharacters] = useState<CharacterRecord[]>(() =>
    buildInitial48Roster()
  );
  const [factoryReturnScreen, setFactoryReturnScreen] = useState<GameScreen>('TITLE');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/factory/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.characters)) {
          setFactoryCharacters(data.characters);
        }
      })
      .catch(() => {
        // Keep bundled initial roster fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const integratedFactoryHeroes = factoryCharacters.filter(
    (c) => c.integratedInGame && c.approvalStatus === 'approved' && Boolean(c.imageAssetRef)
  );
  const activeFactoryHero = save.activeFactoryHeroId
    ? integratedFactoryHeroes.find((c) => c.id === save.activeFactoryHeroId) ?? null
    : null;

  useEffect(() => {
    soundEngine.enabled = save.settings.soundEnabled;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }, [save]);

  useEffect(() => {
    if (screen === 'STARTUP' || screen === 'TITLE') {
      document.body.dataset.state = 'title';
    } else if (screen !== 'BATTLE') {
      document.body.dataset.state = 'menu';
    }
  }, [screen]);

  const handleUpdateSettings = useCallback((patch: Partial<SaveData['settings']>) => {
    soundEngine.playUiClick();
    setSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
    }));
  }, []);

  const handleResetSave = useCallback(() => {
    soundEngine.playUiClick();
    setSave(DEFAULT_SAVE_DATA);
  }, []);

  const handleSelectOrigin = useCallback((origin: OriginVerse) => {
    soundEngine.playUiClick();
    setSave((prev) => ({ ...prev, origin, activeFactoryHeroId: null }));
  }, []);

  const handleSelectClass = useCallback((heroClass: HeroClassId) => {
    soundEngine.playUiClick();
    setSave((prev) => ({ ...prev, heroClass, activeFactoryHeroId: null }));
  }, []);

  const handleSelectFactoryHero = useCallback((hero: CharacterRecord) => {
    soundEngine.playUiClick();
    setSave((prev) => ({
      ...prev,
      origin: hero.gender,
      heroClass: hero.combatBaseClass,
      activeFactoryHeroId: hero.id,
    }));
  }, []);

  const handleDeployAndPlayFactoryHero = useCallback(async (hero: CharacterRecord) => {
    soundEngine.playUiClick();
    if (!hero.integratedInGame) {
      try {
        const res = await fetch('/api/factory/integrate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ characterId: hero.id, integrated: true }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.characters)) {
          setFactoryCharacters(data.characters);
        }
      } catch {
        // Ignore network errors and proceed locally if already approved
      }
    }
    setSave((prev) => ({
      ...prev,
      hasStarted: true,
      origin: hero.gender,
      heroClass: hero.combatBaseClass,
      activeFactoryHeroId: hero.id,
    }));
    setScreen('CHARACTER_PROFILE');
  }, []);

  const handleConfirmHero = useCallback(() => {
    soundEngine.playUiClick();
    setSave((prev) => ({ ...prev, hasStarted: true }));
    setScreen('LOBBY');
  }, []);

  const handleUpgradeWeapon = useCallback(() => {
    setSave((prev) => {
      const res = tryUpgradeWeapon(prev);
      if (res.success) soundEngine.playMagic();
      return res.updated;
    });
  }, []);

  const handleBuyPotion = useCallback(() => {
    setSave((prev) => {
      if (prev.gold < 180) return prev;
      soundEngine.playUiClick();
      return {
        ...prev,
        gold: prev.gold - 180,
        potions: prev.potions + 1,
      };
    });
  }, []);

  const handleClaimQuest = useCallback((questId: string, rewardGold: number) => {
    setSave((prev) => {
      if (prev.claimedQuests.includes(questId)) return prev;
      soundEngine.playVictory();
      return {
        ...prev,
        gold: prev.gold + rewardGold,
        claimedQuests: [...prev.claimedQuests, questId],
      };
    });
  }, []);

  const handleUsePotionInBattle = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      potions: Math.max(0, prev.potions - 1),
    }));
  }, []);

  const handleCompleteRun = useCallback(
    (summary: RunSummary): RunSummary => {
      // Guard against duplicate reward grants for the same runToken
      if (save.claimedRunTokens.includes(summary.runToken)) {
        return summary;
      }

      const expResult = applyExpAndLevelUp({
        classId: save.heroClass,
        currentLevel: save.level,
        currentExp: save.exp,
        gainedExp: summary.rewards.exp,
      });

      setSave((prev) => {
        if (prev.claimedRunTokens.includes(summary.runToken)) return prev;

        const stageIdx = STAGES.findIndex((s) => s.id === summary.stageId);
        const nextUnlocked =
          summary.victory && stageIdx >= 0
            ? Math.min(STAGES.length - 1, Math.max(prev.unlockedStageIndex, stageIdx + 1))
            : prev.unlockedStageIndex;

        const prevStars = prev.stageStars[summary.stageId] ?? 0;
        const prevRank = prev.stageRanks[summary.stageId];
        const bestRank =
          !prevRank || RANK_PRIORITY[summary.rank] > RANK_PRIORITY[prevRank]
            ? summary.rank
            : prevRank;
        const prevBest = prev.bestTimes[summary.stageId];

        return {
          ...prev,
          hasStarted: true,
          level: expResult.newLevel,
          exp: expResult.newExp,
          gold: prev.gold + summary.rewards.gold,
          crystals: prev.crystals + summary.rewards.crystals,
          unlockedStageIndex: nextUnlocked,
          stageStars: {
            ...prev.stageStars,
            [summary.stageId]: Math.max(prevStars, summary.stars),
          },
          stageRanks: summary.victory
            ? { ...prev.stageRanks, [summary.stageId]: bestRank }
            : prev.stageRanks,
          bestTimes:
            summary.victory && (!prevBest || summary.clearTimeSec < prevBest)
              ? { ...prev.bestTimes, [summary.stageId]: summary.clearTimeSec }
              : prev.bestTimes,
          totalKills: prev.totalKills + summary.enemiesDefeated,
          totalClears: prev.totalClears + (summary.victory ? 1 : 0),
          claimedRunTokens: [...prev.claimedRunTokens.slice(-25), summary.runToken],
        };
      });

      return {
        ...summary,
        levelUpResult: expResult.levelUpResult,
      };
    },
    [save.claimedRunTokens, save.exp, save.heroClass, save.level]
  );

  const handleEnterStageWithValidation = useCallback(
    (stageId: string, diff: StageDifficulty) => {
      const idx = STAGES.findIndex((s) => s.id === stageId);
      if (idx < 0 || !canEnterStage(idx, save.unlockedStageIndex)) return;
      soundEngine.playUiClick();
      setActiveStageId(stageId);
      setActiveDifficulty(diff);
      setScreen('LOADING');
    },
    [save.unlockedStageIndex]
  );

  if (screen === 'STARTUP') {
    return (
      <StartupScreen
        onFinish={() => {
          setScreen('TITLE');
        }}
      />
    );
  }

  if (screen === 'CHARACTER_FACTORY') {
    return (
      <CharacterFactoryScreen
        characters={factoryCharacters}
        onCharactersSync={setFactoryCharacters}
        onDeployAndPlay={handleDeployAndPlayFactoryHero}
        onBack={() => {
          soundEngine.playUiClick();
          setScreen(factoryReturnScreen);
        }}
      />
    );
  }

  if (screen === 'TITLE') {
    return (
      <TitleScreen
        save={save}
        onStartNew={() => {
          soundEngine.playUiClick();
          setScreen('CHARACTER_SELECT');
        }}
        onContinue={() => {
          soundEngine.playUiClick();
          setScreen('LOBBY');
        }}
        onOpenFactory={() => {
          soundEngine.playUiClick();
          setFactoryReturnScreen('TITLE');
          setScreen('CHARACTER_FACTORY');
        }}
        onUpdateSettings={handleUpdateSettings}
        onResetSave={handleResetSave}
      />
    );
  }

  if (screen === 'CHARACTER_SELECT') {
    return (
      <CharacterSelectScreen
        origin={save.origin}
        heroClass={save.heroClass}
        activeFactoryHeroId={save.activeFactoryHeroId}
        integratedFactoryHeroes={integratedFactoryHeroes}
        level={save.level}
        weaponLevel={save.weaponLevel}
        onSelectOrigin={handleSelectOrigin}
        onSelectClass={handleSelectClass}
        onSelectFactoryHero={handleSelectFactoryHero}
        onNextProfile={() => {
          soundEngine.playUiClick();
          setScreen('CHARACTER_PROFILE');
        }}
        onBack={() => {
          soundEngine.playUiClick();
          setScreen(save.hasStarted ? 'LOBBY' : 'TITLE');
        }}
      />
    );
  }

  if (screen === 'CHARACTER_PROFILE') {
    return (
      <CharacterProfileScreen
        origin={save.origin}
        heroClass={save.heroClass}
        activeFactoryHero={activeFactoryHero}
        level={save.level}
        weaponLevel={save.weaponLevel}
        onBack={() => {
          soundEngine.playUiClick();
          setScreen('CHARACTER_SELECT');
        }}
        onConfirm={handleConfirmHero}
      />
    );
  }

  if (screen === 'LOBBY') {
    return (
      <LobbyScreen
        save={save}
        activeFactoryHero={activeFactoryHero}
        onEnterWorldMap={() => {
          soundEngine.playUiClick();
          setScreen('WORLD_MAP');
        }}
        onSwitchHero={() => {
          soundEngine.playUiClick();
          setScreen('CHARACTER_SELECT');
        }}
        onViewProfile={() => {
          soundEngine.playUiClick();
          setScreen('CHARACTER_PROFILE');
        }}
        onOpenFactory={() => {
          soundEngine.playUiClick();
          setFactoryReturnScreen('LOBBY');
          setScreen('CHARACTER_FACTORY');
        }}
        onBackTitle={() => {
          soundEngine.playUiClick();
          setScreen('TITLE');
        }}
        onUpgradeWeapon={handleUpgradeWeapon}
        onBuyPotion={handleBuyPotion}
        onClaimQuest={handleClaimQuest}
      />
    );
  }

  if (screen === 'WORLD_MAP') {
    return (
      <WorldMapScreen
        save={save}
        onSelectRegion={(regionId) => {
          soundEngine.playUiClick();
          setActiveRegionId(regionId);
          setScreen('DUNGEON_SELECT');
        }}
        onBackLobby={() => {
          soundEngine.playUiClick();
          setScreen('LOBBY');
        }}
      />
    );
  }

  if (screen === 'DUNGEON_SELECT') {
    return (
      <DungeonSelectScreen
        save={save}
        regionId={activeRegionId}
        onEnterStage={handleEnterStageWithValidation}
        onBackMap={() => {
          soundEngine.playUiClick();
          setScreen('WORLD_MAP');
        }}
      />
    );
  }

  if (screen === 'LOADING') {
    return (
      <StageLoadingScreen
        stageId={activeStageId}
        onReady={() => {
          setScreen('BATTLE');
        }}
      />
    );
  }

  return (
    <BattleScreen
      save={save}
      activeFactoryHero={activeFactoryHero}
      stageId={activeStageId}
      difficulty={activeDifficulty}
      onToggleSound={handleToggleSound}
      onCompleteRun={handleCompleteRun}
      onUsePotionSave={handleUsePotionInBattle}
      onNextStage={(nextId) => {
        handleEnterStageWithValidation(nextId, activeDifficulty);
      }}
      onReturnLobby={() => {
        soundEngine.playUiClick();
        setScreen('LOBBY');
      }}
      onReturnMap={() => {
        soundEngine.playUiClick();
        setScreen('DUNGEON_SELECT');
      }}
      onReturnTitle={() => {
        soundEngine.playUiClick();
        setScreen('TITLE');
      }}
    />
  );
}
