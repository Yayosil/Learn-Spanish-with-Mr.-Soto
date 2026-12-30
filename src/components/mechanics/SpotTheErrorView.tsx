import { useState } from 'react';
import type { SpotTheErrorExercise } from '../../data/types';

interface SpotTheErrorViewProps {
  exercise: SpotTheErrorExercise;
  englishSubtitles: boolean;
  solved: boolean;
  onWrong: (msgEs: string) => void;
  onSolved: () => void;
}

export function SpotTheErrorView({
  exercise,
  englishSubtitles,
  solved,
  onWrong,
  onSolved,
}: SpotTheErrorViewProps) {
  const [foundError, setFoundError] = useState(false);

  const handleTokenClick = (index: number) => {
    if (solved || foundError) return;
    if (index === exercise.errorIndex) {
      setFoundError(true);
    } else {
      onWrong(`"${exercise.tokens[index]}" está bien. Busca otra palabra con fallo.`);
    }
  };

  const handlePickReplacement = (opt: string) => {
    if (solved) return;
    if (opt === exercise.correctReplacement) {
      onSolved();
    } else {
      onWrong(`"${opt}" no corrige el error. Inténtalo de nuevo.`);
    }
  };

  return (
    <div className="space-y-2.5">
      {/* Chalkboard strip with clickable tokens */}
      <div className="rounded-lg bg-[#233f33] border-2 border-[#7b5538] px-3.5 py-2.5 flex flex-wrap items-center gap-1.5">
        {exercise.tokens.map((tok, idx) => {
          const isErrorPos = idx === exercise.errorIndex;
          const display =
            solved && isErrorPos
              ? exercise.correctReplacement === '(Ø sin artículo)'
                ? 'Ø'
                : exercise.correctReplacement
              : tok;

          return (
            <button
              key={`${idx}-${tok}`}
              type="button"
              disabled={solved || foundError}
              onClick={() => handleTokenClick(idx)}
              className={`px-2 py-1 rounded-md text-sm sm:text-base font-semibold transition-colors ${
                solved && isErrorPos
                  ? 'bg-[#3c7c5c] text-[#fffaf0]'
                  : foundError && isErrorPos
                    ? 'bg-[#c96a42] text-[#fffaf0] underline decoration-wavy'
                    : 'bg-[#2f5142] hover:bg-[#3e6856] text-[#f7f2e4] disabled:hover:bg-[#2f5142]'
              }`}
            >
              {display}
            </button>
          );
        })}
      </div>

      {/* Step 2: Pick correction after locating error */}
      {!solved && !foundError && (
        <p className="text-xs text-[#634c3b]">
          Paso 1: toca la palabra incorrecta en la pizarra.
          {englishSubtitles && (
            <span className="italic text-[#7e6652] ml-1">
              (Step 1: tap the wrong word on the chalkboard.)
            </span>
          )}
        </p>
      )}

      {!solved && foundError && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#2b2019]">
            Paso 2 — Elige la corrección:
          </span>
          {exercise.correctionOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handlePickReplacement(opt)}
              className="px-3.5 py-1.5 rounded-lg bg-[#b85a3a] hover:bg-[#a04b2e] text-[#fffaf2] text-xs sm:text-sm font-semibold transition-colors shadow-sm whitespace-nowrap"
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
