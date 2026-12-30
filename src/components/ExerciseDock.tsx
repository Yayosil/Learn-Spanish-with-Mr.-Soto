import { AlertTriangle, ArrowRight, CheckCircle2, Eye, XCircle } from 'lucide-react';
import type { Exercise } from '../data/types';
import { DioramaCountView } from './mechanics/DioramaCountView';
import { RoleplayDialogueView } from './mechanics/RoleplayDialogueView';
import { SceneClickTagView } from './mechanics/SceneClickTagView';
import { SpotTheErrorView } from './mechanics/SpotTheErrorView';
import { TraySortView } from './mechanics/TraySortView';
import { WordTransformView } from './mechanics/WordTransformView';

export interface FeedbackState {
  kind: 'correct' | 'accent_warning' | 'wrong';
  headline: string;
  detailEs: string;
  detailEn?: string;
}

interface ExerciseDockProps {
  exercise: Exercise;
  isReinforcement: boolean;
  englishSubtitles: boolean;
  solved: boolean;
  feedback: FeedbackState | null;
  collapsed: boolean;
  selectedObjectId: string | null;
  taggedObjectMap: Record<string, string>;
  onSelectObject: (objectId: string) => void;
  onPickSceneTag: (tag: string) => void;
  onWrong: (msgEs: string) => void;
  onSolved: (accentNotice?: string) => void;
  onNext: () => void;
  onExpandFromSceneView: () => void;
  onUserInteract: () => void;
}

const BLOCK_TITLES: Record<Exercise['block'], { es: string; en: string }> = {
  practice: { es: 'Práctica', en: 'Practice' },
  exceptions: { es: 'Laboratorio de Excepciones', en: 'Exceptions Lab' },
  final: { es: 'Prueba Final (sin pistas)', en: 'Final Test (no hints)' },
};

