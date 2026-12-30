/**
 * Voice & Cozy Audio Manager
 * - Web Speech API (TTS) automatically selecting best es-ES / es-MX / es-US voice at rate 0.96
 * - Strict reading rule: reads ONLY prompt + "¡ATENCIÓN!" notes (never answer options or UI buttons)
 * - Rotating natural Spanish confirmation & constructive retry phrases
 * - Procedural cozy Web Audio API chimes (warm marimba/kalimba chord & soft muted wood tap)
 * - Mobile first-touch AudioContext & speechSynthesis unlock
 * - Speaking state listener synced with Profesor Eduardo Soto animations & camera choreography
 */

const CONFIRM_PHRASES = [
  '¡Correcto!',
  '¡Muy bien!',
  '¡Exacto!',
  '¡Excelente trabajo!',
] as const;

const RETRY_PHRASES = [
  'No exactamente, inténtalo de nuevo.',
  'Casi, revisa la regla.',
  'Ups, pon atención a esa excepción.',
] as const;

const PREFERRED_LOCALES = ['es-ES', 'es-MX', 'es-US', 'es-419', 'es'];

type SpeakingListener = (speaking: boolean) => void;

export class VoiceManager {
  private muted = false;
  private unlocked = false;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private audioCtx: AudioContext | null = null;
  private confirmIdx = 0;
  private retryIdx = 0;
  private lastSpokenText = '';
  private voicesBound = false;
  private speaking = false;
  private speechToken = 0;
  private speakingFallbackTimer: number | null = null;
  private listeners = new Set<SpeakingListener>();

  constructor() {
    this.initVoices();
  }

