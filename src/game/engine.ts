import type { Exercise, PlayerSaveData, UnitData } from '../data/types';

export const STORAGE_KEY = 'estudio_espanol_3d_save_v1';

export type TransformCheckResult =
  | { status: 'correct'; canonical: string }
  | { status: 'correct_missing_accent'; canonical: string; submitted: string }
  | { status: 'incorrect'; canonical: string };

/**
 * Normalizes Spanish user input for comparison: trims, collapses spaces, lowercases.
 */
export function normalizeSpanish(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[¡!¿?.,;:]/g, '')
    .toLowerCase();
}

/**
 * Strips Spanish diacritics (á é í ó ú ü -> a e i o u u) while preserving ñ distinctly.
 */
export function stripSpanishAccents(text: string): string {
  return normalizeSpanish(text)
    .replace(/á/g, 'a')
    .replace(/é/g, 'e')
    .replace(/í/g, 'i')
    .replace(/ó/g, 'o')
    .replace(/ú/g, 'u')
    .replace(/ü/g, 'u');
}

/**
 * Evaluates a WordTransform answer.
 * Accepts exact Spanish matches, AND accepts answers that only missed a tilde
 * with a specific pedagogical status so the UI can praise + warn about the accent.
 */
export function evaluateWordTransform(
  input: string,
  acceptedAnswers: string[]
): TransformCheckResult {
  const canonical = acceptedAnswers[0] ?? '';
  const normInput = normalizeSpanish(input);
  if (!normInput) {
    return { status: 'incorrect', canonical };
  }

  for (const ans of acceptedAnswers) {
    if (normalizeSpanish(ans) === normInput) {
      return { status: 'correct', canonical: ans };
    }
  }

  const strippedInput = stripSpanishAccents(normInput);
  for (const ans of acceptedAnswers) {
    if (stripSpanishAccents(ans) === strippedInput) {
      return {
        status: 'correct_missing_accent',
        canonical: ans,
        submitted: input.trim(),
      };
    }
  }

  return { status: 'incorrect', canonical };
}

export type SessionPhase = 'theory' | 'exercise' | 'reinforcement' | 'summary';

export interface UnitSessionState {
  unitId: number;
  phase: SessionPhase;
  theoryIndex: number;
  exerciseIndex: number;
  /** IDs of exercises missed at least once during this unit run */
  missedIds: string[];
  /** Active queue of exercise IDs during the automatic reinforcement round */
  reinforcementQueue: string[];
  reinforcementIndex: number;
  /** Exercises answered cleanly on first attempt during main run */
  firstTryCorrectIds: string[];
  /** All exercise IDs mastered in this session */
  masteredIds: string[];
  /** Tracks whether current exercise has already had a failed attempt */
  hadErrorOnCurrent: boolean;
  sessionScore: number;
  sessionStreak: number;
  maxSessionStreak: number;
  totalAttempts: number;
  correctAttempts: number;
}

export function createUnitSession(unit: UnitData): UnitSessionState {
  return {
    unitId: unit.id,
    phase: unit.theorySlides.length > 0 ? 'theory' : 'exercise',
    theoryIndex: 0,
    exerciseIndex: 0,
    missedIds: [],
    reinforcementQueue: [],
    reinforcementIndex: 0,
    firstTryCorrectIds: [],
    masteredIds: [],
    hadErrorOnCurrent: false,
    sessionScore: 0,
    sessionStreak: 0,
    maxSessionStreak: 0,
    totalAttempts: 0,
    correctAttempts: 0,
  };
}

export function getActiveExercise(
  session: UnitSessionState,
  unit: UnitData
): Exercise | null {
  if (session.phase === 'exercise') {
    return unit.exercises[session.exerciseIndex] ?? null;
  }
  if (session.phase === 'reinforcement') {
    const id = session.reinforcementQueue[session.reinforcementIndex];
    return unit.exercises.find((e) => e.id === id) ?? null;
  }
  return null;
}

export function advanceTheorySlide(
  session: UnitSessionState,
  unit: UnitData
): UnitSessionState {
  if (session.phase !== 'theory') return session;
  if (session.theoryIndex + 1 < unit.theorySlides.length) {
    return {
      ...session,
      theoryIndex: session.theoryIndex + 1,
    };
  }
  return {
    ...session,
    phase: unit.exercises.length > 0 ? 'exercise' : 'summary',
    exerciseIndex: 0,
    hadErrorOnCurrent: false,
  };
}

export function previousTheorySlide(session: UnitSessionState): UnitSessionState {
  if (session.phase !== 'theory' || session.theoryIndex <= 0) return session;
  return {
    ...session,
    theoryIndex: session.theoryIndex - 1,
  };
}

/**
 * Records a wrong attempt on the active exercise.
 * Adds the exercise ID to missedIds so it returns in the reinforcement round.
 */