export function ExerciseDock({
  exercise,
  isReinforcement,
  englishSubtitles,
  solved,
  feedback,
  collapsed,
  selectedObjectId,
  taggedObjectMap,
  onSelectObject,
  onPickSceneTag,
  onWrong,
  onSolved,
  onNext,
  onExpandFromSceneView,
  onUserInteract,
}: ExerciseDockProps) {
  const blockMeta = isReinforcement
    ? { es: 'Ronda de Refuerzo Automático', en: 'Automatic Reinforcement Round' }
    : BLOCK_TITLES[exercise.block];

  const showAttention =
    Boolean(exercise.attentionEs) && !exercise.isFinalTest && !isReinforcement;

  if (collapsed) {
    return (
      <div className="pointer-events-none fixed bottom-3 right-3 z-20">
        <button
          type="button"
          onClick={onExpandFromSceneView}
          className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#fbf3e3]/96 text-[#342419] border border-[#b89773] hover:bg-[#f2e4c9] text-xs font-semibold shadow-lg transition-colors"
        >
          <Eye className="w-3.5 h-3.5 text-[#7c5838]" />
          <span>Mostrar actividad</span>
        </button>
      </div>
    );
  }

  return (
    <div
      onPointerDown={onUserInteract}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-end px-2.5 pb-2.5 sm:px-4 sm:pb-3"
    >
      {/* Bottom-right anchored parchment dock leaving bottom-left clear for Profesor Eduardo Soto */}
      <section
        aria-label="Panel de ejercicio"
        data-testid="exercise-dock"
        className="pointer-events-auto w-full sm:w-[66vw] md:w-[64vw] lg:w-[63vw] max-w-[820px] rounded-xl bg-[#fbf4e6]/97 border-2 border-[#b4936e] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Compact prompt header */}
        <div className="px-3.5 py-2 sm:px-4 sm:py-2 bg-[#f5ead4] border-b border-[#e2d2b7]">
          <p className="text-[11px] font-semibold text-[#7d583d]">
            {blockMeta.es}
            {englishSubtitles && (
              <span className="font-normal italic text-[#8d6e57] ml-1.5">
                · {blockMeta.en}
              </span>
            )}
          </p>
          <h2 className="font-display text-sm sm:text-[15px] font-bold text-[#2b2019] leading-snug mt-0.5">
            {exercise.promptEs}
          </h2>
          {englishSubtitles && (
            <p className="text-xs text-[#6f5744] italic mt-0.5 leading-snug">
              {exercise.promptEn}
            </p>
          )}

          {showAttention && exercise.attentionEs && (
            <div className="mt-1.5 flex items-start gap-2 rounded-md bg-[#f8e7c7] border border-[#d69c53] px-2.5 py-1 text-xs">
              <AlertTriangle className="w-3.5 h-3.5 text-[#a9611b] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#5a3513] leading-snug">
                  {exercise.attentionEs}
                </p>
                {englishSubtitles && exercise.attentionEn && (
                  <p className="text-[11px] text-[#7c552b] italic mt-0.5">
                    {exercise.attentionEn}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Interactive Mechanic Body */}
        <div className="cozy-scroll max-h-[25dvh] sm:max-h-[28dvh] overflow-y-auto px-3 py-2 sm:px-4 sm:py-2.5">
          {exercise.mechanic === 'scene_click_tag' && (
            <SceneClickTagView
              key={exercise.id}
              exercise={exercise}
              selectedObjectId={selectedObjectId}
              taggedMap={taggedObjectMap}
              englishSubtitles={englishSubtitles}
              solved={solved}
              onSelectObject={onSelectObject}
              onPickTag={onPickSceneTag}
            />
          )}

          {exercise.mechanic === 'tray_sort' && (
            <TraySortView
              key={exercise.id}
              exercise={exercise}
              englishSubtitles={englishSubtitles}
              solved={solved}
              onWrong={onWrong}
              onSolved={() => onSolved()}
            />
          )}

          {exercise.mechanic === 'word_transform' && (
            <WordTransformView
              key={exercise.id}
              exercise={exercise}
              englishSubtitles={englishSubtitles}
              solved={solved}
              onWrong={onWrong}
              onSolved={onSolved}
            />
          )}

          {exercise.mechanic === 'spot_the_error' && (
            <SpotTheErrorView
              key={exercise.id}
              exercise={exercise}
              englishSubtitles={englishSubtitles}
              solved={solved}
              onWrong={onWrong}
              onSolved={() => onSolved()}
            />
          )}

          {exercise.mechanic === 'diorama_count' && (
            <DioramaCountView
              key={exercise.id}
              exercise={exercise}
              englishSubtitles={englishSubtitles}
              solved={solved}
              onWrong={onWrong}
              onSolved={() => onSolved()}
            />
          )}

          {exercise.mechanic === 'roleplay_dialogue' && (
            <RoleplayDialogueView
              key={exercise.id}
              exercise={exercise}
              englishSubtitles={englishSubtitles}
              solved={solved}
              onWrong={onWrong}
              onSolved={() => onSolved()}
            />
          )}
        </div>

        {/* Fixed-height inline feedback + Continue footer row (ZERO upward height jump on answer!) */}
        <div
          role="status"
          data-testid="exercise-footer-slot"
          className={`min-h-[52px] max-h-[56px] shrink-0 flex items-center justify-between gap-2 px-3 py-1.5 sm:px-4 border-t transition-colors ${
            !feedback
              ? 'bg-[#f6eddb] border-[#e2d3ba] text-[#7c6148]'
              : feedback.kind === 'wrong'
                ? 'bg-[#f8e1dc] border-[#cc6f5e] text-[#6d2217]'
                : feedback.kind === 'accent_warning'
                  ? 'bg-[#faecd2] border-[#d6983f] text-[#5e3b10]'
                  : 'bg-[#dff1e6] border-[#66a882] text-[#1d4c34]'
          }`}
        >
          {feedback ? (
            <>
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {feedback.kind === 'wrong' ? (
                  <XCircle className="w-4 h-4 shrink-0 text-[#b54130]" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2d734f]" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight truncate">
                    {feedback.headline}
                  </p>
                  <p className="text-[11px] leading-tight truncate mt-0.5">
                    {feedback.detailEs}
                    {englishSubtitles && feedback.detailEn ? ` — ${feedback.detailEn}` : ''}
                  </p>
                </div>
              </div>

              {solved && (
                <button
                  type="button"
                  onClick={onNext}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#fffaf0] hover:bg-[#f2e6d0] text-[#2b2019] border border-[#b4936e] text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <span>Continuar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </>
          ) : (
            <p className="text-[11px] sm:text-xs font-medium truncate">
              {englishSubtitles
                ? 'Elige o completa tu respuesta para avanzar · Complete your answer to continue'
                : 'Elige o completa tu respuesta para avanzar.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
