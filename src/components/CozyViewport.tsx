import { useEffect, useRef, useState } from 'react';
import type { SceneId } from '../data/types';
import type { ProfesorMood } from '../three/characters';
import {
  CozySceneManager,
  type ActivityStageConfig,
  type CameraFocus,
  type EasterEggId,
  type ProjectedAnchor,
  type ProjectedPoint,
} from '../three/CozySceneManager';

interface CozyViewportProps {
  sceneId: SceneId;
  lessonMode: boolean;
  activityStage: ActivityStageConfig;
  cameraFocus: CameraFocus;
  profMood: ProfesorMood;
  reactionPulse: { kind: 'correct' | 'wrong'; seq: number } | null;
  targetObjectIds: string[];
  selectedObjectId: string | null;
  taggedObjectMap: Record<string, string>;
  onObjectClick?: (objectId: string) => void;
  onEasterEggTrigger?: (eggId: EasterEggId, variant?: 'dino' | 'ufo') => void;
  onCanvasInteract?: () => void;
  onProfesorAnchorChange?: (anchor: ProjectedPoint) => void;
  interactivePinsVisible?: boolean;
}

export function CozyViewport({
  sceneId,
  lessonMode,
  activityStage,
  cameraFocus,
  profMood,
  reactionPulse,
  targetObjectIds,
  selectedObjectId,
  taggedObjectMap,
  onObjectClick,
  onEasterEggTrigger,
  onCanvasInteract,
  onProfesorAnchorChange,
  interactivePinsVisible = false,
}: CozyViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<CozySceneManager | null>(null);
  const onClickRef = useRef(onObjectClick);
  onClickRef.current = onObjectClick;
  const onEasterEggRef = useRef(onEasterEggTrigger);
  onEasterEggRef.current = onEasterEggTrigger;
  const onInteractRef = useRef(onCanvasInteract);
  onInteractRef.current = onCanvasInteract;
  const onProfAnchorRef = useRef(onProfesorAnchorChange);
  onProfAnchorRef.current = onProfesorAnchorChange;

  const [anchors, setAnchors] = useState<ProjectedAnchor[]>([]);
  const [contextLost, setContextLost] = useState(false);
  const [sceneFade, setSceneFade] = useState(false);
  const prevSceneRef = useRef<SceneId>(sceneId);

  // Mount Three.js renderer exactly once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const mgr = new CozySceneManager(el, {
      onObjectClick: (objectId) => {
        onInteractRef.current?.();
        onClickRef.current?.(objectId);
      },
      onEasterEggTrigger: (eggId, variant) => {
        onInteractRef.current?.();
        onEasterEggRef.current?.(eggId, variant);
      },
      onAnchorsUpdate: (nextAnchors) => {
        setAnchors(nextAnchors);
      },
      onProfesorAnchorUpdate: (anchor) => {
        onProfAnchorRef.current?.(anchor);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    managerRef.current = mgr;

    return () => {
      mgr.dispose();
      managerRef.current = null;
    };
  }, []);

  // Sync lesson mode (corner Profesor Eduardo Soto vs title screen hero)
  useEffect(() => {
    managerRef.current?.setLessonMode(lessonMode);
  }, [lessonMode]);

  // Switch scene smoothly when sceneId changes
  useEffect(() => {
    const mgr = managerRef.current;
    if (!mgr) return;
    if (prevSceneRef.current !== sceneId) {
      prevSceneRef.current = sceneId;
      setSceneFade(true);
      const t1 = window.setTimeout(() => {
        mgr.setScene(sceneId, false);
      }, 90);
      const t2 = window.setTimeout(() => {
        setSceneFade(false);
      }, 240);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    } else {
      mgr.setScene(sceneId, true);
    }
  }, [sceneId]);

  // Sync dynamic monigotes / 3D wooden family tree stage
  const stageKey =
    activityStage.kind === 'professions'
      ? `prof:${activityStage.figures.map((f) => `${f.role}:${f.objectId ?? ''}`).join(',')}`
      : activityStage.kind;

  useEffect(() => {
    managerRef.current?.setActivityStage(activityStage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageKey]);

  // Sync smooth 0.65s camera choreography ('professor' <-> 'exercise')
  useEffect(() => {
    managerRef.current?.setCameraFocus(cameraFocus, false);
  }, [cameraFocus, lessonMode]);

  // Sync Profesor Eduardo Soto animation mood
  useEffect(() => {
    managerRef.current?.setProfesorMood(profMood);
  }, [profMood]);

  // Trigger celebratory hop or gentle retry reaction
  useEffect(() => {
    if (!reactionPulse) return;
    if (reactionPulse.kind === 'correct') {
      managerRef.current?.triggerCorrectReaction();
    } else {
      managerRef.current?.triggerWrongReaction();
    }
  }, [reactionPulse]);

  // Sync interactive 3D object highlights
  const targetKey = targetObjectIds.join('|');
  const taggedKey = Object.keys(taggedObjectMap).sort().join('|');

  useEffect(() => {
    const mgr = managerRef.current;
    if (!mgr) return;
    mgr.setInteractionHighlights(
      targetObjectIds,
      selectedObjectId,
      Object.keys(taggedObjectMap)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId, stageKey, targetKey, selectedObjectId, taggedKey]);

  const showPins = interactivePinsVisible && cameraFocus === 'exercise' && anchors.length > 0;

  return (
    <div
      onPointerDown={() => onInteractRef.current?.()}
      className="fixed inset-0 z-0 overflow-hidden bg-[#2b211a]"
    >
      {/* Dedicated isolated mount node for WebGL canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Soft warm vignette at screen edges for cozy framing */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          boxShadow: 'inset 0 0 80px rgba(28, 18, 10, 0.36)',
        }}
      />

      {/* Diegetic 3D-projected clickable object pins during 3D inspection exercises */}
      {showPins && (
        <div className="pointer-events-none fixed inset-0 z-10">
          {anchors.map((a) => {
            if (!a.visible) return null;
            const assignedTag = taggedObjectMap[a.objectId];
            const isSelected = selectedObjectId === a.objectId;
            return (
              <button
                key={a.objectId}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInteractRef.current?.();
                  onObjectClick?.(a.objectId);
                }}
                aria-label={`Objeto 3D: ${a.label}${assignedTag ? `, etiquetado ${assignedTag}` : ''}`}
                style={{
                  transform: `translate3d(${Math.round(a.x)}px, ${Math.round(a.y)}px, 0) translate(-50%, -100%)`,
                }}
                className={`pointer-events-auto absolute top-0 left-0 px-2.5 py-1 rounded-md text-xs font-semibold tracking-tight transition-colors shadow-md border whitespace-nowrap ${
                  assignedTag
                    ? 'bg-[#2f664a] text-[#fdf8ee] border-[#9fd4b6]'
                    : isSelected
                      ? 'bg-[#c97a2e] text-[#fffdf8] border-[#ffe3a3] ring-2 ring-[#ffe3a3]'
                      : 'bg-[#fdf7ea]/95 text-[#2d2119] border-[#b7946e] hover:bg-[#fff3d6]'
                }`}
              >
                {assignedTag ? `${assignedTag} ${a.label}` : a.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Brief warm fade veil during scene transitions */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 bg-[#231912] transition-opacity duration-200 ${
          sceneFade ? 'opacity-65' : 'opacity-0'
        }`}
      />

      {/* WebGL context-lost fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2b211a] text-[#f7eee0] p-6">
          <div className="max-w-sm text-center">
            <p className="font-display text-xl mb-2">Escena 3D en pausa</p>
            <p className="text-sm text-[#d9c7b0]">
              El contexto gráfico se está restaurando. Puedes seguir practicando sin perder progreso.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
