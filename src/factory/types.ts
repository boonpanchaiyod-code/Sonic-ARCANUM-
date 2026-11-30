export type ProfessionBranch =
  | 'WARRIOR'
  | 'RANGER'
  | 'MYSTIC'
  | 'DIVINE'
  | 'DARK'
  | 'HYBRID';

export type SkillBranchCode = 'SK-01' | 'SK-02' | 'SK-03' | 'SK-04' | 'SK-05' | 'SK-06';

export type SkillBranchLabel =
  | 'BASIC'
  | 'ACTIVE'
  | 'PASSIVE'
  | 'COMBO'
  | 'ULTIMATE'
  | 'SYNCHRO';

export type CharacterVariationType =
  | 'full_body'
  | 'portrait'
  | 'combat_concept'
  | 'alternate_costume'
  | 'evolution_form'
  | 'golden_form'
  | 'ultimate_form';

export type GenerationStatus = 'queued' | 'designing' | 'generated' | 'failed';
export type ApprovalStatus = 'pending' | 'approved' | 'needs_revision';

export type CreationMode =
  | 'roster48'
  | 'random_hero'
  | 'batch_4'
  | 'autonomous_expansion';

export type CombatBaseClass = 'swordsman' | 'archer' | 'mage';

export interface FactorySkill {
  code: SkillBranchCode;
  branchLabel: SkillBranchLabel;
  name: string;
  mpCost: number;
  cooldownSec: number;
  powerMultiplier: number;
  effectType: string;
  description: string;
  autoBattlerCompatible: boolean;
}

export interface CharacterQualityReport {
  score: number;
  duplicateRisk: 'none' | 'low' | 'high';
  styleCompliance: boolean;
  issues: string[];
  inspectorNotes: string;
  checkedAt: string;
}

export interface CharacterRecord {
  id: string;
  name: string;
  gender: 'male' | 'female';
  race: string;
  branch: ProfessionBranch;
  coreJob: string;
  secondaryClass: string;
  specialization: string;
  hybridClass: string;
  evolutionClass: string;
  combatRole: string;
  combatBaseClass: CombatBaseClass;
  weapon: string;
  element: string;
  personality: string;
  visualDescription: string;
  stats: {
    hp: number;
    mp: number;
    atk: number;
    def: number;
    spd: number;
  };
  skillTree: FactorySkill[];
  ultimate: string;
  synchroAbility: string;
  evolutionPath: string[];
  imageAssetRef: string | null;
  variantAssets: Partial<Record<CharacterVariationType, string>>;
  generationStatus: GenerationStatus;
  approvalStatus: ApprovalStatus;
  integratedInGame: boolean;
  isCoreRoster: boolean;
  isAutonomousRandom: boolean;
  batchIndex: number;
  qualityReport?: CharacterQualityReport;
  lastError?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VisualStyleGuide {
  project: string;
  version: string;
  artStyle: string;
  proportions: string;
  lightingStyle: string;
  materialQuality: string;
  colorPalette: {
    primaryUi: string[];
    heroAccents: string[];
  };
  framingRules: string;
  consistencyRules: string[];
}

export interface FactoryMetrics {
  totalRosterTarget: number;
  imagesGenerated: number;
  imagesSaved: number;
  charactersRegistered: number;
  charactersApproved: number;
  charactersIntegrated: number;
  failedGenerations: number;
  remainingWork: number;
}

export interface FactoryQueueState {
  status: 'idle' | 'running' | 'paused' | 'stopped' | 'completed';
  mode: CreationMode;
  batchSize: number;
  processedInRun: number;
  targetInRun: number;
  lastBatchMessage: string;
  lastError: string | null;
}

export interface FactoryDatabaseSnapshot {
  styleGuide: VisualStyleGuide;
  characters: CharacterRecord[];
  queue: FactoryQueueState;
  updatedAt: string;
}
