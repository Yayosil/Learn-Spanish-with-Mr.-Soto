import { AlertTriangle, ArrowLeft, ArrowRight, Play } from 'lucide-react';
import type { TheorySlide } from '../data/types';

interface TheoryChalkboardProps {
  unitTitleEs: string;
  slide: TheorySlide;
  slideIndex: number;
  totalSlides: number;
  englishSubtitles: boolean;
  onPrev: () => void;
  onNext: () => void;
}

export function TheoryChalkboard({
  unitTitleEs,
  slide,
  slideIndex,
  totalSlides,
  englishSubtitles,
  onPrev,
  onNext,
}: TheoryChalkboardProps) {
  const isLast = slideIndex + 1 >= totalSlides;

  return (
    <section
      aria-label="Explicación en la pizarra"
      className="pointer-events-auto w-full sm:w-[66vw] md:w-[63vw] max-w-[760px] ml-auto rounded-xl bg-[#223d31]/96 border-4 border-[#7a5438] text-[#f7f2e4] shadow-2xl overflow-hidden"
    >
      {/* Chalkboard top strip */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#1a3026] border-b border-[#3c5e4e]">
        <div className="text-xs text-[#c7decb] truncate">
          <span className="font-semibold text-[#f3d199]">{unitTitleEs}</span>
          <span aria-hidden="true" className="mx-1.5 text-[#6e917d]">·</span>
          <span>Pizarra {slideIndex + 1} de {totalSlides}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={`h-1.5 rounded-full transition-all ${
                idx === slideIndex
                  ? 'w-5 bg-[#e6b667]'
                  : idx < slideIndex
                    ? 'w-2 bg-[#82b898]'
                    : 'w-2 bg-[#496959]'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main Chalkboard Body */}
      <div className="cozy-scroll max-h-[42dvh] overflow-y-auto px-4 py-3 sm:px-5 sm:py-3.5 space-y-2.5">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-[#fff8e8] leading-snug">
            {slide.titleEs}
          </h2>
          {englishSubtitles && (
            <p className="text-xs text-[#bcd4c2] italic mt-0.5">{slide.titleEn}</p>
          )}
        </div>

        <ul className="space-y-2">
          {slide.bullets.map((b, i) => (
            <li key={i} className="text-xs sm:text-sm leading-snug">
              <p className="font-medium text-[#f5efe0]">• {b.es}</p>
              {englishSubtitles && (
                <p className="text-[11px] text-[#b4ccb9] italic pl-3 mt-0.5">{b.en}</p>
              )}
              {b.examples && b.examples.length > 0 && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 pl-3 mt-1 text-xs text-[#f6d99c]">
                  {b.examples.map((ex, j) => (
                    <span key={j} className="font-medium">
                      {ex}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>

        {slide.attentionEs && (
          <div className="rounded-lg bg-[#493221]/92 border border-[#d6984d] px-3 py-2 text-xs">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#f5c062] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#ffebc2] leading-snug">{slide.attentionEs}</p>
                {englishSubtitles && slide.attentionEn && (
                  <p className="text-[11px] text-[#e8cf9d] italic mt-0.5">{slide.attentionEn}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#1b3328] border-t border-[#3c5e4e]">
        <button
          type="button"
          onClick={onPrev}
          disabled={slideIndex === 0}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2c4c3d] hover:bg-[#355a49] disabled:opacity-35 disabled:pointer-events-none text-[#f4ede0] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold bg-[#c96a42] hover:bg-[#b55a34] text-[#fffaf2] transition-colors shadow-sm whitespace-nowrap"
        >
          {isLast ? (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Comenzar práctica</span>
            </>
          ) : (
            <>
              <span>Siguiente lámina</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
