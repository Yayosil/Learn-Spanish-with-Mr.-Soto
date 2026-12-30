import { useState } from 'react';
import { Check } from 'lucide-react';
import type { DioramaCountExercise } from '../../data/types';

interface DioramaCountViewProps {
  exercise: DioramaCountExercise;
  englishSubtitles: boolean;
  solved: boolean;
  onWrong: (msgEs: string) => void;
  onSolved: () => void;
}

export function DioramaCountView({
  exercise,
  englishSubtitles,
  solved,
  onWrong,
  onSolved,
}: DioramaCountViewProps) {
  const [selected, setSelected] = useState<Record<number, string>>({});

  const allPicked = exercise.slots.every((_, idx) => Boolean(selected[idx]));

  const handleCheck = () => {
    if (solved || !allPicked) return;
    const wrongIndex = exercise.slots.findIndex(
      (slot, idx) => selected[idx] !== slot.correctOption
    );
    if (wrongIndex === -1) {
      onSolved();
    } else {
      onWrong(`Revisa "${exercise.slots[wrongIndex].labelEs}" mirando bien los objetos 3D.`);
    }
  };

  return (
    <div className="space-y-2">
      <div className="text-xs text-[#4f3d30]">
        <span>{exercise.contextEs}</span>
        {englishSubtitles && (
          <span className="ml-1.5 text-[#755e4b] italic">({exercise.contextEn})</span>
        )}
      </div>

      <div className="flex flex-wrap items-stretch gap-2">
        {exercise.slots.map((slot, idx) => (
          <div
            key={idx}
            className="flex-1 min-w-[165px] rounded-lg bg-[#f3e7d2] border border-[#cbb291] px-2.5 py-2"
          >
            <div className="text-[11px] font-semibold text-[#664e3b] mb-1">
              {slot.labelEs}
              {englishSubtitles && (
                <span className="font-normal italic text-[#7f6753] ml-1">({slot.labelEn})</span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {slot.options.map((opt) => {
                const isChosen = selected[idx] === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={solved}
                    onClick={() => setSelected((prev) => ({ ...prev, [idx]: opt }))}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
                      solved && opt === slot.correctOption
                        ? 'bg-[#2f664a] text-[#fffaf2] border-[#2f664a]'
                        : isChosen
                          ? 'bg-[#b85a3a] text-[#fffaf2] border-[#8c3f25]'
                          : 'bg-[#fffdf8] hover:bg-[#f7ecd8] text-[#2c2018] border-[#c7ae8d]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {!solved && (
          <button
            type="button"
            disabled={!allPicked}
            onClick={handleCheck}
            className="self-end flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2b4d3e] hover:bg-[#35604d] disabled:opacity-40 text-[#fffaf2] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Confirmar</span>
          </button>
        )}
      </div>
    </div>
  );
}
