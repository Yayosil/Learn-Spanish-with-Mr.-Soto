import { useEffect } from 'react';
import { BookOpen, Loader2, Play } from 'lucide-react';
import type { UnitManifestItem } from '../data/types';

interface TitleScreenProps {
  activeUnit: UnitManifestItem | null;
  totalUnits: number;
  loadingManifest: boolean;
  loadingUnit: boolean;
  errorMessage?: string | null;
  overallPercent: number;
  englishSubtitles: boolean;
  onStartLesson: () => void;
  onOpenUnits: () => void;
  onRetryManifest?: () => void;
}

export function TitleScreen({
  activeUnit,
  totalUnits,
  loadingManifest,
  loadingUnit,
  errorMessage,
  overallPercent,
  englishSubtitles,
  onStartLesson,
  onOpenUnits,
  onRetryManifest,
}: TitleScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (loadingManifest || loadingUnit || !activeUnit) return;
        e.preventDefault();
        onStartLesson();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartLesson, loadingManifest, loadingUnit, activeUnit]);

  const busy = loadingManifest || loadingUnit;
  const unitsLabel = totalUnits > 0 ? totalUnits : 5;

  return (
    <main className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end sm:justify-center items-start px-5 pb-6 pt-14 sm:px-10">
      {/* Left-third anchored wooden-framed parchment plaque leaving center-right 3D studio clear */}
      <section className="pointer-events-auto w-full max-w-[390px] rounded-xl bg-[#fbf4e6]/94 border-2 border-[#7c593e] p-5 sm:p-6 shadow-2xl">
        {/* Custom inline SVG world-matched title emblem */}
        <div className="mb-3">
          <svg
            viewBox="0 0 320 76"
            className="w-full max-w-[290px] h-auto"
            role="img"
            aria-label="Estudio Español"
          >
            {/* Chalkboard crest icon */}
            <rect x="2" y="8" width="54" height="54" rx="10" fill="#254236" stroke="#7c593e" strokeWidth="4" />
            <path d="M16 42 Q29 22 42 42" fill="none" stroke="#f5e6c8" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="29" cy="24" r="5" fill="#e6b667" />
            <line x1="14" y1="50" x2="44" y2="50" stroke="#c97b5d" strokeWidth="3" strokeLinecap="round" />

            {/* Display wordmark */}
            <text
              x="68"
              y="36"
              fill="#2a2019"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="700"
              fontSize="27"
            >
              Estudio Español
            </text>
            <text
              x="70"
              y="58"
              fill="#6e533e"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="600"
              fontSize="12.5"
              letterSpacing="0.4"
            >
              Gramática 3D · Nivel A1–A2
            </text>
          </svg>
        </div>

        <p className="text-sm text-[#4a3a2d] leading-snug mb-1">
          Aprende las {unitsLabel} unidades esenciales con el Profesor Eduardo Soto en escenarios interactivos 3D.
        </p>
        {englishSubtitles && (
          <p className="text-xs text-[#735b49] italic mb-2">
            Learn {unitsLabel} Spanish A1–A2 grammar units with Professor Eduardo Soto in interactive 3D dioramas.
          </p>
        )}

        {errorMessage ? (
          <div className="mt-2 mb-3 rounded-lg bg-[#f9e1dc] border border-[#c46a47] px-3 py-2 text-xs text-[#7a291a]">
            <p>{errorMessage}</p>
            {onRetryManifest && (
              <button
                type="button"
                onClick={onRetryManifest}
                className="mt-1.5 font-semibold underline hover:no-underline"
              >
                Reintentar carga
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#6d5440] mt-2 mb-4">
            {activeUnit ? (
              <>
                <span className="truncate">
                  En curso: {activeUnit.code} · {activeUnit.titleEs}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums font-semibold text-[#3f6c53] shrink-0">
                  {overallPercent}%
                </span>
              </>
            ) : (
              <span className="flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7c593e]" />
                Cargando catálogo de clases...
              </span>
            )}
          </div>
        )}

        {/* Menu actions (<= 2 clean controls) */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-start="true"
            disabled={busy || !activeUnit}
            onClick={onStartLesson}
            className="flex-1 min-w-[160px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#b85a3a] hover:bg-[#a24c2e] disabled:opacity-60 disabled:cursor-wait active:scale-[0.99] text-[#fffaf2] font-semibold text-sm transition-colors shadow-md whitespace-nowrap"
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Cargando clase...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Iniciar lección</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={loadingManifest || totalUnits === 0}
            onClick={onOpenUnits}
            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#efe3cd] hover:bg-[#e5d4b6] disabled:opacity-60 text-[#3a2a1f] border border-[#b49474] font-semibold text-sm transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#7c593e]" />
            <span>Unidades</span>
          </button>
        </div>

        <p className="mt-3 text-[11px] text-[#7c6450]">
          Enter / Espacio para comenzar · Toca los objetos 3D durante la clase
        </p>
      </section>
    </main>
  );
}
