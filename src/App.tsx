import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { voiceManager } from './audio/voiceManager';
import { CozyViewport } from './components/CozyViewport';
import { ExerciseDock, type FeedbackState } from './components/ExerciseDock';
import { PortraitHintBanner } from './components/PortraitHintBanner';
import { ProfessorSpeechBubble } from './components/ProfessorSpeechBubble';
import { TheoryChalkboard } from './components/TheoryChalkboard';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { UnitSummaryModal } from './components/UnitSummaryModal';
import { UnitsDrawer } from './components/UnitsDrawer';
import type { PlayerSaveData, SceneId } from './data/types';
import { getUnitById, UNITS } from './data/units';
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
import type { CameraFocus, ProjectedPoint } from './three/CozySceneManager';
import { resolveActivityStage } from './three/stageSelector';

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveData());
  const [view, setView] = useState<'title' | 'lesson'>('title');
  const [unitsModalOpen, setUnitsModalOpen] = useState(false);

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
  const zoomStartMsRef = useRef<number>(0);

  // State specific to `scene_click_tag` mechanic synced with Three.js Raycaster
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [taggedObjectMap, setTaggedObjectMap] = useState<Record<string, string>>({});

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

  // Sync voice mute setting & persist save data
  useEffect(() => {
    voiceManager.setMuted(save.voiceMuted);
    persistSaveData(save);
  }, [save]);

  const activeUnit = useMemo(() => {
    const id = session?.unitId ?? save.currentUnitId;
    return getUnitById(id);
  }, [session?.unitId, save.currentUnitId]);

  const activeExercise = useMemo(() => {
    if (!session) return null;
    return getActiveExercise(session, activeUnit);
  }, [session, activeUnit]);

  const activeTheorySlide = useMemo(() => {
    if (!session || session.phase !== 'theory') return null;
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
    if (view === 'title' || !session) return 'estudio_profesor';
    if (session.phase === 'theory' && activeTheorySlide) {
      return activeTheorySlide.sceneId;
    }
    if (activeExercise) {
      return activeExercise.sceneId;
    }
    return activeUnit.primarySceneId;
  }, [view, session, activeTheorySlide, activeExercise, activeUnit.primarySceneId]);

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

    if (view !== 'lesson' || !session) {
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

  const startUnit = useCallback((unitId: number, jumpToExerciseIndex?: number) => {
    const unit = getUnitById(unitId);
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

    setSession(nextSession);
    setView('lesson');
    setUnitsModalOpen(false);
    setSave((prev) => ({ ...prev, currentUnitId: unitId }));
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  // Support ?autostart=1 (and optional ?unit=1&ex=8 for direct lesson jump)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const unitParam = Number(params.get('unit'));
      const exParam = params.get('ex');
      const targetUnit =
        Number.isFinite(unitParam) && unitParam >= 1 && unitParam <= UNITS.length
          ? unitParam
          : save.currentUnitId || 1;
      const exIndex =
        exParam !== null && Number.isFinite(Number(exParam))
          ? Number(exParam) - 1
          : undefined;
      startUnit(targetUnit, exIndex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartCurrentOrNextUnit = useCallback(() => {
    const firstIncomplete =
      UNITS.find((u) => {
        const p = save.units[u.id];
        return !p || p.completedIds.length < u.exercises.length;
      }) ?? UNITS[0];
    const currentProg = save.units[save.currentUnitId];
    const currentUnitData = getUnitById(save.currentUnitId);
    const targetId =
      currentProg && currentProg.completedIds.length < currentUnitData.exercises.length
        ? save.currentUnitId
        : firstIncomplete.id;
    startUnit(targetId);
  }, [save.currentUnitId, save.units, startUnit]);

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
      if (!activeExercise || solved || !session) return;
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
    [activeExercise, solved, session, activeUnit.id, cancelProfessorZoomEarly, pulseProfesorMood]
  );

  const handleNextAfterSolved = useCallback(() => {
    if (!session) return;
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
    const total = UNITS.reduce((acc, u) => acc + u.exercises.length, 0);
    const done = UNITS.reduce(
      (acc, u) => acc + (save.units[u.id]?.completedIds.length ?? 0),
      0
    );
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }, [save.units]);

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
    if (!session) return undefined;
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

  // Subtle contextual speech bubble next to Profesor Eduardo Soto
  const professorBubbleText = useMemo(() => {
    if (view !== 'lesson' || !session || sceneViewOnly) return '';
    if (feedback) return feedback.headline;
    if (session.phase === 'theory') {
      return '¡Fíjate bien en esta regla de la pizarra!';
    }
    if (activeExercise) {
      if (activityStage.kind === 'family_tree') {
        return '¡Observa el árbol de monigotes y completa la frase!';
      }
      if (activeExercise.mechanic === 'scene_click_tag') {
        return '¡Toca cada figura 3D y elige la etiqueta correcta!';
      }
      if (activeExercise.mechanic === 'word_transform') {
        return '¡Construye la palabra con las fichas o tu teclado!';
      }
      if (activeExercise.mechanic === 'spot_the_error') {
        return '¡Encuentra la trampa escondida en la frase!';
      }
      return '¡Escucha con atención y resuelve el reto!';
    }
    return '';
  }, [view, session, sceneViewOnly, feedback, activeExercise, activityStage.kind]);

  const canToggleSceneView =
    view === 'lesson' &&
    Boolean(session) &&
    (session?.phase === 'exercise' || session?.phase === 'reinforcement');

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
        textEs={professorBubbleText}
        anchor={profAnchor}
        visible={view === 'lesson' && !unitsModalOpen && !sceneViewOnly && session?.phase !== 'summary'}
        isSpeaking={isSpeaking}
      />

      {/* Always-visible Compact Top HUD */}
      <TopHud
        mode={view}
        unitLabel={`${activeUnit.code}: ${activeUnit.titleEs}`}
        blockLabel={hudBlockLabel}
        progressText={hudProgressText}
        score={save.totalScore}
        streak={save.streak}
        englishSubtitles={save.englishSubtitles}
        voiceMuted={save.voiceMuted}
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
          activeUnit={getUnitById(save.currentUnitId)}
          overallPercent={overallPercent}
          englishSubtitles={save.englishSubtitles}
          onStartLesson={handleStartCurrentOrNextUnit}
          onOpenUnits={() => setUnitsModalOpen(true)}
        />
      )}

      {/* Lesson Mode: Block 1 Theory Chalkboard */}
      {view === 'lesson' && session?.phase === 'theory' && activeTheorySlide && (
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
      {view === 'lesson' && session?.phase === 'summary' && (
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
          hasNextUnit={activeUnit.id < UNITS.length}
          englishSubtitles={save.englishSubtitles}
          onReplay={() => startUnit(activeUnit.id)}
          onNextUnit={() => startUnit(Math.min(UNITS.length, activeUnit.id + 1))}
          onOpenUnits={() => setUnitsModalOpen(true)}
        />
      )}

      {/* Units Selector Overlay (all 5 units freely open from the start) */}
      {unitsModalOpen && (
        <UnitsDrawer
          units={UNITS}
          save={save}
          englishSubtitles={save.englishSubtitles}
          onSelectUnit={(id) => startUnit(id)}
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
