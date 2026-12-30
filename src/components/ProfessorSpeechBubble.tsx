import type { ProjectedPoint } from '../three/CozySceneManager';

interface ProfessorSpeechBubbleProps {
  textEs: string;
  anchor: ProjectedPoint;
  visible: boolean;
  isSpeaking: boolean;
}

/**
 * Subtle rounded speech bubble anchored gently beside Profesor Eduardo Soto
 * (matching the concept scene without blocking the diorama or bottom-right dock).
 */
export function ProfessorSpeechBubble({
  textEs,
  anchor,
  visible,
  isSpeaking,
}: ProfessorSpeechBubbleProps) {
  if (!visible || !textEs.trim()) return null;

  // Clamp cleanly between Profesor Eduardo Soto and left edge of bottom-right dock
  const hasAnchor = anchor.visible && anchor.x > 0 && anchor.y > 0;
  const clampedLeft = hasAnchor
    ? Math.max(165, Math.min(anchor.x + 10, window.innerWidth * 0.19))
    : 190;
  const clampedTop = hasAnchor
    ? Math.max(window.innerHeight * 0.5, Math.min(anchor.y + 8, window.innerHeight * 0.62))
    : window.innerHeight * 0.56;

  return (
    <div
      aria-live="polite"
      data-testid="profesor-speech-bubble"
      style={{
        left: `${Math.round(clampedLeft)}px`,
        top: `${Math.round(clampedTop)}px`,
      }}
      className="pointer-events-none fixed z-10 hidden sm:block max-w-[168px] md:max-w-[180px] transition-all duration-300"
    >
      <div
        className={`relative rounded-xl bg-[#fffaf0]/95 border border-[#c7a982] px-3 py-2 shadow-lg text-[#2c2018] text-xs font-medium leading-snug ${
          isSpeaking ? 'ring-2 ring-[#e5b568]/60' : ''
        }`}
      >
        {/* Subtle speech bubble tail pointing toward Profesor Eduardo Soto */}
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-4 w-3 h-3 rotate-45 bg-[#fffaf0] border-r border-b border-[#c7a982]"
        />
        <p className="relative z-10 line-clamp-3">{textEs}</p>
      </div>
    </div>
  );
}
