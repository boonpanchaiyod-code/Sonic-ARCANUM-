import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cpu,
  Layers,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Square,
  Swords,
  UserPlus,
  Wand2,
  AlertTriangle,
} from 'lucide-react';
import {
  computeFactoryMetrics,
  selectNextBatch,
} from '../factory/factoryEngine.ts';
import { VISUAL_STYLE_GUIDE } from '../factory/styleGuide.ts';
import type {
  CharacterRecord,
  CharacterVariationType,
  CreationMode,
  FactoryMetrics,
  FactoryQueueState,
  ProfessionBranch,
} from '../factory/types.ts';

interface CharacterFactoryScreenProps {
  characters: CharacterRecord[];
  onCharactersSync: (next: CharacterRecord[]) => void;
  onDeployAndPlay: (hero: CharacterRecord) => void;
  onBack: () => void;
}

const BRANCH_FILTERS: Array<'ALL' | ProfessionBranch> = [
  'ALL',
  'WARRIOR',
  'RANGER',
  'MYSTIC',
  'DIVINE',
  'DARK',
  'HYBRID',
];

const VARIATION_OPTIONS: Array<{ id: CharacterVariationType; label: string }> = [
  { id: 'full_body', label: 'Full Body' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'combat_concept', label: 'Combat Concept' },
  { id: 'alternate_costume', label: 'Alternate Costume' },
  { id: 'evolution_form', label: 'Evolution Form' },
  { id: 'golden_form', label: 'Golden Form' },
  { id: 'ultimate_form', label: 'Ultimate Form' },
];

