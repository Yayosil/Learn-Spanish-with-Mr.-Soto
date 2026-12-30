import { useState } from 'react';
import type { TraySortExercise } from '../../data/types';

interface TraySortViewProps {
  exercise: TraySortExercise;
  englishSubtitles: boolean;
  solved: boolean;
  onWrong: (msgEs: string) => void;
  onSolved: () => void;
}

export function TraySortView({
  exercise,
  englishSubtitles,
  solved,
  onWrong,
  onSolved,
}: TraySortViewProps) {
  const [itemIndex, setItemIndex] = useState(0);
  const [shakeTrayId, setShakeTrayId] = useState<string | null>(null);

  const currentItem = exercise.items[itemIndex];
  const total = exercise.items.length;

  const handleDropToTray = (trayId: string) => {
    if (solved || !currentItem) return;
    if (trayId === currentItem.correctTrayId) {
      if (itemIndex + 1 >= total) {
        onSolved();
      } else {
        setItemIndex((i) => i + 1);
      }
    } else {
      setShakeTrayId(trayId);
      window.setTimeout(() => setShakeTrayId(null), 320);
      onWrong(`"${currentItem.textEs}" no va en esa bandeja. Revisa la regla.`);
    }
  };

  if (solved) {
    return (
      <div className="text-xs sm:text-sm font-semibold text-[#2f664a]">
        Todas las fichas ({total}/{total}) ordenadas en sus bandejas.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Active wooden card to classify */}
      {currentItem && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[#fffdf7] border border-[#c8ae8c] px-3.5 py-2 shadow-sm">
          <div>
            <span className="font-display text-base sm:text-lg font-bold text-[#2b2019]">
              {currentItem.textEs}
            </span>
            {englishSubtitles && currentItem.hintEn && (
              <span className="ml-2 text-xs text-[#735c49] italic">
                ({currentItem.hintEn})
              </span>
            )}
          </div>
          <span className="font-mono-nums text-xs font-semibold text-[#6e5540] whitespace-nowrap">
            Ficha {itemIndex + 1} / {total}
          </span>
        </div>
      )}

      {/* Wooden sorting trays */}
      <div
        className={`grid gap-2 ${
          exercise.trays.length === 4
            ? 'grid-cols-2 sm:grid-cols-4'
            : exercise.trays.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-2'
        }`}
      >
        {exercise.trays.map((tray) => {
          const isShaking = shakeTrayId === tray.id;
          return (
            <button
              key={tray.id}
              type="button"
              onClick={() => handleDropToTray(tray.id)}
              className={`flex flex-col items-center justify-center px-3 py-2 rounded-lg border-2 text-center transition-colors shadow-sm ${
                isShaking
                  ? 'bg-[#f4d5ce] border-[#b84a39] text-[#6d2217]'
                  : 'bg-[#e6d3b3] hover:bg-[#dcbf93] border-[#9c7651] text-[#2c2017]'
              }`}
            >
              <span className="text-xs sm:text-sm font-bold leading-tight">
                {tray.labelEs}
              </span>
              {englishSubtitles && (
                <span className="text-[11px] text-[#5e4736] italic mt-0.5 leading-tight">
                  {tray.labelEn}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
