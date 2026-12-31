import type { ProjectedPoint } from '../three/CozySceneManager';

interface ProfessorSpeechBubbleProps {
  textEs: string;
  textEn?: string;
  englishSubtitles?: boolean;
  anchor: ProjectedPoint;
  visible: boolean;
  isSpeaking: boolean;
  isEasterEgg?: boolean;
}

/**
 * Subtle rounded speech bubble anchored gently beside Profesor Eduardo Soto
 * (supports playful easter-egg reactions and optional EN subtitles when EN: ON).
 */
export function ProfessorSpeechBubble({
  textEs,
  textEn,
  englishSubtitles = false,
  anchor,
  visible,
  isSpeaking,
  isEasterEgg = false,
}: ProfessorSpeechBubbleProps) {
  if (!visible || !textEs.trim()) return null;

  // Clamp cleanly between Profesor Eduardo Soto and left edge of bottom-right dock
  const hasAnchor = anchor.visible && anchor.x > 0 && anchor.y > 0;
  const clampedLeft = hasAnchor
    ? Math.max(165, Math.min(anchor.x + 10, window.innerWidth * 0.19))
    : 190;
  const clampedTop = hasAnchor
    ? Math.max(
        window.innerHeight * 0.46,
        Math.min(anchor.y + 4, window.innerHeight * 0.6)
      )
    : window.innerHeight * 0.54;

  return (
    <div
      aria-live="polite"
      data-testid="profesor-speech-bubble"
      style={{
        left: `${Math.round(clampedLeft)}px`,
        top: `${Math.round(clampedTop)}px`,
      }}
      className="pointer-events-none fixed z-10 hidden sm:block max-w-[186px] md:max-w-[205px] transition-all duration-300"
    >
      <div
        className={`relative rounded-xl border px-3 py-2 shadow-lg text-[#2c2018] text-xs font-medium leading-snug ${
          isEasterEgg
            ? 'bg-[#fff7df] border-[#d28c3a] ring-2 ring-[#f3b652]/65'
            : isSpeaking
              ? 'bg-[#fffaf0]/96 border-[#c7a982] ring-2 ring-[#e5b568]/60'
              : 'bg-[#fffaf0]/95 border-[#c7a982]'
        }`}
      >
        {/* Subtle speech bubble tail pointing toward Profesor Eduardo Soto */}
        <span
          aria-hidden="true"
          className={`absolute -bottom-1.5 left-4 w-3 h-3 rotate-45 border-r border-b ${
            isEasterEgg
              ? 'bg-[#fff7df] border-[#d28c3a]'
              : 'bg-[#fffaf0] border-[#c7a982]'
          }`}
        />
        <p className="relative z-10 line-clamp-3 font-semibold">{textEs}</p>
        {englishSubtitles && textEn && (
          <p className="relative z-10 mt-1 text-[11px] italic text-[#6d5440] leading-tight line-clamp-2">
            {textEn}
          </p>
        )}
      </div>
    </div>
  );
}
