import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  voiceManager,
  type EasterEggSfxKind,
  type SpanishVoiceOption,
} from './audio/voiceManager';
import { CozyViewport } from './components/CozyViewport';
import { ExerciseDock, type FeedbackState } from './components/ExerciseDock';
import { PortraitHintBanner } from './components/PortraitHintBanner';
import { ProfessorSpeechBubble } from './components/ProfessorSpeechBubble';
import { TheoryChalkboard } from './components/TheoryChalkboard';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { UnitSummaryModal } from './components/UnitSummaryModal';
import { UnitsDrawer } from './components/UnitsDrawer';
import type {
  PlayerSaveData,
  SceneId,
  UnitData,
  UnitManifestItem,
} from './data/types';
import {
  fetchManifest,
  fetchUnitById,
  getCachedUnit,
} from './data/unitLoader';
import {
  advanceAfterSolved,
  advanceTheorySlide,
  calculateStars,
  createUnitSession,
  getActiveExercise,
  loadSaveData,
  persistSaveData,
  previousTheorySlide,
  recordExerciseSolved,
  recordWrongAttempt,
  resetUnitInSave,
  type UnitSessionState,
} from './game/engine';
import type { ProfesorMood } from './three/characters';
import type {
  CameraFocus,
  EasterEggId,
  ProjectedPoint,
} from './three/CozySceneManager';
import { resolveActivityStage } from './three/stageSelector';

interface EasterJoke {
  es: string;
  en: string;
}

