import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, Check, Delete, Keyboard, LayoutGrid, RotateCcw } from 'lucide-react';
import type { WordTransformExercise } from '../../data/types';
import { evaluateWordTransform } from '../../game/engine';

const SPANISH_ACCENTS = ['á', 'é', 'í', 'ó', 'ú', 'ñ'] as const;
const DISTRACTOR_LETTERS = ['a', 'e', 'o', 's', 'r', 'n', 'l', 'c', 'z'];

/**
 * Generates a deterministic set of on-screen Spanish letter tiles for mobile-friendly
 * word assembly without popping up an intrusive OS virtual keyboard.
 */
function buildLetterBank(canonical: string, seedText: string): string[] {
  const letters = new Set<string>();
  const clean = canonical.trim().toLowerCase();
  for (const ch of clean) {
    if (ch !== ' ') letters.add(ch);
  }
  // Add a few neutral Spanish distractors so letter mode still tests real spelling
  let seed = 0;
  for (let i = 0; i < seedText.length; i++) {
    seed = (seed * 31 + seedText.charCodeAt(i)) % 997;
  }
  for (let i = 0; i < 4; i++) {
    const pick = DISTRACTOR_LETTERS[(seed + i * 3) % DISTRACTOR_LETTERS.length];
    letters.add(pick);
  }
  // Ensure Spanish accent helpers are always accessible
  for (const acc of SPANISH_ACCENTS) {
    letters.add(acc);
  }

  // Deterministic shuffle (excluding accents which stay cleanly grouped at end)
  const regular = Array.from(letters).filter(
    (ch) => !(SPANISH_ACCENTS as readonly string[]).includes(ch)
  );
  regular.sort((a, b) => {
    const ha = (a.charCodeAt(0) * 17 + seed) % 97;
    const hb = (b.charCodeAt(0) * 17 + seed) % 97;
    return ha - hb;
  });

  return regular;
}

interface WordTransformViewProps {
  exercise: WordTransformExercise;
  englishSubtitles: boolean;
  solved: boolean;
  onWrong: (msgEs: string) => void;
  onSolved: (accentNotice?: string) => void;
}