export function CharacterFactoryScreen({
  characters,
  onCharactersSync,
  onDeployAndPlay,
  onBack,
}: CharacterFactoryScreenProps) {
  const [tab, setTab] = useState<'roster' | 'creator' | 'inspector' | 'style'>('roster');
  const [branchFilter, setBranchFilter] = useState<'ALL' | ProfessionBranch>('ALL');
  const [genderFilter, setGenderFilter] = useState<'ALL' | 'male' | 'female'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'generated' | 'queued' | 'integrated'>('ALL');
  const [selectedId, setSelectedId] = useState<string>(() => characters[2]?.id ?? characters[0]?.id ?? '');
  const [selectedVariation, setSelectedVariation] = useState<CharacterVariationType>('full_body');
  const [renderModel, setRenderModel] = useState<'gemini-3.1-flash-lite-image' | 'gemini-nano-banana-2.1'>(
    'gemini-3.1-flash-lite-image'
  );

  // Random Creator controls
  const [creationMode, setCreationMode] = useState<CreationMode>('random_hero');
  const [creatorBranch, setCreatorBranch] = useState<'AUTO' | ProfessionBranch>('AUTO');
  const [creatorTheme, setCreatorTheme] = useState('');

  // Queue & Network Feedback
  const [queue, setQueue] = useState<FactoryQueueState>({
    status: 'idle',
    mode: 'roster48',
    batchSize: 4,
    processedInRun: 0,
    targetInRun: 4,
    lastBatchMessage: 'Ready. Batch 1 (Knight M/F, Berserker M, Lancer F) + 6 core heroes verified.',
    lastError: null,
  });
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackInfo, setFeedbackInfo] = useState<string | null>(null);

  const queueCtrlRef = useRef<'idle' | 'running' | 'paused' | 'stopped'>('idle');

  const metrics: FactoryMetrics = useMemo(() => computeFactoryMetrics(characters), [characters]);

  const selectedHero = useMemo(
    () => characters.find((c) => c.id === selectedId) ?? characters[0] ?? null,
    [characters, selectedId]
  );

  const filteredCharacters = useMemo(() => {
    return characters.filter((c) => {
      if (branchFilter !== 'ALL' && c.branch !== branchFilter) return false;
      if (genderFilter !== 'ALL' && c.gender !== genderFilter) return false;
      if (statusFilter === 'generated' && c.generationStatus !== 'generated') return false;
      if (statusFilter === 'queued' && c.generationStatus !== 'queued') return false;
      if (statusFilter === 'integrated' && !c.integratedInGame) return false;
      return true;
    });
  }, [branchFilter, characters, genderFilter, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/factory/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (Array.isArray(data.characters)) onCharactersSync(data.characters);
        if (data.queue) setQueue(data.queue);
      })
      .catch(() => {
        // Offline / static fallback keeps initial blueprints
      });
    return () => {
      cancelled = true;
    };
  }, [onCharactersSync]);

  const runServerRender = async (
    characterId: string,
    variation: CharacterVariationType = 'full_body'
  ): Promise<{ ok: boolean; nextCharacters?: CharacterRecord[]; error?: string }> => {
    try {
      const res = await fetch('/api/factory/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId, variation, model: renderModel }),
      });
      const data = await res.json();
      if (Array.isArray(data.characters)) {
        onCharactersSync(data.characters);
      }
      if (data.queue) setQueue(data.queue);
      if (!res.ok) {
        return { ok: false, error: data.error || `Render failed (${res.status}).` };
      }
      return { ok: true, nextCharacters: data.characters };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Network error calling Nano Banana renderer.',
      };
    }
  };

  const handleRenderSingle = async (hero: CharacterRecord, variation: CharacterVariationType = 'full_body') => {
    setFeedbackError(null);
    setFeedbackInfo(null);
    setBusyAction(`Rendering ${hero.name} (${variation})...`);
    const result = await runServerRender(hero.id, variation);
    setBusyAction(null);
    if (!result.ok) {
      setFeedbackError(result.error ?? 'Render error.');
    } else {
      setFeedbackInfo(`Rendered & saved ${hero.name} (${variation}) via ${renderModel}.`);
    }
  };

  const handleRunControlledBatch = async () => {
    const batch = selectNextBatch(characters, 4);
    if (batch.length === 0) {
      setFeedbackInfo('All queued characters already have generated artwork!');
      return;
    }

    setFeedbackError(null);
    setFeedbackInfo(null);
    queueCtrlRef.current = 'running';
    setQueue((prev) => ({
      ...prev,
      status: 'running',
      processedInRun: 0,
      targetInRun: batch.length,
      lastError: null,
      lastBatchMessage: `Starting controlled batch of ${batch.length} hero(es)...`,
    }));

    let processed = 0;
    for (const hero of batch) {
      if (queueCtrlRef.current !== 'running') {
        break;
      }
      setBusyAction(`Batch Render (${processed + 1}/${batch.length}): ${hero.name}...`);
      const res = await runServerRender(hero.id, 'full_body');
      if (!res.ok) {
        queueCtrlRef.current = 'paused';
        setBusyAction(null);
        setFeedbackError(res.error ?? 'Nano Banana batch paused due to API response.');
        setQueue((prev) => ({
          ...prev,
          status: 'paused',
          lastError: res.error ?? null,
          lastBatchMessage: `Paused after error on ${hero.name}.`,
        }));
        return;
      }
      processed += 1;
    }

    setBusyAction(null);
    if (queueCtrlRef.current === 'running') {
      queueCtrlRef.current = 'idle';
      setQueue((prev) => ({
        ...prev,
        status: 'completed',
        processedInRun: processed,
        lastBatchMessage: `Completed batch of ${processed} character(s). Ready for review.`,
      }));
      setFeedbackInfo(`Batch complete: ${processed} character artwork(s) generated and inspected.`);
    }
  };

  const handleQueueControl = async (action: 'pause' | 'resume' | 'stop' | 'resetFailed') => {
    setFeedbackError(null);
    if (action === 'pause') {
      queueCtrlRef.current = 'paused';
      setQueue((prev) => ({ ...prev, status: 'paused', lastBatchMessage: 'Queue paused.' }));
    } else if (action === 'stop') {
      queueCtrlRef.current = 'stopped';
      setBusyAction(null);
      setQueue((prev) => ({ ...prev, status: 'stopped', lastBatchMessage: 'Queue stopped cleanly.' }));
    } else if (action === 'resume') {
      await handleRunControlledBatch();
    } else if (action === 'resetFailed') {
      const res = await fetch('/api/factory/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetFailed: true, action: 'reset' }),
      });
      const data = await res.json();
      if (Array.isArray(data.characters)) onCharactersSync(data.characters);
      if (data.queue) setQueue(data.queue);
      setFeedbackInfo('Reset failed queue entries back to queued status.');
    }
  };

  const handleAiInvent = async () => {
    setFeedbackError(null);
    setFeedbackInfo(null);
    const count = creationMode === 'random_hero' ? 1 : 4;
    setBusyAction(
      `AI Creative Brain inventing ${count} original ${creationMode === 'autonomous_expansion' ? 'expansion' : ''} character(s)...`
    );
    try {
      const res = await fetch('/api/factory/brain/invent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          count,
          mode: creationMode,
          branchBias: creatorBranch === 'AUTO' ? undefined : creatorBranch,
          theme: creatorTheme,
        }),
      });
      const data = await res.json();
      setBusyAction(null);
      if (!res.ok) {
        setFeedbackError(data.error || 'AI Creative Brain error.');
        return;
      }
      if (Array.isArray(data.characters)) {
        onCharactersSync(data.characters);
      }
      if (Array.isArray(data.created) && data.created.length > 0) {
        setSelectedId(data.created[0].id);
        setTab('inspector');
        setFeedbackInfo(
          `AI Creative Brain designed ${data.created.length} original character blueprint(s) with 6-branch skills & evolutions.`
        );
      }
    } catch (err) {
      setBusyAction(null);
      setFeedbackError(err instanceof Error ? err.message : 'Failed to connect to AI Creative Brain.');
    }
  };

  const handleInspectCharacter = async (hero: CharacterRecord) => {
    setFeedbackError(null);
    setFeedbackInfo(null);
    setBusyAction(`Running Art Quality & Duplicate Inspector on ${hero.name}...`);
    try {
      const res = await fetch('/api/factory/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: hero.id, useVision: true }),
      });
      const data = await res.json();
      setBusyAction(null);
      if (!res.ok) {
        setFeedbackError(data.error || 'Quality inspection failed.');
        return;
      }
      if (Array.isArray(data.characters)) onCharactersSync(data.characters);
      setFeedbackInfo(
        `Inspection score for ${hero.name}: ${data.character?.qualityReport?.score ?? 0}/100 (${data.character?.approvalStatus}).`
      );
    } catch (err) {
      setBusyAction(null);
      setFeedbackError(err instanceof Error ? err.message : 'Inspection request failed.');
    }
  };

  const handleToggleIntegrate = async (hero: CharacterRecord) => {
    setFeedbackError(null);
    setFeedbackInfo(null);
    try {
      const res = await fetch('/api/factory/integrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          characterId: hero.id,
          integrated: !hero.integratedInGame,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackError(data.error || 'Integration check failed.');
        return;
      }
      if (Array.isArray(data.characters)) onCharactersSync(data.characters);
      setFeedbackInfo(
        !hero.integratedInGame
          ? `${hero.name} integrated into Character Select & playable roster!`
          : `${hero.name} removed from active playable roster.`
      );
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Integration failed.');
    }
  };

  const displayedVariantUrl = selectedHero
    ? selectedHero.variantAssets?.[selectedVariation] ?? selectedHero.imageAssetRef
    : null;

  return (
    <main className="relative w-full h-full overflow-y-auto bg-gradient-to-b from-[#07122F] via-[#0C1D4B] to-[#050A18] p-3 sm:p-6 flex flex-col">
      {/* Header */}
      <header className="max-w-7xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-amber-400/30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="arcanum-btn-blue px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-2xl font-bold text-amber-300 tracking-wider uppercase">
              Arcanum AI Character Factory
            </h1>
            <p className="text-[11px] sm:text-xs text-sky-200/80">
              Autonomous Creative Brain · Nano Banana Renderer · 48-Job Expansion Studio
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="nb-model" className="text-[11px] text-sky-200/85 hidden sm:inline">
            Renderer:
          </label>
          <select
            id="nb-model"
            value={renderModel}
            onChange={(e) =>
              setRenderModel(
                e.target.value as 'gemini-3.1-flash-lite-image' | 'gemini-nano-banana-2.1'
              )
            }
            className="bg-[#081330] border border-amber-400/45 text-amber-200 text-xs rounded-lg px-2.5 py-1.5"
          >
            <option value="gemini-3.1-flash-lite-image">Nano Banana (Flash Image)</option>
            <option value="gemini-nano-banana-2.1">Nano Banana 2.1 (HD)</option>
          </select>
        </div>
      </header>

      {/* Live Resource & Production Metrics */}
      <section
        aria-label="Production Metrics"
        className="max-w-7xl w-full mx-auto grid grid-cols-3 sm:grid-cols-6 gap-2.5 py-3"
      >
        {[
          { label: 'Registered', value: metrics.charactersRegistered, accent: 'text-sky-200' },
          { label: 'Images Ready', value: `${metrics.imagesGenerated}/48`, accent: 'text-emerald-300' },
          { label: 'Saved Files', value: metrics.imagesSaved, accent: 'text-amber-200' },
          { label: 'Integrated', value: metrics.charactersIntegrated, accent: 'text-amber-300' },
          { label: 'Failed', value: metrics.failedGenerations, accent: 'text-rose-300' },
          { label: 'Remaining', value: metrics.remainingWork, accent: 'text-indigo-200' },
        ].map((m) => (
          <div
            key={m.label}
            className="arcanum-panel rounded-lg px-3 py-2 text-center"
          >
            <div className="text-[10px] uppercase tracking-wider text-sky-200/70">{m.label}</div>
            <div className={`font-mono-num text-base sm:text-lg font-bold ${m.accent}`}>
              {m.value}
            </div>
          </div>
        ))}
      </section>

      {/* Primary Studio Tabs */}
      <nav
        aria-label="Character Factory Sections"
        className="max-w-7xl w-full mx-auto flex flex-wrap gap-2 pb-3"
      >
        {[
          { id: 'roster', label: 'Roster 48 Matrix', icon: Layers },
          { id: 'creator', label: 'AI Random Creator', icon: Wand2 },
          { id: 'inspector', label: 'Inspector & Evolutions', icon: ShieldCheck },
          { id: 'style', label: 'Visual Style Guide', icon: Sparkles },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#091638] border border-blue-800/70 text-sky-100 hover:border-amber-300/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Alerts / Busy Status */}
      <div className="max-w-7xl w-full mx-auto space-y-2 mb-3">
        {busyAction && (
          <div className="rounded-lg bg-sky-950/90 border border-sky-400/50 px-3.5 py-2 text-xs text-sky-100 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-amber-300 shrink-0" aria-hidden="true" />
            <span>{busyAction}</span>
          </div>
        )}
        {feedbackError && (
          <div className="rounded-lg bg-rose-950/90 border border-rose-400/70 px-3.5 py-2.5 text-xs text-rose-100 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{feedbackError}</span>
          </div>
        )}
        {feedbackInfo && (
          <div className="rounded-lg bg-emerald-950/85 border border-emerald-400/60 px-3.5 py-2 text-xs text-emerald-100 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
            <span>{feedbackInfo}</span>
          </div>
        )}
      </div>

      {/* TAB 1: ROSTER 48 MATRIX + BATCH QUEUE */}
      {tab === 'roster' && (
        <div className="max-w-7xl w-full mx-auto space-y-4 pb-8">
          {/* Controlled Batch Queue Bar */}
          <section className="arcanum-panel rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-display font-bold text-amber-300 uppercase tracking-wider flex items-center gap-2">
                <Cpu className="w-4 h-4" aria-hidden="true" />
                Controlled Batch Queue (4 Heroes / Batch) · Status: {queue.status.toUpperCase()}
              </div>
              <p className="text-xs text-sky-200/85">{queue.lastBatchMessage}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction) || metrics.remainingWork === 0}
                onClick={handleRunControlledBatch}
                className="arcanum-btn-gold px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                Run Next Batch (×4)
              </button>
              <button
                type="button"
                disabled={queue.status !== 'running'}
                onClick={() => handleQueueControl('pause')}
                className="arcanum-btn-blue px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </button>
              <button
                type="button"
                disabled={queue.status !== 'paused'}
                onClick={() => handleQueueControl('resume')}
                className="arcanum-btn-blue px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Resume
              </button>
              <button
                type="button"
                disabled={queue.status === 'idle' || queue.status === 'stopped'}
                onClick={() => handleQueueControl('stop')}
                className="arcanum-btn-blue px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                Stop
              </button>
              {metrics.failedGenerations > 0 && (
                <button
                  type="button"
                  onClick={() => handleQueueControl('resetFailed')}
                  className="px-3 py-2 rounded-lg bg-rose-900/70 border border-rose-400/50 text-rose-100 text-xs font-semibold cursor-pointer"
                >
                  Retry Failed
                </button>
              )}
            </div>
          </section>

          {/* Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {BRANCH_FILTERS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBranchFilter(b)}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    branchFilter === b
                      ? 'bg-sky-500 text-white'
                      : 'bg-[#081330] text-sky-200 border border-blue-800/60'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by gender"
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value as typeof genderFilter)}
                className="bg-[#081330] border border-blue-800/70 text-sky-100 text-xs rounded-lg px-2.5 py-1.5"
              >
                <option value="ALL">All Genders (24M / 24F)</option>
                <option value="male">Male Only</option>
                <option value="female">Female Only</option>
              </select>

              <select
                aria-label="Filter by generation status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="bg-[#081330] border border-blue-800/70 text-sky-100 text-xs rounded-lg px-2.5 py-1.5"
              >
                <option value="ALL">All Statuses</option>
                <option value="generated">Generated Art Ready</option>
                <option value="queued">Queued for Render</option>
                <option value="integrated">Integrated in Game</option>
              </select>
            </div>
          </div>

          {/* Character Gallery Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filteredCharacters.map((hero) => (
              <article
                key={hero.id}
                className={`arcanum-panel rounded-xl p-3.5 flex flex-col justify-between gap-3 ${
                  selectedHero?.id === hero.id ? 'ring-2 ring-amber-300' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider mb-2">
                    <span className="font-bold text-amber-300">
                      {hero.branch} · {hero.coreJob}
                    </span>
                    <span
                      className={`font-semibold ${
                        hero.generationStatus === 'generated'
                          ? 'text-emerald-300'
                          : hero.generationStatus === 'failed'
                            ? 'text-rose-300'
                            : 'text-sky-300'
                      }`}
                    >
                      {hero.generationStatus}
                    </span>
                  </div>

                  {/* Artwork or Transparent Queued Blueprint */}
                  <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[#060E24] border border-blue-800/70 flex flex-col items-center justify-center text-center">
                    {hero.imageAssetRef ? (
                      <img
                        src={hero.imageAssetRef}
                        alt={`${hero.name} (${hero.coreJob})`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="p-4 space-y-2">
                        <Wand2 className="w-7 h-7 text-sky-400/70 mx-auto" aria-hidden="true" />
                        <div className="text-xs font-display font-bold text-amber-200">
                          Blueprint Queued (Batch #{hero.batchIndex})
                        </div>
                        <p className="text-[11px] text-sky-200/75 leading-relaxed">
                          {hero.race} · {hero.gender === 'male' ? 'Male' : 'Female'}
                          <br />
                          {hero.weapon}
                        </p>
                      </div>
                    )}
                    {hero.integratedInGame && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-600/95 text-[10px] font-bold text-white uppercase">
                        In-Game
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5">
                    <h2 className="font-display text-base font-bold text-white truncate">
                      {hero.name}
                    </h2>
                    <p className="text-[11px] text-sky-200/85 truncate">
                      {hero.race} · {hero.element} · {hero.secondaryClass}
                    </p>
                    <p className="text-[11px] text-amber-200/90 truncate mt-0.5">
                      Evo: {hero.evolutionClass}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-blue-900/70">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(hero.id);
                      setTab('inspector');
                    }}
                    className="arcanum-btn-blue py-1.5 px-2 rounded text-[11px] font-semibold cursor-pointer"
                  >
                    Inspect
                  </button>
                  {hero.imageAssetRef ? (
                    <button
                      type="button"
                      onClick={() => onDeployAndPlay(hero)}
                      className="arcanum-btn-gold py-1.5 px-2 rounded text-[11px] font-bold cursor-pointer"
                    >
                      Play Hero
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => handleRenderSingle(hero, 'full_body')}
                      className="arcanum-btn-gold py-1.5 px-2 rounded text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Render Art
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: RANDOM CHARACTER CREATION */}
      {tab === 'creator' && (
        <section className="max-w-4xl w-full mx-auto arcanum-panel rounded-xl p-5 sm:p-6 space-y-5 mb-8">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-300 uppercase tracking-wider">
              Random Character Creation Studio
            </h2>
            <p className="text-xs sm:text-sm text-sky-100/85 mt-1">
              Uses Gemini AI Creative Brain to invent original races, hybrid classes, weapons,
              6-branch skill trees (SK-01 to SK-06), and evolution paths while blocking duplicates.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'random_hero' as CreationMode,
                title: 'Mode 1 — Random Hero',
                desc: 'Create 1 original coherent hero blueprint ready for Nano Banana render.',
              },
              {
                id: 'batch_4' as CreationMode,
                title: 'Mode 2 — Character Batch',
                desc: 'Invent 4 distinct original characters in one controlled batch.',
              },
              {
                id: 'autonomous_expansion' as CreationMode,
                title: 'Mode 3 — Expansion Set',
                desc: 'Design an expansion collection with hybrid subclasses & evolutions.',
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCreationMode(m.id)}
                className={`p-3.5 rounded-xl text-left border transition-colors cursor-pointer ${
                  creationMode === m.id
                    ? 'bg-blue-800/70 border-amber-300 text-white'
                    : 'bg-[#081330]/90 border-blue-900/70 text-sky-100/85 hover:border-sky-400/50'
                }`}
              >
                <div className="text-xs font-display font-bold text-amber-300 uppercase">
                  {m.title}
                </div>
                <p className="text-[11px] text-sky-100/80 mt-1">{m.desc}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="creator-branch" className="block text-xs font-semibold text-amber-200 mb-1.5">
                Profession Branch Focus
              </label>
              <select
                id="creator-branch"
                value={creatorBranch}
                onChange={(e) => setCreatorBranch(e.target.value as typeof creatorBranch)}
                className="w-full bg-[#081330] border border-blue-700/70 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="AUTO">Weighted Balanced Mix (All 6 Branches)</option>
                <option value="WARRIOR">WARRIOR (Vanguard / Lancer / Berserker)</option>
                <option value="RANGER">RANGER (Archer / Gunner / Assassin)</option>
                <option value="MYSTIC">MYSTIC (Mage / Elementalist / Summoner)</option>
                <option value="DIVINE">DIVINE (Priest / Paladin / Saint)</option>
                <option value="DARK">DARK (Dark Knight / Necromancer / Reaper)</option>
                <option value="HYBRID">HYBRID (Spellblade / Dragon Knight / Chronomancer)</option>
              </select>
            </div>

            <div>
              <label htmlFor="creator-theme" className="block text-xs font-semibold text-amber-200 mb-1.5">
                Optional World / Lore Theme
              </label>
              <input
                id="creator-theme"
                type="text"
                value={creatorTheme}
                onChange={(e) => setCreatorTheme(e.target.value)}
                placeholder="e.g. Frostspire Citadel Guardians, Moon-Elf Order"
                className="w-full bg-[#081330] border border-blue-700/70 rounded-lg px-3 py-2 text-sm text-white placeholder:text-sky-300/40"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              disabled={Boolean(busyAction)}
              onClick={handleAiInvent}
              className="arcanum-btn-gold px-5 py-3 rounded-lg text-sm font-display font-bold uppercase tracking-wider flex items-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              Invent via AI Creative Brain
            </button>
            <button
              type="button"
              disabled={Boolean(busyAction) || metrics.remainingWork === 0}
              onClick={() => {
                setTab('roster');
                handleRunControlledBatch();
              }}
              className="arcanum-btn-blue px-4 py-3 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Render Next Queued Batch (×4)
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: CHARACTER INSPECTOR, VARIATIONS & 6-BRANCH SKILL TREE */}
      {tab === 'inspector' && selectedHero && (
        <div className="max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 pb-8">
          {/* Left: Artwork & Variation Switcher */}
          <section className="lg:col-span-5 arcanum-panel rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {selectedHero.id}
              </span>
              <span className="text-xs font-semibold text-sky-200">
                {selectedHero.approvalStatus.toUpperCase()}
              </span>
            </div>

            <div className="aspect-[3/4] w-full max-w-sm mx-auto rounded-xl overflow-hidden bg-[#060E24] border border-amber-400/50 flex items-center justify-center">
              {displayedVariantUrl ? (
                <img
                  src={displayedVariantUrl}
                  alt={`${selectedHero.name} ${selectedVariation}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="p-6 text-center space-y-2">
                  <Wand2 className="w-10 h-10 text-amber-300/70 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-display font-bold text-amber-200">
                    No Rendered Image for "{selectedVariation}"
                  </p>
                  <p className="text-xs text-sky-200/75">
                    Click Render Variation below to invoke Nano Banana.
                  </p>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="var-select" className="block text-xs font-semibold text-amber-200 mb-1.5">
                Variation / Evolution Form
              </label>
              <div className="flex gap-2">
                <select
                  id="var-select"
                  value={selectedVariation}
                  onChange={(e) => setSelectedVariation(e.target.value as CharacterVariationType)}
                  className="flex-1 bg-[#081330] border border-blue-700/70 rounded-lg px-3 py-2 text-xs text-white"
                >
                  {VARIATION_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label} {selectedHero.variantAssets?.[v.id] ? '✓ Saved' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => handleRenderSingle(selectedHero, selectedVariation)}
                  className="arcanum-btn-gold px-3.5 py-2 rounded-lg text-xs font-bold uppercase disabled:opacity-45 whitespace-nowrap cursor-pointer"
                >
                  Render
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => handleInspectCharacter(selectedHero)}
                className="arcanum-btn-blue py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Run Quality Check
              </button>
              <button
                type="button"
                onClick={() => handleToggleIntegrate(selectedHero)}
                className="arcanum-btn-blue py-2.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                {selectedHero.integratedInGame ? 'Remove from Roster' : 'Deploy to Game'}
              </button>
            </div>

            {selectedHero.imageAssetRef && (
              <button
                type="button"
                onClick={() => onDeployAndPlay(selectedHero)}
                className="arcanum-btn-gold w-full py-3 rounded-lg font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Swords className="w-4 h-4" aria-hidden="true" />
                Play as {selectedHero.name}
              </button>
            )}
          </section>

          {/* Right: Metadata, Evolution Path, 6 Skill Branches, Quality Report */}
          <section className="lg:col-span-7 arcanum-panel rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-blue-800/60 pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{selectedHero.name}</h2>
                <p className="text-xs text-amber-200">
                  {selectedHero.gender === 'male' ? 'Male' : 'Female'} · {selectedHero.race} ·{' '}
                  {selectedHero.branch} / {selectedHero.coreJob} · {selectedHero.element}
                </p>
              </div>
              <div className="text-right text-xs text-sky-200">
                <div>Weapon: <strong className="text-white">{selectedHero.weapon}</strong></div>
                <div>Combat Rig: <strong className="text-amber-200 uppercase">{selectedHero.combatBaseClass}</strong></div>
              </div>
            </div>

            {/* Class & Evolution Hierarchy */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              {[
                { label: 'Core Class', val: selectedHero.coreJob },
                { label: 'Secondary', val: selectedHero.secondaryClass },
                { label: 'Hybrid Class', val: selectedHero.hybridClass },
                { label: 'Evolution Class', val: selectedHero.evolutionClass },
              ].map((step) => (
                <div key={step.label} className="p-2.5 rounded-lg bg-[#081330] border border-blue-800/60">
                  <div className="text-[10px] text-sky-300/75 uppercase">{step.label}</div>
                  <div className="font-semibold text-amber-200 mt-0.5 truncate">{step.val}</div>
                </div>
              ))}
            </div>

            {/* 6 Skill Branches SK-01 .. SK-06 */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">
                6-Branch Skill Architecture (Auto-Battler & Action Compatible)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedHero.skillTree.map((sk) => (
                  <div
                    key={sk.code}
                    className="p-2.5 rounded-lg bg-[#081330]/95 border border-blue-800/60 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num font-bold text-amber-300">
                        {sk.code} · {sk.branchLabel}
                      </span>
                      <span className="text-[10px] font-mono-num text-sky-200">
                        {sk.mpCost} MP · ×{sk.powerMultiplier}
                      </span>
                    </div>
                    <div className="font-semibold text-white mt-0.5">{sk.name}</div>
                    <p className="text-[11px] text-sky-200/80 mt-0.5">{sk.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quality Inspector Report */}
            <div className="p-3.5 rounded-lg bg-[#07122D] border border-amber-400/40 text-xs space-y-1">
              <div className="font-semibold text-amber-300 uppercase tracking-wider">
                Art Quality & Duplicate Inspector
              </div>
              {selectedHero.qualityReport ? (
                <>
                  <div className="text-sky-100">
                    Score: <strong className="font-mono-num text-emerald-300">{selectedHero.qualityReport.score}/100</strong>{' '}
                    · Duplicate Risk: <strong>{selectedHero.qualityReport.duplicateRisk.toUpperCase()}</strong>
                  </div>
                  <p className="text-sky-200/85">{selectedHero.qualityReport.inspectorNotes}</p>
                </>
              ) : (
                <p className="text-sky-200/75">
                  Pending inspection. Render artwork or run Quality Check to verify compliance.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: VISUAL STYLE GUIDE */}
      {tab === 'style' && (
        <section className="max-w-5xl w-full mx-auto arcanum-panel rounded-xl p-5 sm:p-6 space-y-4 mb-8">
          <div className="flex items-center justify-between border-b border-blue-800/60 pb-3">
            <div>
              <h2 className="font-display text-xl font-bold text-amber-300 uppercase tracking-wider">
                Persistent Visual Style Lock
              </h2>
              <p className="text-xs text-sky-200/80">
                Project: {VISUAL_STYLE_GUIDE.project} · Version: {VISUAL_STYLE_GUIDE.version}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-sky-100/90">
            <div className="p-3.5 rounded-lg bg-[#081330] border border-blue-800/60 space-y-1">
              <div className="font-semibold text-amber-300 uppercase text-xs">Art Direction</div>
              <p>{VISUAL_STYLE_GUIDE.artStyle}</p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#081330] border border-blue-800/60 space-y-1">
              <div className="font-semibold text-amber-300 uppercase text-xs">Proportions & Silhouettes</div>
              <p>{VISUAL_STYLE_GUIDE.proportions}</p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#081330] border border-blue-800/60 space-y-1">
              <div className="font-semibold text-amber-300 uppercase text-xs">Lighting & Materials</div>
              <p>{VISUAL_STYLE_GUIDE.lightingStyle} {VISUAL_STYLE_GUIDE.materialQuality}</p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#081330] border border-blue-800/60 space-y-1">
              <div className="font-semibold text-amber-300 uppercase text-xs">Consistency Rules</div>
              <ul className="space-y-1 text-xs text-sky-200/85">
                {VISUAL_STYLE_GUIDE.consistencyRules.map((rule) => (
                  <li key={rule}>· {rule}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
