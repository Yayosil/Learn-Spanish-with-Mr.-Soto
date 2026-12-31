/**
 * Voice & Cozy Audio Manager (Iteration 4)
 * - Web Speech API (TTS) automatically prioritizing enthusiastic MALE Spanish voices
 *   (Alvaro, Tomas, Jorge, Pablo, Raul, Diego, Alonso, Mateo, Dario, Carlos, Juan, Male, Masculino)
 *   while avoiding typically female names if a male Spanish voice is available.
 * - Expressive kid-friendly prosody (rate 1.03, pitch 1.04; joyful 1.12 on correct; playful 1.09 on gags)
 * - Reactive Spanish voice list & persisted user voice preference for TopHud Voice Picker
 * - Strict reading rule: reads ONLY prompt + "¡ATENCIÓN!" notes (never answer options or UI buttons)
 * - Fun kid-friendly rotating confirmation & retry phrases
 * - Procedural cozy + cartoon Web Audio API SFX (boing, mug_drop, disco, ufo_dino, book_jingle)
 */

const CONFIRM_PHRASES = [
  '¡Boom! ¡Lo lograste!',
  '¡Súper bien! ¡Eres un genio!',
  '¡Genial! ¡Hasta los dinosaurios aplauden!',
  '¡Exacto! ¡Punto para ti!',
] as const;

const RETRY_PHRASES = [
  '¡Uy, casi! Dale otra oportunidad.',
  '¡Ups! Esa tenía trampa, inténtalo otra vez.',
  '¡Casi casi! Revisa la pista del profe.',
] as const;

const PREFERRED_LOCALES = ['es-ES', 'es-MX', 'es-US', 'es-419', 'es'];

const MALE_VOICE_PATTERN =
  /alvaro|álvaro|tomas|tomás|jorge|pablo|raul|raúl|diego|alonso|mateo|dario|darío|carlos|juan|enrique|miguel|david|sergio|andres|andrés|rodrigo|emilio|male|masculino/i;

const FEMALE_VOICE_PATTERN =
  /helena|sabina|paulina|monica|mónica|laura|elvira|dalia|sofia|sofía|paloma|elena|lucia|lucía|marisol|conchita|carmen|female|femenino/i;

export interface SpanishVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  isMaleHint: boolean;
}

export type EasterEggSfxKind =
  | 'boing'
  | 'mug_drop'
  | 'disco'
  | 'ufo_dino'
  | 'book_jingle';

export interface VoiceChoiceInput {
  voiceURI: string;
  name: string;
  lang: string;
}

/**
 * Pure voice-scoring helper (unit-testable) that picks the best enthusiastic male Spanish voice,
 * honoring any user-selected preferredVoiceURI first.
 */
export function selectBestMaleSpanishVoice<T extends VoiceChoiceInput>(
  voices: readonly T[],
  preferredVoiceURI = ''
): T | null {
  if (!voices.length) return null;

  if (preferredVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }

  const spanishVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('es')
  );
  if (!spanishVoices.length) {
    return voices[0] ?? null;
  }

  const scoreVoice = (v: T): number => {
    const name = v.name;
    const langLower = v.lang.toLowerCase();
    let score = 0;

    // Locale preference bonus
    const locIdx = PREFERRED_LOCALES.findIndex((loc) =>
      langLower.startsWith(loc.toLowerCase())
    );
    if (locIdx !== -1) {
      score += (PREFERRED_LOCALES.length - locIdx) * 4;
    }

    const isMale = MALE_VOICE_PATTERN.test(name);
    const isFemale = FEMALE_VOICE_PATTERN.test(name);

    if (isMale && !isFemale) {
      score += 100;
    } else if (!isFemale) {
      // Neutral / unspecified gender Spanish voice preferred over explicitly female voice
      score += 35;
    } else {
      score -= 40;
    }

    if (/natural|online|google|enhanced|premium/i.test(name)) {
      score += 12;
    }

    return score;
  };

  let best = spanishVoices[0];
  let bestScore = scoreVoice(best);
  for (let i = 1; i < spanishVoices.length; i++) {
    const s = scoreVoice(spanishVoices[i]);
    if (s > bestScore) {
      bestScore = s;
      best = spanishVoices[i];
    }
  }
  return best;
}

