'use client';

import type { NarrationCue, SfxEvent } from './lesson-timeline';
import { getSceneVoiceStyle } from './lesson-timeline';

export type VoiceEngine = 'gemini' | 'browser' | 'off';
export type GeminiTtsModel =
  | 'gemini-3.8-flash-lite-tts'
  | 'gemini-3.8-flash-tts';
export type GeminiVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
export type MusicMood = 'classroom-lofi' | 'acoustic-chimes' | 'calm-piano' | 'off';

export interface AudioStudioSettings {
  voiceEngine: VoiceEngine;
  geminiModel: GeminiTtsModel;
  geminiVoice: GeminiVoiceName;
  voiceSpeed: number; // 0.85, 0.95, 1.0, 1.15
  musicMood: MusicMood;
  sfxEnabled: boolean;
  subtitlesEnabled: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioStudioSettings = {
  voiceEngine: 'gemini',
  geminiModel: 'gemini-3.8-flash-lite-tts',
  geminiVoice: 'Kore',
  voiceSpeed: 0.95,
  musicMood: 'classroom-lofi',
  sfxEnabled: true,
  subtitlesEnabled: true,
};

export interface SpeechStatus {
  loading?: boolean;
  playing?: boolean;
  error?: string | null;
}

interface FetchWavResult {
  wavBuffer: ArrayBuffer | null;
  error: string | null;
  rateLimited?: boolean;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Self-contained Web Audio API + Gemini 3.8 TTS studio manager:
 * - Synthesizes crisp educational SFX (pencil, ruler, protractor snap, chimes, error buzz)
 * - Synthesizes soft classroom background chords that automatically duck under teacher narration
 * - Orchestrates Gemini 3.8 Flash Lite TTS / Flash TTS via /api/tts using unlocked Web Audio playback
 *   (immune to async HTMLAudioElement autoplay blocks) and shares cached WAV buffers with WebM export
 */
export class LessonAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private activeSource: AudioBufferSourceNode | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private wavCache = new Map<string, ArrayBuffer>();
  private decodedCache = new Map<string, AudioBuffer>();
  private inflight = new Map<string, Promise<FetchWavResult>>();
  private activeRequestToken = 0;
  private rateLimitUntilMs = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.musicGain.connect(this.ctx.destination);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.voiceGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Call synchronously inside click/keydown handlers to unlock Web Audio before async Gemini TTS fetches.
   */
  public unlockAudio(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private setMusicDucking(speaking: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const target = speaking ? 0.35 : 1.0;
    try {
      this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    } catch {
      // ignore scheduling races
    }
  }

  public playSfx(kind: SfxEvent, enabled: boolean): void {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'chime' || kind === 'complete') {
      const notes =
        kind === 'complete' ? [523.25, 659.25, 783.99, 1046.5] : [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.075, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.38);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.4);
      });
      return;
    }

    if (kind === 'error') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(165, now + 0.22);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    if (kind === 'pencil') {
      const bufferSize = Math.floor(ctx.sampleRate * 0.16);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'protractor' ? 'sine' : 'triangle';
    const baseFreq = kind === 'protractor' ? 660 : kind === 'ruler' ? 420 : 780;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.06);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public startMusic(mood: MusicMood): void {
    this.stopMusic();
    if (mood === 'off') return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const progressions: Record<Exclude<MusicMood, 'off'>, number[][]> = {
      'classroom-lofi': [
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [196.0, 246.94, 293.66],
      ],
      'acoustic-chimes': [
        [392.0, 493.88, 587.33],
        [329.63, 392.0, 493.88],
        [261.63, 329.63, 392.0],
        [293.66, 369.99, 440.0],
      ],
      'calm-piano': [
        [261.63, 392.0, 493.88],
        [220.0, 329.63, 440.0],
        [174.61, 261.63, 349.23],
        [196.0, 293.66, 392.0],
      ],
    };

    const chords = progressions[mood];
    const playChord = () => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const chord = chords[this.musicStep % chords.length];
      this.musicStep += 1;

      chord.forEach((freq, i) => {
        if (!this.ctx || !this.musicGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = mood === 'acoustic-chimes' ? 'sine' : 'triangle';
        const offset = mood === 'acoustic-chimes' ? i * 0.14 : i * 0.04;
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.012, now + offset + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 2.2);
        osc.connect(gain);
        gain.connect(this.musicGain);
        osc.start(now + offset);
        osc.stop(now + offset + 2.3);
      });
    };

    playChord();
    this.musicTimer = setInterval(playChord, 2600);
  }

  public stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopSpeech(): void {
    this.activeRequestToken += 1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // already stopped
      }
      this.activeSource = null;
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.pause();
      this.activeAudioEl.currentTime = 0;
      this.activeAudioEl = null;
    }
    this.setMusicDucking(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private getCacheKey(
    cueId: string,
    settings: Pick<AudioStudioSettings, 'geminiModel' | 'geminiVoice'>
  ): string {
    return `${settings.geminiModel}:${settings.geminiVoice}:${cueId}`;
  }

  public hasCachedCue(
    cueId: string,
    settings: Pick<AudioStudioSettings, 'geminiModel' | 'geminiVoice'>
  ): boolean {
    return this.wavCache.has(this.getCacheKey(cueId, settings));
  }

  public async fetchGeminiWavBuffer(
    cueId: string,
    text: string,
    sceneId: string,
    settings: Pick<AudioStudioSettings, 'geminiModel' | 'geminiVoice'>,
    customStyle?: string
  ): Promise<FetchWavResult> {
    const key = this.getCacheKey(cueId, settings);
    const existing = this.wavCache.get(key);
    if (existing) {
      return { wavBuffer: existing, error: null };
    }

    const pending = this.inflight.get(key);
    if (pending) {
      return pending;
    }

    const requestPromise = (async (): Promise<FetchWavResult> => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voiceName: settings.geminiVoice,
            model: settings.geminiModel,
            style: customStyle ?? getSceneVoiceStyle(sceneId),
          }),
        });

        const data = (await res.json()) as {
          audioBase64?: string;
          error?: string;
        };

        if (!res.ok || !data.audioBase64) {
          const isRateLimit = res.status === 429;
          if (isRateLimit) {
            this.rateLimitUntilMs = Date.now() + 8000;
          }
          return {
            wavBuffer: null,
            error:
              data.error ||
              'Gemini TTS unavailable — try switching to Browser Voice.',
            rateLimited: isRateLimit,
          };
        }

        const wavBuffer = base64ToArrayBuffer(data.audioBase64);
        this.wavCache.set(key, wavBuffer);
        return { wavBuffer, error: null };
      } catch {
        return {
          wavBuffer: null,
          error:
            'Network error reaching Gemini TTS — check connection or switch to Browser Voice.',
        };
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, requestPromise);
    return requestPromise;
  }

  /**
   * Politely pre-generates the next upcoming Gemini TTS cue so transitions have zero latency.
   */
  public prefetchCues(
    cues: NarrationCue[],
    settings: AudioStudioSettings
  ): void {
    if (settings.voiceEngine !== 'gemini') return;
    if (Date.now() < this.rateLimitUntilMs) return;

    for (const cue of cues) {
      const key = this.getCacheKey(cue.id, settings);
      if (!this.wavCache.has(key) && !this.inflight.has(key)) {
        void this.fetchGeminiWavBuffer(
          cue.id,
          cue.text,
          cue.sceneId,
          settings,
          cue.voiceStyle
        );
      }
    }
  }

  private speakWithBrowser(
    text: string,
    speed: number,
    token: number,
    onStatus?: (status: SpeechStatus) => void
  ): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    this.setMusicDucking(true);
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = speed;
    utter.pitch = 1.03;
    utter.lang = 'en-GB';
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find(
        (v) =>
          /en-(GB|US)/i.test(v.lang) &&
          /natural|google|samantha|daniel|female/i.test(v.name)
      ) || voices.find((v) => /^en/i.test(v.lang));
    if (preferred) utter.voice = preferred;
    utter.onend = () => {
      if (this.activeRequestToken === token) {
        this.setMusicDucking(false);
        onStatus?.({ playing: false });
      }
    };
    window.speechSynthesis.speak(utter);
  }

  public async speakCue(
    cueId: string,
    text: string,
    sceneId: string,
    settings: AudioStudioSettings,
    onStatus?: (status: SpeechStatus) => void,
    customStyle?: string
  ): Promise<boolean> {
    this.stopSpeech();
    if (settings.voiceEngine === 'off') {
      onStatus?.({ loading: false, playing: false, error: null });
      return false;
    }

    const token = this.activeRequestToken;

    if (settings.voiceEngine === 'browser') {
      onStatus?.({ loading: false, playing: true, error: null });
      this.speakWithBrowser(text, settings.voiceSpeed, token, onStatus);
      return true;
    }

    const key = this.getCacheKey(cueId, settings);
    const isAlreadyCached = this.wavCache.has(key);

    // If temporarily rate-limited and clip isn't cached yet, keep lesson audible with temporary browser voice
    if (!isAlreadyCached && Date.now() < this.rateLimitUntilMs) {
      onStatus?.({
        loading: false,
        playing: true,
        error:
          'Gemini TTS rate limit cooling down — using backup voice for this line.',
      });
      this.speakWithBrowser(text, settings.voiceSpeed, token, onStatus);
      return false;
    }

    if (!isAlreadyCached) {
      onStatus?.({ loading: true, playing: false, error: null });
    }

    const { wavBuffer, error, rateLimited } = await this.fetchGeminiWavBuffer(
      cueId,
      text,
      sceneId,
      settings,
      customStyle
    );

    if (this.activeRequestToken !== token) return false;

    if (!wavBuffer) {
      if (rateLimited) {
        onStatus?.({
          loading: false,
          playing: true,
          error:
            'Gemini TTS rate limit reached briefly — using backup voice while quota resets.',
        });
        this.speakWithBrowser(text, settings.voiceSpeed, token, onStatus);
      } else {
        onStatus?.({
          loading: false,
          playing: false,
          error: error || 'Gemini TTS unavailable.',
        });
      }
      return false;
    }

    // Play decoded Gemini WAV via unlocked Web Audio API (avoids async HTMLAudioElement autoplay blocks)
    const ctx = this.ensureContext();
    if (ctx && this.voiceGain) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        let audioBuffer = this.decodedCache.get(key);
        if (!audioBuffer) {
          // Clone slice because decodeAudioData detaches the passed ArrayBuffer
          audioBuffer = await ctx.decodeAudioData(wavBuffer.slice(0));
          this.decodedCache.set(key, audioBuffer);
        }

        if (this.activeRequestToken !== token) return false;

        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.playbackRate.value = settings.voiceSpeed;
        source.connect(this.voiceGain);
        source.onended = () => {
          if (this.activeRequestToken === token) {
            this.activeSource = null;
            this.setMusicDucking(false);
            onStatus?.({ playing: false });
          }
        };

        this.activeSource = source;
        this.setMusicDucking(true);
        onStatus?.({ loading: false, playing: true, error: null });
        source.start(0);
        return true;
      } catch {
        // Fall through to HTMLAudioElement fallback below
      }
    }

    if (this.activeRequestToken !== token) return false;

    const blob = new Blob([wavBuffer.slice(0)], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    onStatus?.({ loading: false, playing: true, error: null });
    const audio = new Audio(url);
    audio.playbackRate = settings.voiceSpeed;
    audio.onended = () => {
      URL.revokeObjectURL(url);
      if (this.activeRequestToken === token) {
        this.setMusicDucking(false);
        onStatus?.({ playing: false });
      }
    };
    this.activeAudioEl = audio;
    this.setMusicDucking(true);
    audio.play().catch(() => {
      URL.revokeObjectURL(url);
      if (this.activeRequestToken === token) {
        this.setMusicDucking(false);
        onStatus?.({ playing: false });
      }
    });
    return true;
  }

  public dispose(): void {
    this.stopMusic();
    this.stopSpeech();
    this.wavCache.clear();
    this.decodedCache.clear();
    this.inflight.clear();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.musicGain = null;
      this.voiceGain = null;
    }
  }
}
