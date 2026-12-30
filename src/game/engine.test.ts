import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceAfterSolved,
  advanceTheorySlide,
  calculateStars,
  createUnitSession,
  evaluateWordTransform,
  getDefaultSaveData,
  recordExerciseSolved,
  recordWrongAttempt,
  resetUnitInSave,
} from './engine';
import type { UnitData } from '../data/types';

const mockUnit: UnitData = {
  id: 1,
  code: 'U1',
  titleEs: 'El hijo, la hija',
  subtitleEs: 'Personas',
  subtitleEn: 'People',
  primarySceneId: 'galeria_personas',
  accentColor: '#c46a47',
  theorySlides: [
    {
      id: 's1',
      titleEs: 'Regla 1',
      titleEn: 'Rule 1',
      spokenEs: 'Regla uno',
      bullets: [{ es: 'o -> a', en: 'o -> a' }],
      sceneId: 'galeria_personas',
    },
    {
      id: 's2',
      titleEs: 'Regla 2',
      titleEn: 'Rule 2',
      spokenEs: 'Regla dos',
      bullets: [{ es: 'e -> a', en: 'e -> a' }],
      sceneId: 'galeria_personas',
    },
  ],
  exercises: [
    {
      id: 'ex1',
      unitId: 1,
      block: 'practice',
      mechanic: 'word_transform',
      sceneId: 'galeria_personas',
      promptEs: 'Transforma',
      promptEn: 'Transform',
      explanationEs: 'Bien',
      explanationEn: 'Good',
      sourceLabelEs: 'Singular',
      sourceLabelEn: 'Singular',
      sourceWord: 'lápiz',
      targetDirectionEs: 'Plural',
      targetDirectionEn: 'Plural',
      acceptedAnswers: ['lápices'],
    },
    {
      id: 'ex2',
      unitId: 1,
      block: 'final',
      mechanic: 'word_transform',
      sceneId: 'galeria_personas',
      promptEs: 'Transforma 2',
      promptEn: 'Transform 2',
      explanationEs: 'Bien',
      explanationEn: 'Good',
      sourceLabelEs: 'Singular',
      sourceLabelEn: 'Singular',
      sourceWord: 'país',
      targetDirectionEs: 'Plural',
      targetDirectionEn: 'Plural',
      acceptedAnswers: ['países'],
      isFinalTest: true,
    },
  ],
};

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

test('unit session transitions through theory, main exercises, and automatic reinforcement round', () => {
  let s = createUnitSession(mockUnit);
  assert.equal(s.phase, 'theory');
  assert.equal(s.theoryIndex, 0);

  s = advanceTheorySlide(s, mockUnit);
  assert.equal(s.phase, 'theory');
  assert.equal(s.theoryIndex, 1);

  s = advanceTheorySlide(s, mockUnit);
  assert.equal(s.phase, 'exercise');
  assert.equal(s.exerciseIndex, 0);

  // Miss ex1 once, then solve ex1
  s = recordWrongAttempt(s, 'ex1');
  assert.deepEqual(s.missedIds, ['ex1']);
  s = recordExerciseSolved(s, 'ex1');
  assert.deepEqual(s.firstTryCorrectIds, []);
  s = advanceAfterSolved(s, mockUnit);
  assert.equal(s.exerciseIndex, 1);

  // Solve ex2 cleanly on first try
  s = recordExerciseSolved(s, 'ex2');
  assert.deepEqual(s.firstTryCorrectIds, ['ex2']);
  s = advanceAfterSolved(s, mockUnit);

  // Because ex1 was missed, automatic reinforcement starts with ['ex1']
  assert.equal(s.phase, 'reinforcement');
  assert.deepEqual(s.reinforcementQueue, ['ex1']);

  // Miss ex1 again in reinforcement -> re-queued until solved cleanly!
  s = recordWrongAttempt(s, 'ex1');
  s = recordExerciseSolved(s, 'ex1');
  s = advanceAfterSolved(s, mockUnit);
  assert.equal(s.phase, 'reinforcement');
  assert.equal(s.reinforcementQueue.length, 2);
  assert.equal(s.reinforcementIndex, 1);

  // Solve cleanly on reinforcement retry -> reaches summary
  s = recordExerciseSolved(s, 'ex1');
  s = advanceAfterSolved(s, mockUnit);
  assert.equal(s.phase, 'summary');
});

test('calculateStars and resetUnitInSave work deterministically', () => {
  assert.equal(calculateStars(16, 16), 3);
  assert.equal(calculateStars(12, 16), 2);
  assert.equal(calculateStars(8, 16), 1);

  const save = getDefaultSaveData();
  save.units[2] = { completedIds: ['a', 'b'], bestScore: 500, stars: 3 };
  const reset = resetUnitInSave(save, 2);
  assert.deepEqual(reset.units[2], { completedIds: [], bestScore: 0, stars: 0 });
});