type SpeakingListener = (speaking: boolean) => void;
type VoicesListener = (voices: SpanishVoiceOption[]) => void;

interface SpeakOptions {
  rate?: number;
  pitch?: number;
  forceUnmutedCheck?: boolean;
}

export class VoiceManager {
  private muted = false;
  private unlocked = false;
  private preferredVoiceURI = '';
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private cachedSpanishVoices: SpanishVoiceOption[] = [];
  private audioCtx: AudioContext | null = null;
  private confirmIdx = 0;
  private retryIdx = 0;
  private lastSpokenText = '';
  private voicesBound = false;
  private speaking = false;
  private speechToken = 0;
  private speakingFallbackTimer: number | null = null;
  private listeners = new Set<SpeakingListener>();
  private voicesListeners = new Set<VoicesListener>();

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

  public subscribeVoices(cb: VoicesListener): () => void {
    this.voicesListeners.add(cb);
    cb(this.cachedSpanishVoices);
    return () => {
      this.voicesListeners.delete(cb);
    };
  }

  public getSpanishVoices(): SpanishVoiceOption[] {
    return this.cachedSpanishVoices;
  }

  public getActiveVoiceName(): string {
    return this.selectedVoice?.name ?? 'Automática (Masculina)';
  }

  public setPreferredVoiceURI(voiceURI: string): void {
    this.preferredVoiceURI = voiceURI;
    this.refreshVoiceSelection();
  }

  public getPreferredVoiceURI(): string {
    return this.preferredVoiceURI;
  }