export function WordTransformView({
  exercise,
  englishSubtitles,
  solved,
  onWrong,
  onSolved,
}: WordTransformViewProps) {
  // Default to on-screen 'tiles' mode so mobile landscape isn't covered by the OS keyboard
  const [inputMode, setInputMode] = useState<'tiles' | 'keyboard'>('tiles');
  const [value, setValue] = useState('');

  const primaryAnswer = exercise.acceptedAnswers[0] ?? '';
  const needsSpace = primaryAnswer.includes(' ');
  const letterBank = useMemo(
    () => buildLetterBank(primaryAnswer, exercise.id),
    [primaryAnswer, exercise.id]
  );

  const handleSubmit = (e?: FormEvent) => {
    e?.preventDefault();
    if (solved) return;
    const res = evaluateWordTransform(value, exercise.acceptedAnswers);
    if (res.status === 'correct') {
      onSolved();
    } else if (res.status === 'correct_missing_accent') {
      onSolved(`¡Aceptada! Solo recuerda la tilde correcta: "${res.canonical}".`);
    } else {
      onWrong('Revisa la terminación o concordancia e inténtalo otra vez.');
    }
  };

  const appendChar = (ch: string) => {
    if (solved) return;
    setValue((prev) => prev + ch);
  };

  const backspace = () => {
    if (solved) return;
    setValue((prev) => prev.slice(0, -1));
  };

  const clearAll = () => {
    if (solved) return;
    setValue('');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      {/* Top row: Source word -> Answer slot + Mode Toggle (Fichas / Teclado) */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#efe3cd] border border-[#c6ac8b]">
          <span className="text-[11px] text-[#6d5440]">
            {exercise.sourceLabelEs}
            {englishSubtitles ? ` (${exercise.sourceLabelEn})` : ''}:
          </span>
          <span className="font-display text-sm font-bold text-[#2b2019]">
            {exercise.sourceWord}
          </span>
        </div>

        <ArrowRight className="w-4 h-4 text-[#7a5a40] shrink-0" />

        {inputMode === 'keyboard' ? (
          <div className="flex-1 min-w-[165px] flex items-center gap-1.5">
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              disabled={solved}
              placeholder={`${exercise.targetDirectionEs}...`}
              aria-label={`Escribe ${exercise.targetDirectionEs}`}
              autoComplete="off"
              spellCheck={false}
              className="w-full px-3 py-1.5 rounded-lg bg-[#fffdf8] border-2 border-[#a78665] focus:border-[#b85a3a] focus:outline-none text-sm font-semibold text-[#2b2019] disabled:bg-[#eef4ef] disabled:border-[#3c6e55]"
            />
          </div>
        ) : (
          <div
            aria-label={`Respuesta construida para ${exercise.targetDirectionEs}`}
            data-testid="word-transform-display"
            className={`flex-1 min-w-[165px] min-h-[36px] flex items-center justify-between gap-2 px-3 py-1 rounded-lg border-2 text-sm font-bold ${
              solved
                ? 'bg-[#e6f3ea] border-[#3c6e55] text-[#1e4b34]'
                : 'bg-[#fffdf8] border-[#a78665] text-[#2b2019]'
            }`}
          >
            <span className={value ? 'tracking-wide' : 'text-[#9b846d] font-normal text-xs'}>
              {value || `Toca fichas (${exercise.targetDirectionEs})...`}
            </span>
            {!solved && value.length > 0 && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={backspace}
                  aria-label="Borrar última letra"
                  className="p-1 rounded hover:bg-[#efe3cd] text-[#6d5440]"
                >
                  <Delete className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  aria-label="Limpiar respuesta"
                  className="p-1 rounded hover:bg-[#efe3cd] text-[#6d5440]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {!solved && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#b85a3a] hover:bg-[#a14b2d] text-[#fffaf2] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Comprobar</span>
            </button>

            <button
              type="button"
              onClick={() => setInputMode((m) => (m === 'tiles' ? 'keyboard' : 'tiles'))}
              aria-label={
                inputMode === 'tiles'
                  ? 'Cambiar a modo teclado'
                  : 'Cambiar a modo fichas'
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#efe3cd] hover:bg-[#e3d1b2] border border-[#b99976] text-[#3a2a1f] text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              {inputMode === 'tiles' ? (
                <>
                  <Keyboard className="w-3.5 h-3.5 text-[#7a583b]" />
                  <span>Fichas / Teclado</span>
                </>
              ) : (
                <>
                  <LayoutGrid className="w-3.5 h-3.5 text-[#7a583b]" />
                  <span>Fichas / Teclado</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Mode 1: On-screen Tiles Builder (default on mobile & desktop, zero virtual keyboard pop-up) */}
      {!solved && inputMode === 'tiles' && (
        <div className="space-y-1.5">
          {/* Quick word-option chips when available on practice/exceptions (hidden on Final Test) */}
          {!exercise.isFinalTest && exercise.tileHints && exercise.tileHints.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#6d5440]">Opciones:</span>
              {exercise.tileHints.map((tile) => (
                <button
                  key={tile}
                  type="button"
                  onClick={() => setValue(tile)}
                  className={`px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap ${
                    value === tile
                      ? 'bg-[#2b4d3e] text-[#fffaf0] border-[#223f32]'
                      : 'bg-[#fffdf8] hover:bg-[#f2e6cf] text-[#2b2019] border-[#c3a986]'
                  }`}
                >
                  {tile}
                </button>
              ))}
            </div>
          )}

          {/* Letter tiles + Spanish accents */}
          <div className="flex flex-wrap items-center gap-1">
            {letterBank.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => appendChar(ch)}
                aria-label={`Ficha letra ${ch}`}
                className="min-w-[28px] h-7 px-1.5 rounded bg-[#fffaf0] hover:bg-[#efe1c6] border border-[#c3a986] text-xs font-bold text-[#2b2019] shadow-2xs transition-colors"
              >
                {ch}
              </button>
            ))}
            {needsSpace && (
              <button
                type="button"
                onClick={() => appendChar(' ')}
                aria-label="Insertar espacio"
                className="h-7 px-2.5 rounded bg-[#efe3cd] hover:bg-[#e1cead] border border-[#c3a986] text-[11px] font-semibold text-[#4a3525]"
              >
                espacio
              </button>
            )}
            <span aria-hidden="true" className="mx-0.5 text-[#c3a986]">|</span>
            {SPANISH_ACCENTS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => appendChar(ch)}
                aria-label={`Insertar letra ${ch}`}
                className="w-7 h-7 rounded bg-[#efe3cd] hover:bg-[#e1cead] border border-[#b9966f] text-xs font-bold text-[#5a3513] transition-colors"
              >
                {ch}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Mode 2: Keyboard mode with quick Spanish accents bar */}
      {!solved && inputMode === 'keyboard' && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] text-[#6d5440] mr-1">Tildes:</span>
          {SPANISH_ACCENTS.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => appendChar(ch)}
              aria-label={`Insertar letra ${ch}`}
              className="w-7 h-7 rounded bg-[#efe3cd] hover:bg-[#e1cead] border border-[#c3a986] text-xs font-bold text-[#2b2019] transition-colors"
            >
              {ch}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
