import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  advanceAfterSolved,
  advanceTheorySlide,
  calculateStars,
  createUnitSession,
  evaluateWordTransform,
  getDefaultSaveData,
  getUnitCompletionPercent,
  recordExerciseSolved,
  recordWrongAttempt,
  resetUnitInSave,
} from './engine';
import type { CurriculumManifest, UnitData, UnitManifestItem } from '../data/types';
import {
  clearUnitLoaderCache,
  fetchManifest,
  fetchUnitById,
  filterManifestUnits,
  getCachedUnit,
} from '../data/unitLoader';

function readUnitJsonFromPublic(fileName: string): UnitData {
  const filePath = path.resolve(process.cwd(), 'public/data/units', fileName);
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as UnitData;
}

function readManifestFromPublic(): CurriculumManifest {
  const filePath = path.resolve(process.cwd(), 'public/data/manifest.json');
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as CurriculumManifest;
}

test('evaluateWordTransform distinguishes exact match, missing accent, and incorrect', () => {
  assert.deepEqual(evaluateWordTransform('lápices', ['lápices']), {
    status: 'correct',
    canonical: 'lápices',
  });
  assert.deepEqual(evaluateWordTransform('  LÁPICES! ', ['lápices']), {
    status: 'correct',
    canonical: 'lápices',
  });
  assert.deepEqual(evaluateWordTransform('lapices', ['lápices']), {
    status: 'correct_missing_accent',
    canonical: 'lápices',
    submitted: 'lapices',
  });
  assert.deepEqual(evaluateWordTransform('lapizs', ['lápices']), {
    status: 'incorrect',
    canonical: 'lápices',
  });
  // ñ must NOT match n
  assert.equal(evaluateWordTransform('nina', ['niña']).status, 'incorrect');
  assert.equal(evaluateWordTransform('niña', ['niña']).status, 'correct');
});

test('unit session transitions through theory, main exercises, and automatic reinforcement using external unit JSON', () => {
  const realUnit1 = readUnitJsonFromPublic('unit-001.json');
  const miniUnit: UnitData = {
    ...realUnit1,
    theorySlides: realUnit1.theorySlides.slice(0, 2),
    exercises: realUnit1.exercises.slice(0, 2),
  };

  const ex1Id = miniUnit.exercises[0].id;
  const ex2Id = miniUnit.exercises[1].id;

  let s = createUnitSession(miniUnit);
  assert.equal(s.phase, 'theory');
  assert.equal(s.theoryIndex, 0);

  s = advanceTheorySlide(s, miniUnit);
  assert.equal(s.phase, 'theory');
  assert.equal(s.theoryIndex, 1);

  s = advanceTheorySlide(s, miniUnit);
  assert.equal(s.phase, 'exercise');
  assert.equal(s.exerciseIndex, 0);

  // Miss ex1 once, then solve ex1
  s = recordWrongAttempt(s, ex1Id);
  assert.deepEqual(s.missedIds, [ex1Id]);
  s = recordExerciseSolved(s, ex1Id);
  assert.deepEqual(s.firstTryCorrectIds, []);
  s = advanceAfterSolved(s, miniUnit);
  assert.equal(s.exerciseIndex, 1);

  // Solve ex2 cleanly on first try
  s = recordExerciseSolved(s, ex2Id);
  assert.deepEqual(s.firstTryCorrectIds, [ex2Id]);
  s = advanceAfterSolved(s, miniUnit);

  // Because ex1 was missed, automatic reinforcement starts with [ex1Id]
  assert.equal(s.phase, 'reinforcement');
  assert.deepEqual(s.reinforcementQueue, [ex1Id]);

  // Miss ex1 again in reinforcement -> re-queued until solved cleanly!
  s = recordWrongAttempt(s, ex1Id);
  s = recordExerciseSolved(s, ex1Id);
  s = advanceAfterSolved(s, miniUnit);
  assert.equal(s.phase, 'reinforcement');
  assert.equal(s.reinforcementQueue.length, 2);
  assert.equal(s.reinforcementIndex, 1);

  // Solve cleanly on reinforcement retry -> reaches summary
  s = recordExerciseSolved(s, ex1Id);
  s = advanceAfterSolved(s, miniUnit);
  assert.equal(s.phase, 'summary');
});