  public previewVoice(voiceURI?: string): void {
    this.unlockAudio();
    if (typeof voiceURI === 'string') {
      this.setPreferredVoiceURI(voiceURI);
    }
    const prevMuted = this.muted;
    this.muted = false;
    this.speakNow(
      '¡Hola! ¡Soy el Profesor Eduardo Soto, listo para esta aventura en español!',
      { rate: 1.04, pitch: 1.08, forceUnmutedCheck: true }
    );
    this.muted = prevMuted;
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

  private refreshVoiceSelection(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    let voices: SpeechSynthesisVoice[] = [];
    try {
      voices = window.speechSynthesis.getVoices();
    } catch {
      return;
    }
    if (!voices.length) return;

    this.selectedVoice = selectBestMaleSpanishVoice(
      voices,
      this.preferredVoiceURI
    );

    const spanish = voices
      .filter((v) => v.lang.toLowerCase().startsWith('es'))
      .map<SpanishVoiceOption>((v) => ({
        voiceURI: v.voiceURI,
        name: v.name,
        lang: v.lang,
        isMaleHint:
          MALE_VOICE_PATTERN.test(v.name) && !FEMALE_VOICE_PATTERN.test(v.name),
      }))
      .sort((a, b) => {
        if (a.isMaleHint !== b.isMaleHint) return a.isMaleHint ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

    this.cachedSpanishVoices = spanish;
    for (const cb of this.voicesListeners) {
      cb(spanish);
    }
  }

  private initVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.refreshVoiceSelection();
    if (!this.voicesBound && 'onvoiceschanged' in window.speechSynthesis) {
      this.voicesBound = true;
      window.speechSynthesis.onvoiceschanged = () => {
        this.refreshVoiceSelection();
      };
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
    this.speakNow(combined, { rate: 1.03, pitch: 1.04 });
  }

  public repeatLast(): void {
    if (!this.lastSpokenText) return;
    this.speakNow(this.lastSpokenText, {
      rate: 1.02,
      pitch: 1.04,
      forceUnmutedCheck: true,
    });
  }

  public speakConfirm(customPhrase?: string): string {
    const phrase =
      customPhrase ?? CONFIRM_PHRASES[this.confirmIdx % CONFIRM_PHRASES.length];
    this.confirmIdx += 1;
    this.playChime('correct');
    this.speakNow(phrase, { rate: 1.05, pitch: 1.12 });
    return phrase;
  }

  public speakRetry(): string {
    const phrase = RETRY_PHRASES[this.retryIdx % RETRY_PHRASES.length];
    this.retryIdx += 1;
    this.playChime('wrong');
    this.speakNow(phrase, { rate: 1.02, pitch: 1.02 });
    return phrase;
  }

  /**
   * Speaks playful professor easter-egg joke with enthusiastic/dramatic prosody
   * (does not overwrite lastSpokenText so "Repetir" still repeats the active lesson prompt!).
   */
  public speakEasterEgg(textEs: string, sfx?: EasterEggSfxKind): void {
    if (sfx) {
      this.playEasterEggSfx(sfx);
    }
    this.speakNow(textEs, { rate: 1.06, pitch: 1.1 });
  }

  public playSoftClick(): void {
    if (this.muted) return;
    this.playChime('click');
  }

  public playUnitCompleteFanfare(): void {
    if (this.muted) return;
    this.playChime('fanfare');
  }

  /**
   * Procedural cartoon Web Audio SFX for classroom easter eggs (zero external audio files needed).
   */
  public playEasterEggSfx(kind: EasterEggSfxKind): void {
    if (this.muted) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'boing') {
      // Elastic cartoon boing/pop pitch sweep
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.17);
      osc.frequency.exponentialRampToValueAtTime(440, now + 0.25);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.34);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (kind === 'mug_drop') {
      // Little ceramic hop + descending whistle + clink/splash
      const whistle = ctx.createOscillator();
      const wGain = ctx.createGain();
      whistle.type = 'triangle';
      whistle.frequency.setValueAtTime(640, now);
      whistle.frequency.exponentialRampToValueAtTime(160, now + 0.26);
      wGain.gain.setValueAtTime(0.001, now);
      wGain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
      wGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      whistle.connect(wGain);
      wGain.connect(ctx.destination);
      whistle.start(now);
      whistle.stop(now + 0.3);

      // Ceramic clink on landing
      const clink = ctx.createOscillator();
      const cGain = ctx.createGain();
      clink.type = 'sine';
      clink.frequency.setValueAtTime(1180, now + 0.24);
      clink.frequency.exponentialRampToValueAtTime(840, now + 0.34);
      cGain.gain.setValueAtTime(0.0001, now + 0.24);
      cGain.gain.exponentialRampToValueAtTime(0.09, now + 0.25);
      cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      clink.connect(cGain);
      cGain.connect(ctx.destination);
      clink.start(now + 0.24);
      clink.stop(now + 0.44);
    } else if (kind === 'disco') {
      // Funky 5-note disco synth riff
      const notes = [392, 493.88, 587.33, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + idx * 0.075;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.045, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.14);
      });
    } else if (kind === 'ufo_dino') {
      // Friendly sci-fi wobble + playful dino chirp
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.22);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.45);
      lfo.frequency.setValueAtTime(16, now);
      lfoGain.gain.setValueAtTime(48, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.5);
      lfo.stop(now + 0.5);
    } else if (kind === 'book_jingle') {
      // Ascending xylophone dance tinkle
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.065;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.085, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    }
  }

  private speakNow(text: string, opts: SpeakOptions = {}): void {
    const { rate = 1.03, pitch = 1.04, forceUnmutedCheck = false } = opts;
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
    const estimatedMs = Math.min(8000, Math.max(1200, text.length * 58));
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
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = 0.96;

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
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + startOffset + duration
      );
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
