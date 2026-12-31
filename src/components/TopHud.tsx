import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Flame,
  Home,
  Mic,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { SpanishVoiceOption } from '../audio/voiceManager';

interface TopHudProps {
  mode: 'title' | 'lesson';
  unitLabel?: string;
  blockLabel?: string;
  progressText?: string;
  score: number;
  streak: number;
  englishSubtitles: boolean;
  voiceMuted: boolean;
  availableVoices: SpanishVoiceOption[];
  preferredVoiceURI: string;
  canRepeatAudio: boolean;
  canToggleSceneView: boolean;
  sceneViewOnly: boolean;
  onGoHome: () => void;
  onOpenUnits: () => void;
  onToggleEnglish: () => void;
  onToggleMute: () => void;
  onSelectVoice: (voiceURI: string) => void;
  onPreviewVoice: (voiceURI: string) => void;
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
  availableVoices,
  preferredVoiceURI,
  canRepeatAudio,
  canToggleSceneView,
  sceneViewOnly,
  onGoHome,
  onOpenUnits,
  onToggleEnglish,
  onToggleMute,
  onSelectVoice,
  onPreviewVoice,
  onRepeatAudio,
  onToggleSceneView,
}: TopHudProps) {
  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false);
  const voiceMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!voiceMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      if (
        voiceMenuRef.current &&
        !voiceMenuRef.current.contains(e.target as Node)
      ) {
        setVoiceMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVoiceMenuOpen(false);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [voiceMenuOpen]);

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

      {/* Center Zone: Active Unit & Step */}
      {mode === 'lesson' && unitLabel && (
        <div className="pointer-events-auto hidden md:flex items-center gap-2 px-3.5 h-9 rounded-lg bg-[#fbf3e3]/95 text-[#342419] border border-[#b89773] text-xs whitespace-nowrap truncate shadow-sm">
          <span className="font-bold text-[#2b1e15]">{unitLabel}</span>
          {blockLabel && (
            <>
              <span aria-hidden="true" className="text-[#a48668]">
                ·
              </span>
              <span className="font-medium text-[#5c4534]">{blockLabel}</span>
            </>
          )}
          {progressText && (
            <>
              <span aria-hidden="true" className="text-[#a48668]">
                ·
              </span>
              <span className="font-mono-nums font-bold text-[#2b1e15]">
                {progressText}
              </span>
            </>
          )}
        </div>
      )}

      {/* Right Zone: Score/Streak + Repeat + 3D View + Voice Picker + Mute + EN Toggle */}
      <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
        <div
          aria-label={`Puntuación ${score}, racha ${streak}`}
          className="flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 h-9 rounded-lg bg-[#fbf3e3]/96 text-[#342419] border border-[#b89773] text-xs shadow-sm whitespace-nowrap"
        >
          <span className="flex items-center gap-1">
            <span className="hidden sm:inline text-[#7c6047] text-[11px] font-semibold">
              PTS:
            </span>
            <span className="font-mono-nums font-bold text-xs sm:text-sm text-[#2c1f16]">
              {Math.round(score)}
            </span>
          </span>
          <span aria-hidden="true" className="text-[#c7ab8b]">
            |
          </span>
          <span className="flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#c96838] shrink-0" />
            <span className="hidden sm:inline text-[#7c6047] text-[11px] font-semibold">
              RACHA
            </span>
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
            aria-label={
              sceneViewOnly
                ? 'Mostrar panel de ejercicio'
                : 'Ver escena 3D completa'
            }
            title={sceneViewOnly ? 'Mostrar actividad' : 'Vista 3D libre'}
            className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-colors shrink-0 shadow-sm ${
              sceneViewOnly
                ? 'bg-[#3c6e55] text-[#f8f5ec] border-[#2c5440]'
                : warmBtn
            }`}
          >
            {sceneViewOnly ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4 text-[#6d4e34]" />
            )}
          </button>
        )}

        {/* Compact Spanish Male Voice Selector Popover */}
        <div ref={voiceMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setVoiceMenuOpen((v) => !v)}
            aria-expanded={voiceMenuOpen}
            aria-label="Seleccionar voz del narrador"
            title="Elegir voz en español"
            className={`flex items-center justify-center gap-1 h-9 px-2 sm:px-2.5 rounded-lg border text-xs font-semibold transition-colors shrink-0 shadow-sm ${
              voiceMenuOpen
                ? 'bg-[#3c6e55] text-[#f8f5ec] border-[#2c5440]'
                : warmBtn
            }`}
          >
            <Mic
              className={`w-3.5 h-3.5 ${
                voiceMenuOpen ? 'text-[#f8f5ec]' : 'text-[#6d4e34]'
              }`}
            />
            <span className="hidden xl:inline">Voz</span>
          </button>

          {voiceMenuOpen && (
            <div
              role="dialog"
              aria-label="Selector de voz en español"
              data-testid="voice-picker-popover"
              className="absolute right-0 mt-1.5 w-64 sm:w-72 rounded-xl bg-[#fbf3e3] border-2 border-[#b89773] shadow-xl p-2.5 text-[#2c1f16] z-50"
            >
              <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#dcc7a8]">
                <span className="text-xs font-bold tracking-tight">
                  Voz del Profe (Español)
                </span>
                <button
                  type="button"
                  onClick={() => onPreviewVoice(preferredVoiceURI)}
                  aria-label="Probar voz actual"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#3c6e55] text-[#fbf8ef] text-[11px] font-semibold hover:bg-[#315b46] transition-colors"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Probar
                </button>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectVoice('');
                    onPreviewVoice('');
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                    preferredVoiceURI === ''
                      ? 'bg-[#e7d6b8] font-bold text-[#2b1e15]'
                      : 'hover:bg-[#f2e4c9]'
                  }`}
                >
                  <span className="truncate">
                    Automática (Masculina preferida)
                  </span>
                  {preferredVoiceURI === '' && (
                    <Check className="w-3.5 h-3.5 text-[#2f664a] shrink-0" />
                  )}
                </button>

                {availableVoices.length === 0 ? (
                  <p className="px-2.5 py-2 text-[11px] text-[#735943] leading-snug">
                    Usando la voz española por defecto de tu navegador.
                  </p>
                ) : (
                  availableVoices.map((v) => {
                    const selected = preferredVoiceURI === v.voiceURI;
                    return (
                      <button
                        key={v.voiceURI}
                        type="button"
                        onClick={() => {
                          onSelectVoice(v.voiceURI);
                          onPreviewVoice(v.voiceURI);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors ${
                          selected
                            ? 'bg-[#e7d6b8] font-bold text-[#2b1e15]'
                            : 'hover:bg-[#f2e4c9]'
                        }`}
                      >
                        <span className="min-w-0 flex-1 truncate">
                          {v.name}
                          <span className="ml-1 text-[10px] text-[#7a5f48] font-normal">
                            ({v.lang}
                            {v.isMaleHint ? ' · Masc.' : ''})
                          </span>
                        </span>
                        {selected && (
                          <Check className="w-3.5 h-3.5 text-[#2f664a] shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={
            voiceMuted ? 'Activar voz y sonido' : 'Silenciar voz y sonido'
          }
          aria-pressed={voiceMuted}
          title={voiceMuted ? 'Activar voz' : 'Silenciar voz'}
          className={`flex items-center justify-center w-9 h-9 rounded-lg border transition-colors shrink-0 shadow-sm ${
            voiceMuted
              ? 'bg-[#9d3f31] text-[#fff6f2] border-[#782c21]'
              : warmBtn
          }`}
        >
          {voiceMuted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#6d4e34]" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleEnglish}
          aria-pressed={englishSubtitles}
          aria-label={`Subtítulos en inglés: ${
            englishSubtitles ? 'activados' : 'desactivados'
          }`}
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
