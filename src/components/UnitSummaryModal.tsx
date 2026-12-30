import { ArrowRight, BookOpen, RotateCcw, Star } from 'lucide-react';
import type { UnitData } from '../data/types';

interface UnitSummaryModalProps {
  unit: UnitData;
  stars: number;
  sessionScore: number;
  firstTryCount: number;
  totalExercises: number;
  reinforcedCount: number;
  hasNextUnit: boolean;
  englishSubtitles: boolean;
  onReplay: () => void;
  onNextUnit: () => void;
  onOpenUnits: () => void;
}

export function UnitSummaryModal({
  unit,
  stars,
  sessionScore,
  firstTryCount,
  totalExercises,
  reinforcedCount,
  hasNextUnit,
  englishSubtitles,
  onReplay,
  onNextUnit,
  onOpenUnits,
}: UnitSummaryModalProps) {
  const accuracy =
    totalExercises > 0 ? Math.round((firstTryCount / totalExercises) * 100) : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Resumen de unidad completada"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#1c140e]/74"
    >
      <div className="w-full max-w-md rounded-xl bg-[#faf3e4] border-2 border-[#7c593e] p-5 sm:p-6 shadow-2xl text-center">
        <p className="text-xs font-semibold text-[#7a593f]">
          Unidad {unit.id} completada · {unit.titleEs}
        </p>

        {/* Stars earned */}
        <div className="flex items-center justify-center gap-2 my-3" aria-label={`${stars} de 3 estrellas`}>
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`w-8 h-8 ${
                n <= stars ? 'text-[#d99726] fill-[#d99726]' : 'text-[#dcccb4]'
              }`}
            />
          ))}
        </div>

        <h2 className="font-display text-2xl font-bold text-[#2b2019]">
          ¡Excelente dominio!
        </h2>
        {englishSubtitles && (
          <p className="text-xs text-[#6f5744] italic mt-0.5">
            Unit mastered — every exercise and reinforcement item is complete.
          </p>
        )}

        {/* 3 clean tabular-nums metrics */}
        <div className="grid grid-cols-3 gap-2 my-4 text-center">
          <div className="rounded-lg bg-[#f1e5ce] border border-[#d8c4a6] py-2.5 px-2">
            <div className="text-[11px] text-[#6d5644]">Puntos</div>
            <div className="font-mono-nums text-lg font-bold text-[#2b2019]">
              {Math.round(sessionScore)}
            </div>
          </div>
          <div className="rounded-lg bg-[#f1e5ce] border border-[#d8c4a6] py-2.5 px-2">
            <div className="text-[11px] text-[#6d5644]">A la primera</div>
            <div className="font-mono-nums text-lg font-bold text-[#2f664a]">
              {accuracy}%
            </div>
          </div>
          <div className="rounded-lg bg-[#f1e5ce] border border-[#d8c4a6] py-2.5 px-2">
            <div className="text-[11px] text-[#6d5644]">Reforzadas</div>
            <div className="font-mono-nums text-lg font-bold text-[#b85a3a]">
              {reinforcedCount}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {hasNextUnit && (
            <button
              type="button"
              data-start="true"
              onClick={onNextUnit}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#b85a3a] hover:bg-[#a24c2e] text-[#fffaf2] font-semibold text-sm transition-colors whitespace-nowrap"
            >
              <span>Siguiente unidad</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onReplay}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#efe3cd] hover:bg-[#e4d3b6] text-[#3a2a1f] border border-[#bfa282] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Repetir</span>
          </button>
          <button
            type="button"
            onClick={onOpenUnits}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#efe3cd] hover:bg-[#e4d3b6] text-[#3a2a1f] border border-[#bfa282] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            <span>Unidades</span>
          </button>
        </div>
      </div>
    </div>
  );
}
