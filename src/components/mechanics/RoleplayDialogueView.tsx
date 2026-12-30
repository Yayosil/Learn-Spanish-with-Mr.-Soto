import { useState } from 'react';
import { Check } from 'lucide-react';
import type { RoleplayDialogueExercise } from '../../data/types';

interface RoleplayDialogueViewProps {
  exercise: RoleplayDialogueExercise;
  englishSubtitles: boolean;
  solved: boolean;
  onWrong: (msgEs: string) => void;
  onSolved: () => void;
}

export function RoleplayDialogueView({
  exercise,
  englishSubtitles,
  solved,
  onWrong,
  onSolved,
}: RoleplayDialogueViewProps) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [activeBlank, setActiveBlank] = useState(0);

  const allFilled = exercise.blanks.every((_, idx) => Boolean(answers[idx]));

  const renderLineWithBlanks = (text: string) => {
    const parts = text.split(/(\{\d+\})/g);
    return parts.map((part, i) => {
      const m = part.match(/^\{(\d+)\}$/);
      if (!m) return <span key={i}>{part}</span>;
      const bIdx = Number(m[1]);
      const chosen = answers[bIdx];
      const isActive = activeBlank === bIdx && !solved;
      return (
        <button
          key={i}
          type="button"
          disabled={solved}
          onClick={() => setActiveBlank(bIdx)}
          className={`inline-flex items-center mx-1 px-2 py-0.5 rounded font-bold text-xs sm:text-sm border transition-colors ${
            solved
              ? 'bg-[#2f664a] text-[#fffaf2] border-[#2f664a]'
              : isActive
                ? 'bg-[#c97a2e] text-[#fffaf2] border-[#8b4f15]'
                : chosen
                  ? 'bg-[#efe2ca] text-[#2b2019] border-[#a58462]'
                  : 'bg-[#fffdf8] text-[#8d745c] border-dashed border-[#a58462]'
          }`}
        >
          {chosen ?? `___ (${bIdx + 1})`}
        </button>
      );
    });
  };

  const handleChooseOption = (opt: string) => {
    if (solved) return;
    setAnswers((prev) => ({ ...prev, [activeBlank]: opt }));
    // Move automatically to next unfilled blank if available
    const nextBlank = exercise.blanks.findIndex(
      (_, idx) => idx !== activeBlank && !answers[idx]
    );
    if (nextBlank !== -1) {
      setActiveBlank(nextBlank);
    }
  };

  const handleCheck = () => {
    if (solved || !allFilled) return;
    const wrongIdx = exercise.blanks.findIndex(
      (b, idx) => answers[idx] !== b.correctOption
    );
    if (wrongIdx === -1) {
      onSolved();
    } else {
      setActiveBlank(wrongIdx);
      onWrong(`Revisa el hueco ${wrongIdx + 1} del diálogo.`);
    }
  };

  const currentBlank = exercise.blanks[activeBlank];

  return (
    <div className="space-y-2">
      {/* Compact dialogue lines */}
      <div className="space-y-1.5">
        {exercise.lines.map((line, idx) => (
          <div
            key={idx}
            className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm leading-snug border ${
              line.speaker === 'estudiante'
                ? 'bg-[#fffdf7] border-[#cbb291] text-[#2a1f18]'
                : 'bg-[#efe3cd] border-[#d3be9f] text-[#3a2a1e]'
            }`}
          >
            <span className="font-bold text-[#7c563a] mr-1.5">{line.speakerName}:</span>
            <span>{renderLineWithBlanks(line.textEs)}</span>
            {englishSubtitles && (
              <p className="text-[11px] text-[#755e4a] italic mt-0.5">
                {line.textEn.replace(/\{\d+\}/g, '___')}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Choice buttons for active blank + submit */}
      {!solved && currentBlank && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#5e4736]">
              Hueco {activeBlank + 1}:
            </span>
            {currentBlank.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleChooseOption(opt)}
                className={`px-3 py-1 rounded-lg text-xs sm:text-sm font-semibold border transition-colors whitespace-nowrap ${
                  answers[activeBlank] === opt
                    ? 'bg-[#b85a3a] text-[#fffaf2] border-[#8c3f25]'
                    : 'bg-[#fffdf8] hover:bg-[#f2e5ce] text-[#2b2019] border-[#bea383]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!allFilled}
            onClick={handleCheck}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#2b4d3e] hover:bg-[#35604d] disabled:opacity-40 text-[#fffaf2] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-4 h-4" />
            <span>Responder</span>
          </button>
        </div>
      )}
    </div>
  );
}
