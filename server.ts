import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  computeFactoryMetrics,
  detectDuplicateCharacter,
  inspectCharacterQuality,
} from './src/factory/factoryEngine.ts';
import { buildInitial48Roster, createDefaultSkillTree } from './src/factory/rosterBlueprints.ts';
import { buildCharacterArtPrompt, VISUAL_STYLE_GUIDE } from './src/factory/styleGuide.ts';
import type {
  CharacterRecord,
  CharacterVariationType,
  CombatBaseClass,
  CreationMode,
  FactoryDatabaseSnapshot,
  FactoryQueueState,
  ProfessionBranch,
} from './src/factory/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DATA_DIR, 'character-factory-db.json');
const GENERATED_DIR = path.resolve(__dirname, 'public', 'generated-characters');

function ensureStorageDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
}

function getDefaultQueue(): FactoryQueueState {
  return {
    status: 'idle',
    mode: 'roster48',
    batchSize: 4,
    processedInRun: 0,
    targetInRun: 0,
    lastBatchMessage: '48-character matrix initialized (10 pre-verified assets, 38 queued).',
    lastError: null,
  };
}

function loadDatabase(): FactoryDatabaseSnapshot {
  ensureStorageDirs();
  const base48 = buildInitial48Roster();

  if (!fs.existsSync(DB_PATH)) {
    const initial: FactoryDatabaseSnapshot = {
      styleGuide: VISUAL_STYLE_GUIDE,
      characters: base48,
      queue: getDefaultQueue(),
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8')) as Partial<FactoryDatabaseSnapshot>;
    const existingList = Array.isArray(parsed.characters) ? parsed.characters : [];
    const byId = new Map<string, CharacterRecord>();

    for (const c of existingList) {
      if (c && typeof c.id === 'string') {
        byId.set(c.id, c);
      }
    }
    // Preserve all existing records and merge any missing canonical 48 slots without overwriting
    for (const baseHero of base48) {
      if (!byId.has(baseHero.id)) {
        byId.set(baseHero.id, baseHero);
      }
    }

    return {
      styleGuide: VISUAL_STYLE_GUIDE,
      characters: Array.from(byId.values()),
      queue: parsed.queue ?? getDefaultQueue(),
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    const fallback: FactoryDatabaseSnapshot = {
      styleGuide: VISUAL_STYLE_GUIDE,
      characters: base48,
      queue: getDefaultQueue(),
      updatedAt: new Date().toISOString(),
    };
    return fallback;
  }
}

function saveDatabase(db: FactoryDatabaseSnapshot): FactoryDatabaseSnapshot {
  ensureStorageDirs();
  const updated: FactoryDatabaseSnapshot = {
    ...db,
    styleGuide: VISUAL_STYLE_GUIDE,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(DB_PATH, JSON.stringify(updated, null, 2), 'utf8');
  return updated;
}

function getGenAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key')) {
    return {
      status: 403,
      message:
        'Gemini API key permission denied or invalid. Please check or select a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Nano Banana / Gemini quota exceeded or requires a paid-tier API key in Settings > Secrets.',
    };
  }
  if (lower.includes('paid') || lower.includes('billing')) {
    return {
      status: 402,
      message:
        'Nano Banana image models require a billing-enabled API key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: raw || 'Upstream Gemini API error.',
  };
}

function resolveDiskPathFromAssetRef(assetRef: string): string | null {
  if (assetRef.startsWith('/generated-characters/')) {
    return path.resolve(GENERATED_DIR, path.basename(assetRef));
  }
  if (assetRef.startsWith('/src/assets/images/')) {
    return path.resolve(__dirname, 'src', 'assets', 'images', path.basename(assetRef));
  }
  return null;
}

const VALID_BRANCHES: ProfessionBranch[] = ['WARRIOR', 'RANGER', 'MYSTIC', 'DIVINE', 'DARK', 'HYBRID'];
const BRANCH_TO_COMBAT: Record<ProfessionBranch, CombatBaseClass> = {
  WARRIOR: 'swordsman',
  RANGER: 'archer',
  MYSTIC: 'mage',
  DIVINE: 'mage',
  DARK: 'swordsman',
  HYBRID: 'swordsman',
};

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '4mb' }));
  app.use('/generated-characters', express.static(GENERATED_DIR));

  // GET full factory state
  app.get('/api/factory/state', (_req, res) => {
    const db = loadDatabase();
    res.json({
      ...db,
      metrics: computeFactoryMetrics(db.characters),
    });
  });

  // POST update queue status (start, pause, resume, stop) or reset failed records
  app.post('/api/factory/queue', (req, res) => {
    const db = loadDatabase();
    const { action, mode, resetFailed } = req.body as {
      action?: 'start' | 'pause' | 'resume' | 'stop' | 'reset';
      mode?: CreationMode;
      resetFailed?: boolean;
    };

    if (resetFailed) {
      db.characters = db.characters.map((c) =>
        c.generationStatus === 'failed'
          ? { ...c, generationStatus: 'queued', lastError: null, updatedAt: new Date().toISOString() }
          : c
      );
    }

    if (action === 'start') {
      db.queue = {
        ...db.queue,
        status: 'running',
        mode: mode ?? db.queue.mode,
        processedInRun: 0,
        targetInRun: mode === 'random_hero' ? 1 : mode === 'batch_4' ? 4 : 4,
        lastError: null,
        lastBatchMessage: `Started ${mode ?? db.queue.mode} queue (batch size: 4).`,
      };
    } else if (action === 'pause') {
      db.queue.status = 'paused';
      db.queue.lastBatchMessage = 'Production queue paused safely.';
    } else if (action === 'resume') {
      db.queue.status = 'running';
      db.queue.lastBatchMessage = 'Production queue resumed.';
    } else if (action === 'stop') {
      db.queue.status = 'stopped';
      db.queue.lastBatchMessage = 'Production queue stopped cleanly.';
    } else if (action === 'reset') {
      db.queue = getDefaultQueue();
    }

    const saved = saveDatabase(db);
    res.json({ ...saved, metrics: computeFactoryMetrics(saved.characters) });
  });

  // POST AI Creative Brain: Invent 1 or 4 original coherent characters via gemini-4-hydrogen
  app.post('/api/factory/brain/invent', async (req, res) => {
    const ai = getGenAiClient();
    if (!ai) {
      res.status(400).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const db = loadDatabase();
    const {
      count = 1,
      mode = 'random_hero',
      branchBias,
      theme = '',
    } = req.body as {
      count?: number;
      mode?: CreationMode;
      branchBias?: ProfessionBranch;
      theme?: string;
    };

    const clampedCount = Math.max(1, Math.min(4, Number(count) || 1));
    const existingNames = db.characters.map((c) => c.name).slice(0, 60).join(', ');
    const branchDirective = branchBias ? `Focus on profession branch: ${branchBias}.` : 'Vary branches coherently across WARRIOR, RANGER, MYSTIC, DIVINE, DARK, and HYBRID.';
    const themeDirective = theme.trim() ? `Incorporate thematic inspiration: "${theme.trim()}".` : 'Fit naturally into SONIC ARCANUM (Lost Kingdom, Mushroom Forest, Ice Tower, Astral Citadel).';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Invent ${clampedCount} original fantasy action RPG character blueprint(s) for SONIC ARCANUM.`,
          branchDirective,
          themeDirective,
          `Avoid repeating ANY existing names: ${existingNames}.`,
          'Each character must have coherent race, profession, secondaryClass, specialization, hybridClass, evolutionClass, unique weapon, element, personality, rich visualDescription (matching blue-and-gold royal anime fantasy armor aesthetics), and all 6 skill branches (SK-01 BASIC, SK-02 ACTIVE, SK-03 PASSIVE, SK-04 COMBO, SK-05 ULTIMATE, SK-06 SYNCHRO).',
        ].join('\n'),
        config: {
          systemInstruction:
            'You are the Lead RPG Designer and Creative Brain for SONIC ARCANUM. Produce cohesive, non-duplicate fantasy heroes with zero generic placeholders.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                gender: { type: Type.STRING },
                race: { type: Type.STRING },
                branch: { type: Type.STRING },
                coreJob: { type: Type.STRING },
                secondaryClass: { type: Type.STRING },
                specialization: { type: Type.STRING },
                hybridClass: { type: Type.STRING },
                evolutionClass: { type: Type.STRING },
                combatRole: { type: Type.STRING },
                weapon: { type: Type.STRING },
                element: { type: Type.STRING },
                personality: { type: Type.STRING },
                visualDescription: { type: Type.STRING },
                ultimateName: { type: Type.STRING },
                synchroName: { type: Type.STRING },
              },
              required: [
                'name',
                'gender',
                'race',
                'branch',
                'coreJob',
                'secondaryClass',
                'specialization',
                'hybridClass',
                'evolutionClass',
                'combatRole',
                'weapon',
                'element',
                'personality',
                'visualDescription',
                'ultimateName',
                'synchroName',
              ],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      const parsed = JSON.parse(rawText) as Array<Record<string, string>>;
      const created: CharacterRecord[] = [];
      const skippedDuplicates: string[] = [];
      const now = new Date().toISOString();

      for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i];
        const branch = VALID_BRANCHES.includes(item.branch?.toUpperCase() as ProfessionBranch)
          ? (item.branch.toUpperCase() as ProfessionBranch)
          : branchBias ?? 'HYBRID';
        const gender: 'male' | 'female' =
          item.gender?.toLowerCase() === 'female' ? 'female' : 'male';
        const combatBaseClass = BRANCH_TO_COMBAT[branch];
        const skillTree = createDefaultSkillTree({
          coreJob: item.coreJob || 'Arcanist',
          element: item.element || 'Astral Arcane',
          weapon: item.weapon || 'Rune Blade',
          combatBaseClass,
        });
        if (item.ultimateName) skillTree[4].name = item.ultimateName;
        if (item.synchroName) skillTree[5].name = item.synchroName;

        const candidate: CharacterRecord = {
          id: `ai-${branch.toLowerCase()}-${gender}-${Date.now().toString(36)}-${i}`,
          name: item.name || `Astral Hero ${db.characters.length + 1}`,
          gender,
          race: item.race || 'Human',
          branch,
          coreJob: item.coreJob || 'Spellblade',
          secondaryClass: item.secondaryClass || 'Vanguard',
          specialization: item.specialization || 'Astral Paragon',
          hybridClass: item.hybridClass || 'Celestial Knight',
          evolutionClass: item.evolutionClass || 'Sovereign Archon',
          combatRole: item.combatRole || 'All-Rounder',
          combatBaseClass,
          weapon: item.weapon || 'Astral Blade',
          element: item.element || 'Astral Light',
          personality: item.personality || 'Resolute',
          visualDescription: item.visualDescription || 'Blue-and-gold royal anime armor.',
          stats: {
            hp: branch === 'WARRIOR' ? 148 : branch === 'MYSTIC' ? 108 : 126,
            mp: branch === 'MYSTIC' || branch === 'DIVINE' ? 126 : 92,
            atk: branch === 'DARK' || branch === 'MYSTIC' ? 33 : 29,
            def: branch === 'WARRIOR' ? 24 : 17,
            spd: branch === 'RANGER' ? 135 : 116,
          },
          skillTree,
          ultimate: skillTree[4].name,
          synchroAbility: skillTree[5].name,
          evolutionPath: [
            item.coreJob || 'Spellblade',
            item.specialization || 'Astral Paragon',
            item.hybridClass || 'Celestial Knight',
            item.evolutionClass || 'Sovereign Archon',
          ],
          imageAssetRef: null,
          variantAssets: {},
          generationStatus: 'queued',
          approvalStatus: 'pending',
          integratedInGame: false,
          isCoreRoster: false,
          isAutonomousRandom: true,
          batchIndex: Math.ceil((db.characters.length + created.length + 1) / 4),
          lastError: null,
          createdAt: now,
          updatedAt: now,
        };

        const dup = detectDuplicateCharacter(candidate, [...db.characters, ...created]);
        if (dup.isDuplicate) {
          skippedDuplicates.push(`${candidate.name}: ${dup.reasons.join('; ')}`);
          continue;
        }
        created.push(candidate);
      }

      db.characters = [...db.characters, ...created];
      db.queue.mode = mode;
      db.queue.lastBatchMessage =
        created.length > 0
          ? `AI Creative Brain designed ${created.length} new hero blueprint(s) via gemini-4-hydrogen.`
          : 'No unique blueprints added (duplicate check filtered candidates).';

      const saved = saveDatabase(db);
      res.json({
        created,
        skippedDuplicates,
        ...saved,
        metrics: computeFactoryMetrics(saved.characters),
      });
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      res.status(parsedErr.status).json({ error: parsedErr.message });
    }
  });

  // POST Nano Banana Renderer: Generates 2D artwork for a registered character or variation
  app.post('/api/factory/render', async (req, res) => {
    const ai = getGenAiClient();
    if (!ai) {
      res.status(400).json({
        error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
      return;
    }

    const {
      characterId,
      variation = 'full_body',
      model = 'gemini-3.1-flash-lite-image',
    } = req.body as {
      characterId?: string;
      variation?: CharacterVariationType;
      model?: 'gemini-3.1-flash-lite-image' | 'gemini-nano-banana-2.1';
    };

    const db = loadDatabase();
    const targetIdx = db.characters.findIndex((c) => c.id === characterId);
    if (targetIdx < 0) {
      res.status(404).json({ error: `Character "${characterId}" not found.` });
      return;
    }

    const target = db.characters[targetIdx];
    const prompt = buildCharacterArtPrompt(target, variation);
    const selectedModel =
      model === 'gemini-nano-banana-2.1' ? 'gemini-nano-banana-2.1' : 'gemini-3.1-flash-lite-image';

    try {
      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: {
            aspectRatio: '3:4',
          },
        },
      });

      let savedUrl: string | null = null;
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          const ext = mime.includes('jpeg') || mime.includes('jpg') ? 'jpg' : 'png';
          const safeId = target.id.replace(/[^a-zA-Z0-9_-]/g, '_');
          const fileName = `${safeId}_${variation}_${Date.now()}.${ext}`;
          const filePath = path.resolve(GENERATED_DIR, fileName);
          fs.writeFileSync(filePath, Buffer.from(part.inlineData.data, 'base64'));
          savedUrl = `/generated-characters/${fileName}`;
          break;
        }
      }

      if (!savedUrl) {
        db.characters[targetIdx] = {
          ...target,
          generationStatus: 'failed',
          lastError: 'Nano Banana returned no inline image data.',
          updatedAt: new Date().toISOString(),
        };
        const saved = saveDatabase(db);
        res.status(502).json({
          error: 'Nano Banana returned no image data.',
          ...saved,
          metrics: computeFactoryMetrics(saved.characters),
        });
        return;
      }

      const updatedVariantAssets = {
        ...(target.variantAssets ?? {}),
        [variation]: savedUrl,
      };
      const updatedRecord: CharacterRecord = {
        ...target,
        imageAssetRef: variation === 'full_body' || !target.imageAssetRef ? savedUrl : target.imageAssetRef,
        variantAssets: updatedVariantAssets,
        generationStatus: 'generated',
        lastError: null,
        updatedAt: new Date().toISOString(),
      };
      updatedRecord.qualityReport = inspectCharacterQuality(updatedRecord, db.characters);
      if (updatedRecord.qualityReport.issues.length === 0) {
        updatedRecord.approvalStatus = 'approved';
      }

      db.characters[targetIdx] = updatedRecord;
      db.queue.processedInRun += 1;
      db.queue.lastError = null;
      db.queue.lastBatchMessage = `Rendered ${target.name} (${variation}) via ${selectedModel}.`;

      const saved = saveDatabase(db);
      res.json({
        character: updatedRecord,
        ...saved,
        metrics: computeFactoryMetrics(saved.characters),
      });
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      db.characters[targetIdx] = {
        ...target,
        generationStatus: 'failed',
        lastError: parsedErr.message,
        updatedAt: new Date().toISOString(),
      };
      db.queue.lastError = parsedErr.message;
      const saved = saveDatabase(db);
      res.status(parsedErr.status).json({
        error: parsedErr.message,
        ...saved,
        metrics: computeFactoryMetrics(saved.characters),
      });
    }
  });

  // POST Art Quality Inspector: Validates integrity, duplicates, and optional multimodal review
  app.post('/api/factory/inspect', async (req, res) => {
    const { characterId, useVision = true } = req.body as {
      characterId?: string;
      useVision?: boolean;
    };

    const db = loadDatabase();
    const idx = db.characters.findIndex((c) => c.id === characterId);
    if (idx < 0) {
      res.status(404).json({ error: `Character "${characterId}" not found.` });
      return;
    }

    const record = db.characters[idx];
    const baseReport = inspectCharacterQuality(record, db.characters);
    let finalReport = baseReport;

    const ai = getGenAiClient();
    const diskPath = record.imageAssetRef ? resolveDiskPathFromAssetRef(record.imageAssetRef) : null;

    if (useVision && ai && diskPath && fs.existsSync(diskPath)) {
      try {
        const bytes = fs.readFileSync(diskPath).toString('base64');
        const mimeType = diskPath.endsWith('.jpg') ? 'image/jpeg' : 'image/png';
        const visionRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              { inlineData: { data: bytes, mimeType } },
              {
                text: `Inspect this SONIC ARCANUM character artwork for "${record.name}" (${record.gender} ${record.race} ${record.coreJob} wielding ${record.weapon}). Check anatomy, armor detail, visual style consistency (blue & gold royal fantasy anime), and weapon match. Reply briefly in JSON.`,
              },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.INTEGER },
                styleCompliance: { type: Type.BOOLEAN },
                notes: { type: Type.STRING },
              },
              required: ['score', 'styleCompliance', 'notes'],
            },
          },
        });
        const visionJson = JSON.parse((visionRes.text ?? '{}').trim()) as {
          score?: number;
          styleCompliance?: boolean;
          notes?: string;
        };
        finalReport = {
          ...baseReport,
          score: typeof visionJson.score === 'number' ? Math.max(0, Math.min(100, visionJson.score)) : baseReport.score,
          styleCompliance: visionJson.styleCompliance ?? baseReport.styleCompliance,
          inspectorNotes: visionJson.notes ? `${visionJson.notes} (${baseReport.inspectorNotes})` : baseReport.inspectorNotes,
          checkedAt: new Date().toISOString(),
        };
      } catch {
        // Keep deterministic inspection report if vision model is unavailable
      }
    }

    db.characters[idx] = {
      ...record,
      qualityReport: finalReport,
      approvalStatus:
        finalReport.issues.length === 0 && finalReport.score >= 70
          ? 'approved'
          : 'needs_revision',
      updatedAt: new Date().toISOString(),
    };

    const saved = saveDatabase(db);
    res.json({
      character: db.characters[idx],
      ...saved,
      metrics: computeFactoryMetrics(saved.characters),
    });
  });

  // POST Toggle game roster integration (only approved characters with valid assets)
  app.post('/api/factory/integrate', (req, res) => {
    const { characterId, integrated } = req.body as {
      characterId?: string;
      integrated?: boolean;
    };
    const db = loadDatabase();
    const idx = db.characters.findIndex((c) => c.id === characterId);
    if (idx < 0) {
      res.status(404).json({ error: 'Character not found.' });
      return;
    }

    const record = db.characters[idx];
    if (integrated && (!record.imageAssetRef || record.approvalStatus !== 'approved')) {
      res.status(400).json({
        error: 'Character must have generated artwork and Passed Quality Approval before integrating into the game.',
      });
      return;
    }

    db.characters[idx] = {
      ...record,
      integratedInGame: Boolean(integrated),
      updatedAt: new Date().toISOString(),
    };

    const saved = saveDatabase(db);
    res.json({
      character: db.characters[idx],
      ...saved,
      metrics: computeFactoryMetrics(saved.characters),
    });
  });

  // POST Register a deterministic weighted character blueprint directly (used by queued expansion)
  app.post('/api/factory/register', (req, res) => {
    const { characters: incoming } = req.body as { characters?: CharacterRecord[] };
    if (!Array.isArray(incoming) || incoming.length === 0) {
      res.status(400).json({ error: 'Expected non-empty characters array.' });
      return;
    }
    const db = loadDatabase();
    const added: CharacterRecord[] = [];
    for (const candidate of incoming.slice(0, 4)) {
      if (db.characters.some((c) => c.id === candidate.id)) continue;
      const dup = detectDuplicateCharacter(candidate, [...db.characters, ...added]);
      if (!dup.isDuplicate) {
        added.push(candidate);
      }
    }
    db.characters = [...db.characters, ...added];
    const saved = saveDatabase(db);
    res.json({
      addedCount: added.length,
      ...saved,
      metrics: computeFactoryMetrics(saved.characters),
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SONIC ARCANUM server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SONIC ARCANUM server:', err);
  process.exit(1);
});