const EASTER_EGG_JOKES: Record<EasterEggId, { sfx: EasterEggSfxKind; lines: EasterJoke[] }> = {
  easter_prof_boop: {
    sfx: 'boing',
    lines: [
      {
        es: '¡Ey! ¡Despacio, que despeinas al profe!',
        en: "Hey! Easy there, you're messing up the teacher's hair!",
      },
      {
        es: '¡Boing! ¡Oye, mi frente no es un botón!',
        en: "Boing! Hey, my forehead isn't a button!",
      },
      {
        es: '¡Ja, ja! ¿Estabas revisando si estoy despierto?',
        en: "Ha ha! Were you checking if I'm awake?",
      },
    ],
  },
  easter_mug: {
    sfx: 'mug_drop',
    lines: [
      {
        es: '¡Ay, mi taza! ¡Menos mal que ya me la había tomado!',
        en: 'Oh no, my mug! Good thing I already drank it!',
      },
      {
        es: '¡Ups! ¡Otra taza que intenta escapar de la clase!',
        en: 'Oops! Another mug trying to escape class!',
      },
      {
        es: '¡Cuidado! ¡Un alienígena seguro la empujó!',
        en: 'Watch out! An alien definitely pushed it!',
      },
    ],
  },
  easter_lamp: {
    sfx: 'disco',
    lines: [
      {
        es: '¡Oye, que esto es clase, no discoteca!',
        en: 'Hey, this is class, not a disco!',
      },
      {
        es: '¡Fiesta de gramática con luces disco!',
        en: 'Grammar party with disco lights!',
      },
    ],
  },
  easter_window: {
    sfx: 'ufo_dino',
    lines: [
      {
        es: '¡Mira! ¡Un dinosaurio también quiere aprender español!',
        en: 'Look! A dinosaur wants to learn Spanish too!',
      },
      {
        es: '¡Guau! ¡Un platillo volador espiando nuestra clase!',
        en: 'Whoa! A flying saucer spying on our class!',
      },
    ],
  },
  easter_books: {
    sfx: 'book_jingle',
    lines: [
      {
        es: '¡Los libros están tan emocionados que bailan!',
        en: 'The books are so excited they are dancing!',
      },
      {
        es: '¡Cuidado, que los lápices armaron una fiesta!',
        en: 'Watch out, the pencils started a dance party!',
      },
    ],
  },
};

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveData());
  const [view, setView] = useState<'title' | 'lesson'>('title');
  const [unitsModalOpen, setUnitsModalOpen] = useState(false);

  // Dynamic external curriculum manifest + on-demand loaded unit
  const [manifestUnits, setManifestUnits] = useState<UnitManifestItem[]>([]);
  const [manifestLoading, setManifestLoading] = useState(true);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [activeUnit, setActiveUnit] = useState<UnitData | null>(null);
  const [loadingUnitId, setLoadingUnitId] = useState<number | null>(null);
  const [unitLoadError, setUnitLoadError] = useState<string | null>(null);

  const [session, setSession] = useState<UnitSessionState | null>(null);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [sceneViewOnly, setSceneViewOnly] = useState(false);

  // Camera choreography & Profesor Eduardo Soto state
  const [cameraFocus, setCameraFocus] = useState<CameraFocus>('exercise');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [reactionMood, setReactionMood] = useState<'correct' | 'incorrect' | null>(null);
  const [reactionPulse, setReactionPulse] = useState<{
    kind: 'correct' | 'wrong';
    seq: number;
  } | null>(null);
  const [profAnchor, setProfAnchor] = useState<ProjectedPoint>({
    x: 0,
    y: 0,
    visible: false,
  });

  const focusTimerRef = useRef<number | null>(null);
  const moodTimerRef = useRef<number | null>(null);
  const easterTimerRef = useRef<number | null>(null);
  const easterCountersRef = useRef<Record<string, number>>({});
  const zoomStartMsRef = useRef<number>(0);
  const loadSeqRef = useRef<number>(0);
  const didAutostartRef = useRef<boolean>(false);

  // Available Spanish voices for TopHud Voice Picker
  const [availableVoices, setAvailableVoices] = useState<SpanishVoiceOption[]>([]);
  // Active playful easter-egg speech bubble (never touches exercise state!)
  const [easterBubble, setEasterBubble] = useState<EasterJoke | null>(null);

  // State specific to `scene_click_tag` mechanic synced with Three.js Raycaster
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [taggedObjectMap, setTaggedObjectMap] = useState<Record<string, string>>({});

  // Load ONLY lightweight manifest.json at startup (supports 100+ units without bundling)
  const loadManifestList = useCallback(async () => {
    setManifestLoading(true);
    setManifestError(null);
    try {
      const manifest = await fetchManifest();
      setManifestUnits(manifest.units);
    } catch (err) {
      setManifestError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el índice de unidades.'
      );
    } finally {
      setManifestLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadManifestList();
  }, [loadManifestList]);

  // Mobile-friendly audio unlock on first pointer or touch anywhere in the app
  useEffect(() => {
    const unlock = () => voiceManager.unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  // Subscribe to Spanish voices list
  useEffect(() => {
    return voiceManager.subscribeVoices(setAvailableVoices);
  }, []);

  // Subscribe to TTS speaking state for Profesor Eduardo Soto & automatic camera pull-back
  useEffect(() => {
    return voiceManager.subscribeSpeaking((speaking) => {
      setIsSpeaking(speaking);
      if (!speaking) {
        // Pull camera smoothly back to exercise when speech ends (keeping >= 1.6s beat unless user taps)
        const elapsed = performance.now() - zoomStartMsRef.current;
        const remainingMin = Math.max(0, 1650 - elapsed);
        if (focusTimerRef.current !== null) {
          window.clearTimeout(focusTimerRef.current);
        }
        focusTimerRef.current = window.setTimeout(() => {
          setCameraFocus('exercise');
        }, remainingMin);
      }
    });
  }, []);

  // Sync voice mute, preferred voice URI, & persist save data
  useEffect(() => {
    voiceManager.setMuted(save.voiceMuted);
    voiceManager.setPreferredVoiceURI(save.preferredVoiceURI ?? '');
    persistSaveData(save);
  }, [save]);

  const currentManifestItem = useMemo<UnitManifestItem | null>(() => {
    if (manifestUnits.length === 0) return null;
    const id = session?.unitId ?? save.currentUnitId;
    return manifestUnits.find((u) => u.id === id) ?? manifestUnits[0];
  }, [manifestUnits, session?.unitId, save.currentUnitId]);

  const loadingManifestItem = useMemo<UnitManifestItem | null>(() => {
    if (loadingUnitId === null) return null;
    return manifestUnits.find((u) => u.id === loadingUnitId) ?? null;
  }, [manifestUnits, loadingUnitId]);

  const activeExercise = useMemo(() => {
    if (!session || !activeUnit) return null;
    return getActiveExercise(session, activeUnit);
  }, [session, activeUnit]);

  const activeTheorySlide = useMemo(() => {
    if (!session || !activeUnit || session.phase !== 'theory') return null;
    return activeUnit.theorySlides[session.theoryIndex] ?? null;
  }, [session, activeUnit]);

  // Dynamic 3D stage (Wooden Family Tree vs Profession Monigotes)
  const activityStage = useMemo(
    () => resolveActivityStage(activeExercise, activeTheorySlide),
    [activeExercise, activeTheorySlide]
  );

  // Mirror game state & camera focus to document.body datasets for accessibility & verification
  useEffect(() => {
    if (view === 'title') {
      document.body.dataset.state = 'title';
    } else if (session?.phase === 'summary') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
    document.body.dataset.cameraFocus = cameraFocus;
    document.body.dataset.stage = activityStage.kind;
  }, [view, session?.phase, cameraFocus, activityStage.kind]);

  // Determine current 3D diorama scene
  const currentSceneId: SceneId = useMemo(() => {
    if (view === 'title' || !session || !activeUnit) return 'estudio_profesor';
    if (session.phase === 'theory' && activeTheorySlide) {
      return activeTheorySlide.sceneId;
    }
    if (activeExercise) {
      return activeExercise.sceneId;
    }
    return activeUnit.primarySceneId;
  }, [view, session, activeTheorySlide, activeExercise, activeUnit]);

  // Highlighted 3D objects for current exercise
  const targetObjectIds = useMemo(() => {
    if (view !== 'lesson' || !activeExercise) return [];
    if (activeExercise.mechanic === 'scene_click_tag') {
      return activeExercise.targets.map((t) => t.objectId);
    }
    if (activeExercise.mechanic === 'diorama_count') {
      return activeExercise.focusObjectIds;
    }
    return [];
  }, [view, activeExercise]);

  // Trigger camera focus onto Profesor Eduardo Soto with guaranteed <= 2.5s auto-return
  const triggerProfessorCameraFocus = useCallback((maxHoldMs = 2300) => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    zoomStartMsRef.current = performance.now();
    setCameraFocus('professor');
    focusTimerRef.current = window.setTimeout(() => {
      setCameraFocus('exercise');
    }, maxHoldMs);
  }, []);

  // Immediately pull camera back to exercise if the player interacts so they never wait
  const cancelProfessorZoomEarly = useCallback(() => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    setCameraFocus((prev) => (prev === 'professor' ? 'exercise' : prev));
  }, []);

  // Reset exercise-local UI state and trigger strict automatic TTS + camera choreography
  const exerciseRunKey = session
    ? `${session.unitId}-${session.phase}-${session.theoryIndex}-${session.exerciseIndex}-${session.reinforcementIndex}`
    : 'idle';

  useEffect(() => {
    setSolved(false);
    setFeedback(null);
    setReactionMood(null);
    setTaggedObjectMap({});
    setSceneViewOnly(false);

    if (view !== 'lesson' || !session || !activeUnit) {
      voiceManager.cancelSpeech();
      setSelectedObjectId(null);
      setCameraFocus('exercise');
      return;
    }

    if (session.phase === 'theory' && activeTheorySlide) {
      setSelectedObjectId(null);
      triggerProfessorCameraFocus(2400);
      voiceManager.speakPrompt(
        activeTheorySlide.spokenEs,
        activeTheorySlide.attentionEs
      );
      return;
    }

    if (
      (session.phase === 'exercise' || session.phase === 'reinforcement') &&
      activeExercise
    ) {
      if (activeExercise.mechanic === 'scene_click_tag') {
        setSelectedObjectId(activeExercise.targets[0]?.objectId ?? null);
      } else {
        setSelectedObjectId(null);
      }
      const attentionToRead =
        !activeExercise.isFinalTest && session.phase !== 'reinforcement'
          ? activeExercise.attentionEs
          : undefined;
      triggerProfessorCameraFocus(2300);
      voiceManager.speakPrompt(activeExercise.promptEs, attentionToRead);
      return;
    }

    if (session.phase === 'summary') {
      setSelectedObjectId(null);
      setCameraFocus('professor');
      voiceManager.playUnitCompleteFanfare();
      voiceManager.speakPrompt(
        `¡Unidad ${activeUnit.id} completada! Excelente dominio de ${activeUnit.titleEs}.`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, exerciseRunKey]);

  const openLoadedUnit = useCallback(
    (unit: UnitData, jumpToExerciseIndex?: number) => {
      const baseSession = createUnitSession(unit);
      const nextSession: UnitSessionState =
        typeof jumpToExerciseIndex === 'number' &&
        jumpToExerciseIndex >= 0 &&
        jumpToExerciseIndex < unit.exercises.length
          ? {
              ...baseSession,
              phase: 'exercise',
              exerciseIndex: jumpToExerciseIndex,
            }
          : baseSession;

      setActiveUnit(unit);
      setSession(nextSession);
      setView('lesson');
      setUnitsModalOpen(false);
      setUnitLoadError(null);
      setSave((prev) => ({ ...prev, currentUnitId: unit.id }));
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    []
  );

  // Dynamically fetch unit JSON on demand (instant if already cached in memory!)
  const startUnit = useCallback(
    async (unitId: number, jumpToExerciseIndex?: number) => {
      const reqSeq = ++loadSeqRef.current;
      setUnitLoadError(null);

      const cached = getCachedUnit(unitId);
      if (cached) {
        openLoadedUnit(cached, jumpToExerciseIndex);
        return;
      }

      setLoadingUnitId(unitId);
      try {
        const unit = await fetchUnitById(unitId, manifestUnits);
        if (loadSeqRef.current !== reqSeq) return;
        openLoadedUnit(unit, jumpToExerciseIndex);
      } catch (err) {
        if (loadSeqRef.current !== reqSeq) return;
        setUnitLoadError(
          err instanceof Error
            ? err.message
            : `No se pudo descargar la unidad ${unitId}.`
        );
      } finally {
        if (loadSeqRef.current === reqSeq) {
          setLoadingUnitId(null);
        }
      }
    },
    [manifestUnits, openLoadedUnit]
  );

  // Support ?autostart=1 (and optional ?unit=N&ex=M for direct lesson jump to any manifest unit)
  useEffect(() => {
    if (didAutostartRef.current || manifestUnits.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      didAutostartRef.current = true;
      const unitParam = Number(params.get('unit'));
      const exParam = params.get('ex');
      const matchedUnit = Number.isFinite(unitParam)
        ? manifestUnits.find((u) => u.id === unitParam || u.number === unitParam)
        : undefined;
      const targetUnit =
        matchedUnit?.id ??
        manifestUnits.find((u) => u.id === save.currentUnitId)?.id ??
        manifestUnits[0].id;
      const exIndex =
        exParam !== null && Number.isFinite(Number(exParam))
          ? Number(exParam) - 1
          : undefined;
      void startUnit(targetUnit, exIndex);
    }
  }, [manifestUnits, save.currentUnitId, startUnit]);

  const handleStartCurrentOrNextUnit = useCallback(() => {
    if (manifestUnits.length === 0) return;
    const firstIncomplete =
      manifestUnits.find((u) => {
        const p = save.units[u.id];
        return !p || p.completedIds.length < u.exerciseCount;
      }) ?? manifestUnits[0];
    const currentManifest = manifestUnits.find((u) => u.id === save.currentUnitId);
    const currentProg = currentManifest ? save.units[currentManifest.id] : undefined;
    const targetId =
      currentManifest &&
      currentProg &&
      currentProg.completedIds.length < currentManifest.exerciseCount
        ? currentManifest.id
        : firstIncomplete.id;
    void startUnit(targetId);
  }, [manifestUnits, save.currentUnitId, save.units, startUnit]);

  const pulseProfesorMood = useCallback((mood: 'correct' | 'incorrect') => {
    setReactionMood(mood);
    setReactionPulse((prev) => ({
      kind: mood === 'correct' ? 'correct' : 'wrong',
      seq: (prev?.seq ?? 0) + 1,
    }));
    if (moodTimerRef.current !== null) {
      window.clearTimeout(moodTimerRef.current);
    }
    moodTimerRef.current = window.setTimeout(() => {
      setReactionMood(null);
    }, 1700);
  }, []);

  const handleWrong = useCallback(
    (msgEs: string) => {
      if (!activeExercise || solved) return;
      cancelProfessorZoomEarly();
      const spoken = voiceManager.speakRetry();
      pulseProfesorMood('incorrect');
      setSession((prev) =>
        prev ? recordWrongAttempt(prev, activeExercise.id) : prev
      );
      setSave((prev) => ({ ...prev, streak: 0 }));
      setFeedback({
        kind: 'wrong',
        headline: spoken,
        detailEs: msgEs,
        detailEn: 'Check the grammar rule and try again.',
      });
    },
    [activeExercise, solved, cancelProfessorZoomEarly, pulseProfesorMood]
  );

  const handleSolved = useCallback(
    (accentNotice?: string) => {
      if (!activeExercise || solved || !session || !activeUnit) return;
      cancelProfessorZoomEarly();
      const spoken = voiceManager.speakConfirm();
      pulseProfesorMood('correct');
      const missingAccentOnly = Boolean(accentNotice);
      const nextSession = recordExerciseSolved(
        session,
        activeExercise.id,
        missingAccentOnly
      );
      setSession(nextSession);
      setSolved(true);

      setFeedback({
        kind: missingAccentOnly ? 'accent_warning' : 'correct',
        headline: spoken,
        detailEs: accentNotice
          ? `${accentNotice} ${activeExercise.explanationEs}`
          : activeExercise.explanationEs,
        detailEn: activeExercise.explanationEn,
      });

      setSave((prev) => {
        const uProg = prev.units[activeUnit.id] ?? {
          completedIds: [],
          bestScore: 0,
          stars: 0,
        };
        const completedIds = uProg.completedIds.includes(activeExercise.id)
          ? uProg.completedIds
          : [...uProg.completedIds, activeExercise.id];
        const nextStreak = prev.streak + 1;
        const earnedDelta = nextSession.sessionScore - session.sessionScore;
        return {
          ...prev,
          totalScore: prev.totalScore + earnedDelta,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          units: {
            ...prev.units,
            [activeUnit.id]: {
              ...uProg,
              completedIds,
              bestScore: Math.max(uProg.bestScore, nextSession.sessionScore),
            },
          },
        };
      });
    },
    [activeExercise, solved, session, activeUnit, cancelProfessorZoomEarly, pulseProfesorMood]
  );

  const handleNextAfterSolved = useCallback(() => {
    if (!session || !activeUnit) return;
    voiceManager.playSoftClick();
    const next = advanceAfterSolved(session, activeUnit);
    setSession(next);

    if (next.phase === 'summary') {
      const stars = calculateStars(
        next.firstTryCorrectIds.length,
        activeUnit.exercises.length
      );
      setSave((prev) => {
        const uProg = prev.units[activeUnit.id] ?? {
          completedIds: [],
          bestScore: 0,
          stars: 0,
        };
        return {
          ...prev,
          units: {
            ...prev.units,
            [activeUnit.id]: {
              completedIds: activeUnit.exercises.map((e) => e.id),
              bestScore: Math.max(uProg.bestScore, next.sessionScore),
              stars: Math.max(uProg.stars, stars),
              completedAt: new Date().toISOString(),
            },
          },
        };
      });
    }
  }, [session, activeUnit]);

  const handleSceneObjectClick = useCallback(
    (objectId: string) => {
      cancelProfessorZoomEarly();
      if (view !== 'lesson' || !activeExercise || solved) return;
      if (activeExercise.mechanic === 'scene_click_tag') {
        const exists = activeExercise.targets.some((t) => t.objectId === objectId);
        if (exists && !taggedObjectMap[objectId]) {
          voiceManager.playSoftClick();
          setSelectedObjectId(objectId);
        }
      }
    },
    [view, activeExercise, solved, taggedObjectMap, cancelProfessorZoomEarly]
  );

  // Playful 3D classroom easter egg handler — NEVER modifies or submits the active exercise!
  const handleEasterEggTrigger = useCallback(
    (eggId: EasterEggId, variant?: 'dino' | 'ufo') => {
      voiceManager.unlockAudio();
      const spec = EASTER_EGG_JOKES[eggId];
      if (!spec) return;

      let chosen: EasterJoke;
      if (eggId === 'easter_window' && variant) {
        chosen = variant === 'ufo' ? spec.lines[1] : spec.lines[0];
      } else {
        const count = easterCountersRef.current[eggId] ?? 0;
        chosen = spec.lines[count % spec.lines.length];
        easterCountersRef.current[eggId] = count + 1;
      }

      document.body.dataset.lastEasterEgg = eggId;
      voiceManager.speakEasterEgg(chosen.es, spec.sfx);
      setEasterBubble(chosen);
      if (easterTimerRef.current !== null) {
        window.clearTimeout(easterTimerRef.current);
      }
      easterTimerRef.current = window.setTimeout(() => {
        setEasterBubble(null);
      }, 3400);
    },
    []
  );

  const handlePickSceneTag = useCallback(
    (tag: string) => {
      cancelProfessorZoomEarly();
      if (!activeExercise || activeExercise.mechanic !== 'scene_click_tag' || solved) {
        return;
      }
      const target =
        activeExercise.targets.find((t) => t.objectId === selectedObjectId) ??
        activeExercise.targets.find((t) => !taggedObjectMap[t.objectId]);
      if (!target) return;

      if (tag === target.correctTag) {
        const nextMap = { ...taggedObjectMap, [target.objectId]: tag };
        setTaggedObjectMap(nextMap);
        const remaining = activeExercise.targets.find((t) => !nextMap[t.objectId]);
        if (remaining) {
          voiceManager.playSoftClick();
          setSelectedObjectId(remaining.objectId);
          setFeedback({
            kind: 'correct',
            headline: `¡Bien! ${tag} ${target.labelEs}`,
            detailEs: `Ahora selecciona "${remaining.labelEs}" en la escena 3D.`,
            detailEn: `Now select "${remaining.labelEn}" in the 3D scene.`,
          });
        } else {
          setSelectedObjectId(null);
          handleSolved();
        }
      } else {
        handleWrong(
          `Revisa el género o regla de "${target.labelEs}". "${tag}" no corresponde.`
        );
      }
    },
    [
      activeExercise,
      solved,
      selectedObjectId,
      taggedObjectMap,
      handleSolved,
      handleWrong,
      cancelProfessorZoomEarly,
    ]
  );

  const overallPercent = useMemo(() => {
    const total = manifestUnits.reduce((acc, u) => acc + u.exerciseCount, 0);
    const done = manifestUnits.reduce(
      (acc, u) => acc + Math.min(u.exerciseCount, save.units[u.id]?.completedIds.length ?? 0),
      0
    );
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [manifestUnits, save.units]);

  const nextManifestUnit = useMemo<UnitManifestItem | null>(() => {
    if (!activeUnit || manifestUnits.length === 0) return null;
    const idx = manifestUnits.findIndex((u) => u.id === activeUnit.id);
    if (idx < 0 || idx + 1 >= manifestUnits.length) return null;
    return manifestUnits[idx + 1];
  }, [activeUnit, manifestUnits]);

  const hudBlockLabel = useMemo(() => {
    if (!session) return undefined;
    if (session.phase === 'theory') return 'Pizarra';
    if (session.phase === 'reinforcement') return 'Refuerzo';
    if (session.phase === 'summary') return 'Completada';
    if (activeExercise?.block === 'exceptions') return 'Excepciones';
    if (activeExercise?.block === 'final') return 'Prueba Final';
    return 'Práctica';
  }, [session, activeExercise]);

  const hudProgressText = useMemo(() => {
    if (!session || !activeUnit) return undefined;
    if (session.phase === 'theory') {
      return `${session.theoryIndex + 1}/${activeUnit.theorySlides.length}`;
    }
    if (session.phase === 'exercise') {
      return `${session.exerciseIndex + 1}/${activeUnit.exercises.length}`;
    }
    if (session.phase === 'reinforcement') {
      return `${session.reinforcementIndex + 1}/${session.reinforcementQueue.length}`;
    }
    return '100%';
  }, [session, activeUnit]);

  // Derived Profesor Eduardo Soto animation mood
  const activeProfMood: ProfesorMood = useMemo(() => {
    if (reactionMood) return reactionMood;
    if (isSpeaking) return 'speaking';
    return 'idle';
  }, [reactionMood, isSpeaking]);

  // Subtle contextual speech bubble next to Profesor Eduardo Soto (easter egg jokes override temporarily)
  const professorBubble = useMemo<{ es: string; en?: string; isEgg?: boolean }>(() => {
    if (easterBubble && !sceneViewOnly) {
      return { es: easterBubble.es, en: easterBubble.en, isEgg: true };
    }
    if (view !== 'lesson' || !session || sceneViewOnly) return { es: '' };
    if (feedback) return { es: feedback.headline };
    if (session.phase === 'theory') {
      return { es: '¡Fíjate bien en esta regla de la pizarra!' };
    }
    if (activeExercise) {
      if (activityStage.kind === 'family_tree') {
        return { es: '¡Observa el árbol de monigotes y completa la frase!' };
      }
      if (activeExercise.mechanic === 'scene_click_tag') {
        return { es: '¡Toca cada figura 3D y elige la etiqueta correcta!' };
      }
      if (activeExercise.mechanic === 'word_transform') {
        return { es: '¡Construye la palabra con las fichas o tu teclado!' };
      }
      if (activeExercise.mechanic === 'spot_the_error') {
        return { es: '¡Encuentra la trampa escondida en la frase!' };
      }
      return { es: '¡Escucha con atención y resuelve el reto!' };
    }
    return { es: '' };
  }, [easterBubble, view, session, sceneViewOnly, feedback, activeExercise, activityStage.kind]);

  const canToggleSceneView =
    view === 'lesson' &&
    Boolean(session) &&
    (session?.phase === 'exercise' || session?.phase === 'reinforcement');

  const hudUnitLabel = activeUnit
    ? `${activeUnit.code}: ${activeUnit.titleEs}`
    : currentManifestItem
      ? `${currentManifestItem.code}: ${currentManifestItem.titleEs}`
      : 'Estudio Español';

  return (
    <div className="relative w-full h-[100dvh] overflow-hidden">
      {/* 3D Cozy Diorama Canvas */}
      <CozyViewport
        sceneId={currentSceneId}
        lessonMode={view === 'lesson'}
        activityStage={activityStage}
        cameraFocus={cameraFocus}
        profMood={activeProfMood}
        reactionPulse={reactionPulse}
        targetObjectIds={targetObjectIds}
        selectedObjectId={selectedObjectId}
        taggedObjectMap={taggedObjectMap}
        onObjectClick={handleSceneObjectClick}
        onEasterEggTrigger={handleEasterEggTrigger}
        onCanvasInteract={cancelProfessorZoomEarly}
        onProfesorAnchorChange={setProfAnchor}
        interactivePinsVisible={
          view === 'lesson' &&
          Boolean(activeExercise) &&
          (activeExercise?.mechanic === 'scene_click_tag' ||
            activeExercise?.mechanic === 'diorama_count')
        }
      />

      {/* Subtle speech bubble beside Profesor Eduardo Soto */}
      <ProfessorSpeechBubble
        textEs={professorBubble.es}
        textEn={professorBubble.en}
        englishSubtitles={save.englishSubtitles}
        isEasterEgg={Boolean(professorBubble.isEgg)}
        anchor={profAnchor}
        visible={
          (view === 'lesson' || Boolean(easterBubble)) &&
          !unitsModalOpen &&
          !sceneViewOnly &&
          session?.phase !== 'summary'
        }
        isSpeaking={isSpeaking}
      />

      {/* Always-visible Compact Top HUD */}
      <TopHud
        mode={view}
        unitLabel={hudUnitLabel}
        blockLabel={hudBlockLabel}
        progressText={hudProgressText}
        score={save.totalScore}
        streak={save.streak}
        englishSubtitles={save.englishSubtitles}
        voiceMuted={save.voiceMuted}
        availableVoices={availableVoices}
        preferredVoiceURI={save.preferredVoiceURI ?? ''}
        canRepeatAudio={view === 'lesson'}
        canToggleSceneView={canToggleSceneView}
        sceneViewOnly={sceneViewOnly}
        onGoHome={() => {
          voiceManager.cancelSpeech();
          setView('title');
        }}
        onOpenUnits={() => setUnitsModalOpen(true)}
        onToggleEnglish={() =>
          setSave((prev) => ({
            ...prev,
            englishSubtitles: !prev.englishSubtitles,
          }))
        }
        onToggleMute={() =>
          setSave((prev) => ({ ...prev, voiceMuted: !prev.voiceMuted }))
        }
        onSelectVoice={(voiceURI) =>
          setSave((prev) => ({ ...prev, preferredVoiceURI: voiceURI }))
        }
        onPreviewVoice={(voiceURI) => {
          voiceManager.previewVoice(voiceURI);
        }}
        onRepeatAudio={() => {
          voiceManager.unlockAudio();
          triggerProfessorCameraFocus(2300);
          voiceManager.repeatLast();
        }}
        onToggleSceneView={() => {
          cancelProfessorZoomEarly();
          setSceneViewOnly((v) => !v);
        }}
      />

      {/* Subtle Portrait Mobile Orientation Hint */}
      <PortraitHintBanner englishSubtitles={save.englishSubtitles} />

      {/* Title Screen Overlay */}
      {view === 'title' && (
        <TitleScreen
          activeUnit={currentManifestItem}
          totalUnits={manifestUnits.length}
          loadingManifest={manifestLoading}
          loadingUnit={loadingUnitId !== null}
          errorMessage={manifestError || unitLoadError}
          overallPercent={overallPercent}
          englishSubtitles={save.englishSubtitles}
          onStartLesson={handleStartCurrentOrNextUnit}
          onOpenUnits={() => setUnitsModalOpen(true)}
          onRetryManifest={() => void loadManifestList()}
        />
      )}

      {/* Brief diegetic loading overlay while an uncached unit JSON is fetched */}
      {loadingUnitId !== null && !unitsModalOpen && view === 'lesson' && (
        <div
          role="status"
          aria-live="polite"
          data-testid="unit-loading-overlay"
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#1b140f]/45 px-4"
        >
          <div className="flex items-center gap-3 rounded-xl bg-[#faf3e4] border-2 border-[#7c593e] px-5 py-3.5 shadow-2xl">
            <Loader2 className="w-5 h-5 animate-spin text-[#b85a3a]" />
            <div>
              <p className="font-display text-sm sm:text-base font-bold text-[#2b2019]">
                Cargando clase...
              </p>
              {loadingManifestItem && (
                <p className="text-xs text-[#6f5744]">
                  {loadingManifestItem.code} · {loadingManifestItem.titleEs}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking unit download error toast inside lesson view */}
      {unitLoadError && view === 'lesson' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 rounded-lg bg-[#f9e1dc] border border-[#c46a47] px-4 py-2 text-xs text-[#7a291a] shadow-lg flex items-center gap-3">
          <span>{unitLoadError}</span>
          <button
            type="button"
            onClick={() => setUnitLoadError(null)}
            className="font-semibold underline hover:no-underline"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Lesson Mode: Block 1 Theory Chalkboard */}
      {view === 'lesson' &&
        activeUnit &&
        session?.phase === 'theory' &&
        activeTheorySlide && (
          <div
            onPointerDown={cancelProfessorZoomEarly}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-3 pb-3 sm:px-5 sm:pb-4"
          >
            <TheoryChalkboard
              unitTitleEs={`${activeUnit.code} · ${activeUnit.titleEs}`}
              slide={activeTheorySlide}
              slideIndex={session.theoryIndex}
              totalSlides={activeUnit.theorySlides.length}
              englishSubtitles={save.englishSubtitles}
              onPrev={() => {
                voiceManager.playSoftClick();
                setSession((prev) => (prev ? previousTheorySlide(prev) : prev));
              }}
              onNext={() => {
                voiceManager.playSoftClick();
                setSession((prev) =>
                  prev ? advanceTheorySlide(prev, activeUnit) : prev
                );
              }}
            />
          </div>
        )}

      {/* Lesson Mode: Interactive Exercise Dock (Blocks 2, 3, 4 & Reinforcement) */}
      {view === 'lesson' &&
        activeUnit &&
        session &&
        (session.phase === 'exercise' || session.phase === 'reinforcement') &&
        activeExercise && (
          <ExerciseDock
            exercise={activeExercise}
            isReinforcement={session.phase === 'reinforcement'}
            englishSubtitles={save.englishSubtitles}
            solved={solved}
            feedback={feedback}
            collapsed={sceneViewOnly}
            selectedObjectId={selectedObjectId}
            taggedObjectMap={taggedObjectMap}
            onSelectObject={handleSceneObjectClick}
            onPickSceneTag={handlePickSceneTag}
            onWrong={handleWrong}
            onSolved={handleSolved}
            onNext={handleNextAfterSolved}
            onExpandFromSceneView={() => setSceneViewOnly(false)}
            onUserInteract={cancelProfessorZoomEarly}
          />
        )}

      {/* Lesson Mode: Unit Complete Mastery Summary */}
      {view === 'lesson' && activeUnit && session?.phase === 'summary' && (
        <UnitSummaryModal
          unit={activeUnit}
          stars={calculateStars(
            session.firstTryCorrectIds.length,
            activeUnit.exercises.length
          )}
          sessionScore={session.sessionScore}
          firstTryCount={session.firstTryCorrectIds.length}
          totalExercises={activeUnit.exercises.length}
          reinforcedCount={session.missedIds.length}
          hasNextUnit={Boolean(nextManifestUnit)}
          englishSubtitles={save.englishSubtitles}
          onReplay={() => void startUnit(activeUnit.id)}
          onNextUnit={() => {
            if (nextManifestUnit) {
              void startUnit(nextManifestUnit.id);
            }
          }}
          onOpenUnits={() => setUnitsModalOpen(true)}
        />
      )}

      {/* Units Selector Overlay (loads dynamically from manifest.json — ready for 105+ units) */}
      {unitsModalOpen && (
        <UnitsDrawer
          units={manifestUnits}
          loadingUnitId={loadingUnitId}
          save={save}
          englishSubtitles={save.englishSubtitles}
          onSelectUnit={(id) => void startUnit(id)}
          onResetUnit={(unitId) => {
            voiceManager.playSoftClick();
            setSave((prev) => resetUnitInSave(prev, unitId));
          }}
          onClose={() => setUnitsModalOpen(false)}
        />
      )}
    </div>
  );
}
