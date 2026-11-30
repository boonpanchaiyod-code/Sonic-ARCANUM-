import test from 'node:test';
import assert from 'node:assert/strict';
import { buildInitial48Roster, PROFESSION_CATALOG } from './rosterBlueprints.ts';
import {
  computeFactoryMetrics,
  detectDuplicateCharacter,
  generateWeightedCharacterDesign,
  inspectCharacterQuality,
  selectNextBatch,
} from './factoryEngine.ts';
import { VISUAL_STYLE_GUIDE } from './styleGuide.ts';

test('canonical roster covers 24 core jobs with 24 male and 24 female configurations (48 total)', () => {
  assert.equal(PROFESSION_CATALOG.length, 24);
  const roster = buildInitial48Roster();
  assert.equal(roster.length, 48);

  const males = roster.filter((c) => c.gender === 'male');
  const females = roster.filter((c) => c.gender === 'female');
  assert.equal(males.length, 24);
  assert.equal(females.length, 24);

  const uniqueIds = new Set(roster.map((c) => c.id));
  const uniqueNames = new Set(roster.map((c) => c.name));
  assert.equal(uniqueIds.size, 48);
  assert.equal(uniqueNames.size, 48);
});

test('every registered character has all 6 skill branches SK-01 through SK-06 and 4-step evolution path', () => {
  const roster = buildInitial48Roster();
  const expectedCodes = ['SK-01', 'SK-02', 'SK-03', 'SK-04', 'SK-05', 'SK-06'];

  for (const hero of roster) {
    assert.deepEqual(
      hero.skillTree.map((s) => s.code),
      expectedCodes
    );
    assert.equal(hero.evolutionPath.length, 4);
    assert.ok(hero.skillTree.every((s) => s.autoBattlerCompatible));
  }
});

test('preserves 6 core game characters plus Batch 1 (4 generated warrior heroes) as approved and integrated', () => {
  const roster = buildInitial48Roster();
  const metrics = computeFactoryMetrics(roster);

  assert.equal(metrics.totalRosterTarget, 48);
  assert.equal(metrics.charactersRegistered, 48);
  assert.equal(metrics.imagesGenerated, 10);
  assert.equal(metrics.charactersApproved, 10);
  assert.equal(metrics.charactersIntegrated, 10);
  assert.equal(metrics.remainingWork, 38);
});

test('duplicate detector flags identical names or identical job-gender-weapon-element signatures', () => {
  const roster = buildInitial48Roster();
  const existing = roster[0];

  const dup = detectDuplicateCharacter(
    {
      id: 'custom-test-dup',
      name: existing.name,
      coreJob: existing.coreJob,
      gender: existing.gender,
      weapon: existing.weapon,
      element: existing.element,
    },
    roster
  );

  assert.equal(dup.isDuplicate, true);
  assert.equal(dup.risk, 'high');
  assert.ok(dup.reasons.length >= 1);
});

test('weighted random character generator produces non-duplicate coherent designs across modes', () => {
  const roster = buildInitial48Roster();
  const created = [];
  let pool = [...roster];

  for (let i = 0; i < 4; i++) {
    const hero = generateWeightedCharacterDesign({
      existingRecords: pool,
      seedOffset: i,
    });
    const dup = detectDuplicateCharacter(hero, pool);
    assert.equal(dup.isDuplicate, false);
    assert.equal(hero.skillTree.length, 6);
    assert.equal(hero.generationStatus, 'queued');
    created.push(hero);
    pool = [...pool, hero];
  }
  assert.equal(created.length, 4);
});

test('selectNextBatch caps batch size at 4 and skips already approved characters', () => {
  const roster = buildInitial48Roster();
  const batch = selectNextBatch(roster, 12);
  assert.equal(batch.length, 4);
  assert.ok(batch.every((c) => c.approvalStatus !== 'approved' && c.generationStatus === 'queued'));
});

test('Art Quality Inspector rejects missing image assets and approves complete valid characters', () => {
  const roster = buildInitial48Roster();
  const approvedHero = roster.find((r) => r.id === 'roster-knight-male');
  assert.ok(approvedHero);
  const passReport = inspectCharacterQuality(approvedHero, roster);
  assert.equal(passReport.issues.length, 0);
  assert.ok(passReport.score >= 90);

  const queuedHero = roster.find((r) => r.generationStatus === 'queued');
  assert.ok(queuedHero);
  const failReport = inspectCharacterQuality(queuedHero, roster);
  assert.ok(failReport.issues.some((msg) => msg.includes('Missing generated 2D image')));
  assert.ok(VISUAL_STYLE_GUIDE.version.length > 0);
});
