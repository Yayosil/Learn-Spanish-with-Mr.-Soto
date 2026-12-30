import { BookOpen, Eye, EyeOff, Flame, Home, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface TopHudProps {
  mode: 'title' | 'lesson';
  unitLabel?: string;
  blockLabel?: string;
  progressText?: string;
  score: number;
  streak: number;
  englishSubtitles: boolean;
  voiceMuted: boolean;
  canRepeatAudio: boolean;
  canToggleSceneView: boolean;
  sceneViewOnly: boolean;
  onGoHome: () => void;
  onOpenUnits: () => void;
  onToggleEnglish: () => void;
  onToggleMute: () => void;
  onRepeatAudio: () => void;
  onToggleSceneView: () => void;
}

export function TopHud({
  mode,
  unitLabel,
  blockLabel,
  progressText,
  score,
  streak,
  englishSubtitles,
  voiceMuted,
  canRepeatAudio,
  canToggleSceneView,
  sceneViewOnly,
  onGoHome,
  onOpenUnits,
  onToggleEnglish,
  onToggleMute,
  onRepeatAudio,
  onToggleSceneView,
}: TopHudProps) {
  const warmBtn =
    'bg-[#fbf3e3]/96 text-[#342419] border border-[#b89773] hover:bg-[#f2e4c9] transition-colors shadow-sm';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5">
      {/* Left Zone: Home & Units */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 min-w-0">
        {mode === 'lesson' ? (
          <>
            <button
              type="button"
              onClick={onGoHome}
              aria-label="Volver al inicio"
              className={`flex items-center justify-center w-9 h-9 rounded-lg shrink-0 ${warmBtn}`}
            >
              <Home className="w-4 h-4 text-[#6d4e34]" />
            </button>
            <button
              type="button"
              onClick={onOpenUnits}
              aria-label="Abrir selector de unidades"
              title="Unidades"
              className={`flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 ${warmBtn}`}
            >
              <BookOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#8a5d36]" />
              <span className="hidden sm:inline">Unidades</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2 px-3 h-9 rounded-lg bg-[#fbf3e3]/95 text-[#2e2017] border border-[#b89773] shadow-sm">
            <span className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
              Estudio Español
            </span>
          </div>
        )}
      </div>

      {/* Center Zone: Active Unit & Step (matching concept top center parchment bar) */}
      {mode === 'lesson' && unitLabel && (
        <div className="pointer-events-auto hidden md:flex items-center gap-2 px-3.5 h-9 rounded-lg bg-[#fbf3e3]/95 text-[#342419] border border-[#b89773] text-xs whitespace-nowrap truncate shadow-sm">
          <span className="font-bold text-[#2b1e15]">{unitLabel}</span>
          {blockLabel && (
            <>
              <span aria-hidden="true" className="text-[#a48668]">·</span>
              <span className="font-medium text-[#5c4534]">{blockLabel}</span>
            </>
          )}
          {progressText && (
            <>
              <span aria-hidden="true" className="text-[#a48668]">·</span>
              <span className="font-mono-nums font-bold text-[#2b1e15]">{progressText}</span>
            </>
          )}
        </div>
      )}

      {/* Right Zone: Score/Streak + Voice + Discrete 3D View Toggle + EN Toggle */}
      <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
        <div
          aria-label={`Puntuación ${score}, racha ${streak}`}
          className="flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 h-9 rounded-lg bg-[#fbf3e3]/96 text-[#342419] border border-[#b89773] text-xs shadow-sm whitespace-nowrap"
        >
          <span className="flex items-center gap-1">
            <span className="hidden sm:inline text-[#7c6047] text-[11px] font-semibold">PTS:</span>
            <span className="font-mono-nums font-bold text-xs sm:text-sm text-[#2c1f16]">
              {Math.round(score)}
            </span>
          </span>
          <span aria-hidden="true" className="text-[#c7ab8b]">|</span>
          <span className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#c96838] shrink-0" />
            <span className="hidden sm:inline text-[#7c6047] text-[11px] font-semibold">RACHA</span>
            <span className="font-mono-nums font-bold text-xs sm:text-sm text-[#2c5d41]">
              {Math.round(streak)}
            </span>
          </span>
        </div>

        {canRepeatAudio && (
          <button
            type="button"
            onClick={onRepeatAudio}
            aria-label="Repetir audio"
            title="Repetir audio"
            className={`flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${warmBtn}`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#8a5d36]" />
            <span className="hidden lg:inline">Repetir</span>
          </button>
        )}

        {canToggleSceneView && (
          <button
            type="button"
            onClick={onToggleSceneView}
            aria-pressed={sceneViewOnly}
            aria-label={sceneViewOnly ? 'Mostrar panel de ejercicio' : 'Ver escena 3D completa'}
            title={sceneViewOnly ? 'Mostrar actividad' : 'Vista 3D libre'}
            className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-colors shrink-0 shadow-sm ${
              sceneViewOnly
                ? 'bg-[#3c6e55] text-[#f8f5ec] border-[#2c5440]'
                : warmBtn
            }`}
          >
            {sceneViewOnly ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-[#6d4e34]" />}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={voiceMuted ? 'Activar voz y sonido' : 'Silenciar voz y sonido'}
          aria-pressed={voiceMuted}
          title={voiceMuted ? 'Activar voz' : 'Silenciar voz'}
          className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-colors shrink-0 shadow-sm ${
            voiceMuted
              ? 'bg-[#9d3f31] text-[#fff6f2] border-[#782c21]'
              : warmBtn
          }`}
        >
          {voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#6d4e34]" />}
        </button>

        <button
          type="button"
          onClick={onToggleEnglish}
          aria-pressed={englishSubtitles}
          aria-label={`Subtítulos en inglés: ${englishSubtitles ? 'activados' : 'desactivados'}`}
          className={`flex items-center justify-center h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 shadow-sm ${
            englishSubtitles
              ? 'bg-[#3c6e55] text-[#f8f5ec] border-[#2c5440]'
              : warmBtn
          }`}
        >
          EN: {englishSubtitles ? 'ON' : 'OFF'}
        </button>
      </div>
    </header>
  );
}