  /**
   * Unlocks Web Audio API and primes speechSynthesis on the first user pointer/touch gesture
   * (essential on iOS Safari & Android Chrome).
   */
  public unlockAudio(): void {
    if (this.unlocked) return;
    this.unlocked = true;
    const ctx = this.ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    // Play an inaudible 1-sample buffer to satisfy strict mobile Safari autoplay gates
    if (ctx) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
      } catch {
        // Ignore if context cannot start yet
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.initVoices();
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // Ignore
      }
    }
  }

  public subscribeSpeaking(cb: SpeakingListener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  private setSpeakingState(next: boolean): void {
    if (this.speaking === next) return;
    this.speaking = next;
    for (const cb of this.listeners) {
      cb(next);
    }
  }

  private clearFallbackTimer(): void {
    if (this.speakingFallbackTimer !== null) {
      window.clearTimeout(this.speakingFallbackTimer);
      this.speakingFallbackTimer = null;
    }
  }

  private initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      for (const locale of PREFERRED_LOCALES) {
        const lower = locale.toLowerCase();
        const preferred = voices.find(
          (v) =>
            v.lang.toLowerCase().startsWith(lower) &&
            /google|natural|monica|paulina|elena|helena|sabina|lucia|jorge/i.test(v.name)
        );
        if (preferred) {
          this.selectedVoice = preferred;
          return;
        }
        const match = voices.find((v) => v.lang.toLowerCase().startsWith(lower));
        if (match) {
          this.selectedVoice = match;
          return;
        }
      }
      this.selectedVoice = voices[0] ?? null;
    };

    pick();
    if (!this.voicesBound && 'onvoiceschanged' in window.speechSynthesis) {
      this.voicesBound = true;
      window.speechSynthesis.onvoiceschanged = pick;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.cancelSpeech();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public cancelSpeech(): void {
    this.speechToken += 1;
    this.clearFallbackTimer();
    this.setSpeakingState(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancellation quirks
      }
    }
  }

  /**
   * Speaks ONLY the provided Spanish pedagogical text (prompt + optional attention note).
   * Always cancels previous speech first to avoid overlaps.
   */
  public speakPrompt(promptEs: string, attentionEs?: string): void {
    const combined = attentionEs
      ? `${promptEs.trim()} ${attentionEs.trim()}`
      : promptEs.trim();
    this.lastSpokenText = combined;
    this.speakNow(combined);
  }

  public repeatLast(): void {
    if (!this.lastSpokenText) return;
    this.speakNow(this.lastSpokenText, true);
  }

  public speakConfirm(customPhrase?: string): string {
    const phrase =
      customPhrase ?? CONFIRM_PHRASES[this.confirmIdx % CONFIRM_PHRASES.length];
    this.confirmIdx += 1;
    this.playChime('correct');
    this.speakNow(phrase);
    return phrase;
  }

  public speakRetry(): string {
    const phrase = RETRY_PHRASES[this.retryIdx % RETRY_PHRASES.length];
    this.retryIdx += 1;
    this.playChime('wrong');
    this.speakNow(phrase);
    return phrase;
  }

  public playSoftClick(): void {
    if (this.muted) return;
    this.playChime('click');
  }

  public playUnitCompleteFanfare(): void {
    if (this.muted) return;
    this.playChime('fanfare');
  }

  private speakNow(text: string, forceUnmutedCheck = false): void {
    if (this.muted && !forceUnmutedCheck) return;
    if (this.muted) return;
    if (!text.trim()) return;

    this.cancelSpeech();
    const token = this.speechToken;

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }

    if (!this.selectedVoice) this.initVoices();

    // Mark speaking immediately so Profesor Soto animates even if browser TTS takes a moment
    this.setSpeakingState(true);

    // Safety timer so speaking state always finishes cleanly on browsers where onend doesn't fire
    const estimatedMs = Math.min(8000, Math.max(1200, text.length * 62));
    this.speakingFallbackTimer = window.setTimeout(() => {
      if (this.speechToken === token) {
        this.setSpeakingState(false);
      }
    }, estimatedMs);

    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = this.selectedVoice?.lang || 'es-ES';
      if (this.selectedVoice) {
        utter.voice = this.selectedVoice;
      }
      utter.rate = 0.96;
      utter.pitch = 1.02;
      utter.volume = 0.95;

      utter.onstart = () => {
        if (this.speechToken === token) {
          this.setSpeakingState(true);
        }
      };
      utter.onend = () => {
        if (this.speechToken === token) {
          this.clearFallbackTimer();
          this.setSpeakingState(false);
        }
      };
      utter.onerror = () => {
        if (this.speechToken === token) {
          this.clearFallbackTimer();
          this.setSpeakingState(false);
        }
      };

      window.speechSynthesis.speak(utter);
    } catch {
      if (this.speechToken === token) {
        this.clearFallbackTimer();
        this.setSpeakingState(false);
      }
    }
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.audioCtx) {
      try {
        this.audioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  private playChime(kind: 'correct' | 'wrong' | 'click' | 'fanfare'): void {
    if (this.muted) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const playNote = (
      freq: number,
      startOffset: number,
      duration: number,
      gainPeak: number,
      type: OscillatorType = 'sine'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (kind === 'correct') {
      playNote(523.25, 0, 0.24, 0.09, 'triangle');
      playNote(659.25, 0.08, 0.28, 0.085, 'sine');
      playNote(783.99, 0.16, 0.36, 0.08, 'sine');
    } else if (kind === 'wrong') {
      playNote(246.94, 0, 0.16, 0.075, 'triangle');
      playNote(207.65, 0.11, 0.22, 0.065, 'triangle');
    } else if (kind === 'click') {
      playNote(440, 0, 0.06, 0.035, 'sine');
    } else if (kind === 'fanfare') {
      playNote(523.25, 0, 0.22, 0.08, 'triangle');
      playNote(659.25, 0.1, 0.22, 0.08, 'triangle');
      playNote(783.99, 0.2, 0.26, 0.085, 'sine');
      playNote(1046.5, 0.32, 0.48, 0.09, 'sine');
    }
  }
}

export const voiceManager = new VoiceManager();