test('calculateStars, getUnitCompletionPercent, and resetUnitInSave scale to arbitrary unit IDs', () => {
  assert.equal(calculateStars(16, 16), 3);
  assert.equal(calculateStars(12, 16), 2);
  assert.equal(calculateStars(8, 16), 1);

  const manifest = readManifestFromPublic();
  const save = getDefaultSaveData();
  assert.equal(save.preferredVoiceURI, '');
  save.units[2] = { completedIds: ['a', 'b', 'c', 'd'], bestScore: 500, stars: 2 };
  assert.equal(getUnitCompletionPercent(manifest.units[1], save), 25);

  // Scales seamlessly to Unit 105 without pre-seeded entries
  save.units[105] = { completedIds: ['u105-e1', 'u105-e2'], bestScore: 200, stars: 1 };
  assert.equal(
    getUnitCompletionPercent({ id: 105, exerciseCount: 10 }, save),
    20
  );

  const reset = resetUnitInSave(save, 2);
  assert.deepEqual(reset.units[2], { completedIds: [], bestScore: 0, stars: 0 });
});

test('dynamic unit loader fetches from public/data JSONs on demand and caches units in memory', async () => {
  clearUnitLoaderCache();
  const fetchedUrls: string[] = [];

  const mockFetch = async (url: string) => {
    fetchedUrls.push(url);
    const rel = url.replace(/^\//, '');
    const diskPath = path.resolve(process.cwd(), 'public', rel);
    if (!fs.existsSync(diskPath)) {
      return { ok: false, status: 404, json: async () => ({}) };
    }
    const parsed = JSON.parse(fs.readFileSync(diskPath, 'utf8'));
    return { ok: true, status: 200, json: async () => parsed };
  };

  const manifest = await fetchManifest(mockFetch);
  assert.equal(manifest.units.length, 5);
  assert.equal(fetchedUrls[0], '/data/manifest.json');

  // First fetch hits disk/network for unit-003.json
  const u3First = await fetchUnitById(3, manifest.units, mockFetch);
  assert.equal(u3First.id, 3);
  assert.equal(u3First.exercises.length, 16);
  assert.equal(fetchedUrls.length, 2);
  assert.equal(fetchedUrls[1], '/data/units/unit-003.json');

  // Second fetch returns immediately from memory cache (zero extra fetch!)
  const u3Second = await fetchUnitById(3, manifest.units, mockFetch);
  assert.strictEqual(u3Second, u3First);
  assert.equal(fetchedUrls.length, 2);
  assert.strictEqual(getCachedUnit(3), u3First);

  clearUnitLoaderCache();
});

test('filterManifestUnits searches 105+ units accurately by number, code, and accent-insensitive topic', () => {
  const realManifest = readManifestFromPublic();
  const extended: UnitManifestItem[] = [
    ...realManifest.units,
    ...Array.from({ length: 100 }, (_, i) => {
      const n = i + 6;
      return {
        id: n,
        number: n,
        code: `U${n}`,
        titleEs: n === 73 ? 'El pretérito indefinido de dragones' : `Lección galáctica ${n}`,
        subtitleEs: n === 73 ? 'Acciones pasadas en el castillo' : `Tema espacial número ${n}`,
        subtitleEn: `Space topic ${n}`,
        sceneId: 'estudio_profesor' as const,
        accentColor: '#c46a47',
        exerciseCount: 16,
        file: `unit-${String(n).padStart(3, '0')}.json`,
      };
    }),
  ];

  assert.equal(extended.length, 105);
  assert.equal(filterManifestUnits(extended, '').length, 105);
  // By number
  assert.equal(filterManifestUnits(extended, '73')[0]?.id, 73);
  // By code
  assert.equal(filterManifestUnits(extended, 'u105')[0]?.id, 105);
  // By accent-insensitive topic
  const preteritoMatches = filterManifestUnits(extended, 'preterito dragones');
  assert.equal(preteritoMatches.length, 1);
  assert.equal(preteritoMatches[0].id, 73);
  // Real unit 2 topic
  const pirataMatches = filterManifestUnits(extended, 'piratas');
  assert.equal(pirataMatches[0]?.id, 2);
});

test('selectBestMaleSpanishVoice prioritizes male Spanish voices over female ones and honors preference', async () => {
  const { selectBestMaleSpanishVoice } = await import('../audio/voiceManager');
  const voices = [
    { voiceURI: 'en-us', name: 'Google US English', lang: 'en-US' },
    { voiceURI: 'es-helena', name: 'Microsoft Helena Online', lang: 'es-ES' },
    { voiceURI: 'es-paulina', name: 'Paulina', lang: 'es-MX' },
    { voiceURI: 'es-alvaro', name: 'Microsoft Alvaro Online (Natural)', lang: 'es-ES' },
    { voiceURI: 'es-jorge', name: 'Jorge', lang: 'es-ES' },
  ];

  const auto = selectBestMaleSpanishVoice(voices, '');
  assert.equal(auto?.voiceURI, 'es-alvaro');

  const preferred = selectBestMaleSpanishVoice(voices, 'es-jorge');
  assert.equal(preferred?.voiceURI, 'es-jorge');
});