export function recordWrongAttempt(
  session: UnitSessionState,
  exerciseId: string
): UnitSessionState {
  const missedIds = session.missedIds.includes(exerciseId)
    ? session.missedIds
    : [...session.missedIds, exerciseId];

  return {
    ...session,
    missedIds,
    hadErrorOnCurrent: true,
    sessionStreak: 0,
    totalAttempts: session.totalAttempts + 1,
  };
}

/**
 * Records completion of the current exercise (after solving it correctly).
 */
export function recordExerciseSolved(
  session: UnitSessionState,
  exerciseId: string,
  missingAccentOnly = false
): UnitSessionState {
  const isReinforcement = session.phase === 'reinforcement';
  const points = isReinforcement
    ? 50
    : session.hadErrorOnCurrent
      ? 60
      : missingAccentOnly
        ? 85
        : 100;

  const nextStreak = session.hadErrorOnCurrent ? 1 : session.sessionStreak + 1;
  const maxSessionStreak = Math.max(session.maxSessionStreak, nextStreak);
  const bonus = nextStreak >= 3 ? 20 : 0;

  const firstTryCorrectIds =
    !isReinforcement && !session.hadErrorOnCurrent && !session.firstTryCorrectIds.includes(exerciseId)
      ? [...session.firstTryCorrectIds, exerciseId]
      : session.firstTryCorrectIds;

  const masteredIds = session.masteredIds.includes(exerciseId)
    ? session.masteredIds
    : [...session.masteredIds, exerciseId];

  return {
    ...session,
    firstTryCorrectIds,
    masteredIds,
    sessionScore: session.sessionScore + points + bonus,
    sessionStreak: nextStreak,
    maxSessionStreak,
    totalAttempts: session.totalAttempts + 1,
    correctAttempts: session.correctAttempts + 1,
  };
}

/**
 * Advances to the next exercise, entering automatic reinforcement round if any
 * exercises were missed during the main run (or re-queueing any item missed again
 * during reinforcement until all are mastered).
 */
export function advanceAfterSolved(
  session: UnitSessionState,
  unit: UnitData
): UnitSessionState {
  if (session.phase === 'exercise') {
    if (session.exerciseIndex + 1 < unit.exercises.length) {
      return {
        ...session,
        exerciseIndex: session.exerciseIndex + 1,
        hadErrorOnCurrent: false,
      };
    }
    // End of Block 4: check if reinforcement is needed
    if (session.missedIds.length > 0) {
      return {
        ...session,
        phase: 'reinforcement',
        reinforcementQueue: [...session.missedIds],
        reinforcementIndex: 0,
        hadErrorOnCurrent: false,
      };
    }
    return {
      ...session,
      phase: 'summary',
      hadErrorOnCurrent: false,
    };
  }

  if (session.phase === 'reinforcement') {
    const currentId = session.reinforcementQueue[session.reinforcementIndex];
    // If the player missed again during reinforcement, push to the end of the queue until mastered cleanly!
    const nextQueue =
      session.hadErrorOnCurrent && currentId
        ? [...session.reinforcementQueue, currentId]
        : session.reinforcementQueue;

    if (session.reinforcementIndex + 1 < nextQueue.length) {
      return {
        ...session,
        reinforcementQueue: nextQueue,
        reinforcementIndex: session.reinforcementIndex + 1,
        hadErrorOnCurrent: false,
      };
    }
    return {
      ...session,
      reinforcementQueue: nextQueue,
      phase: 'summary',
      hadErrorOnCurrent: false,
    };
  }

  return session;
}

export function calculateStars(firstTryCount: number, totalExercises: number): number {
  if (totalExercises <= 0) return 0;
  const ratio = firstTryCount / totalExercises;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

export function getUnitCompletionPercent(
  unit: UnitData,
  save: PlayerSaveData
): number {
  const progress = save.units[unit.id];
  if (!progress || unit.exercises.length === 0) return 0;
  return Math.min(
    100,
    Math.round((progress.completedIds.length / unit.exercises.length) * 100)
  );
}

export function getDefaultSaveData(): PlayerSaveData {
  return {
    version: 1,
    totalScore: 0,
    streak: 0,
    bestStreak: 0,
    currentUnitId: 1,
    englishSubtitles: false,
    voiceMuted: false,
    units: {
      1: { completedIds: [], bestScore: 0, stars: 0 },
      2: { completedIds: [], bestScore: 0, stars: 0 },
      3: { completedIds: [], bestScore: 0, stars: 0 },
      4: { completedIds: [], bestScore: 0, stars: 0 },
      5: { completedIds: [], bestScore: 0, stars: 0 },
    },
  };
}

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const defaults = getDefaultSaveData();
    return {
      ...defaults,
      ...parsed,
      units: {
        ...defaults.units,
        ...(parsed.units ?? {}),
      },
    };
  } catch {
    return getDefaultSaveData();
  }
}

export function persistSaveData(data: PlayerSaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or storage restriction errors cleanly
  }
}

export function resetUnitInSave(
  save: PlayerSaveData,
  unitId: number
): PlayerSaveData {
  return {
    ...save,
    units: {
      ...save.units,
      [unitId]: { completedIds: [], bestScore: 0, stars: 0 },
    },
  };
}
