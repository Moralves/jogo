/**
 * Studio-grade music playback backends used by MusicAudioService.
 *
 * - HtmlAudioMusicPlayer: streams long tracks via <audio loop> with smooth
 *   volume fades (low RAM footprint for multi-minute tracks).
 * - BufferLoopMusicPlayer: decodes short tracks via Web Audio, builds a
 *   phase-locked raised-cosine crossfaded seamless loop buffer (zero encoder
 *   silence gap, zero click, full natural reverb tail), and uses sample-accurate
 *   GainNode ramps for click-free fades and crossfades.
 */

import { buildSeamlessLoopChannels, SeamlessLoopSpec } from './seamless-loop.dsp';

export interface MusicPlayer {
  readonly playing: boolean;
  fadeInAndPlay(targetGain: number, fadeMs: number): void;
  fadeOutAndPause(fadeMs: number, rewindAfter?: boolean): void;
  setGain(targetGain: number, rampMs?: number): void;
  rewind(): void;
  dispose(): void;
}

const FADE_TICK_MS = 16;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export class HtmlAudioMusicPlayer implements MusicPlayer {
  private readonly audio: HTMLAudioElement;
  private wantsPlay = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  constructor(url: string) {
    this.audio = new Audio(url);
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.audio.volume = 0;
  }

  get playing(): boolean {
    return this.wantsPlay;
  }

  fadeInAndPlay(targetGain: number, fadeMs: number): void {
    const goal = clamp01(targetGain);
    this.wantsPlay = true;
    this.cancelFade();

    this.audio.muted = false;
    if (this.audio.paused) {
      this.audio.volume = fadeMs > 0 ? 0 : goal;
      const playPromise = this.audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => {
          // Ignore autoplay restriction errors until next user gesture
        });
      }
    }

    this.rampVolume(goal, fadeMs);
  }

  fadeOutAndPause(fadeMs: number, rewindAfter = false): void {
    this.wantsPlay = false;
    this.cancelFade();

    if (this.audio.paused) {
      this.audio.volume = 0;
      if (rewindAfter) {
        this.audio.currentTime = 0;
      }
      return;
    }

    this.rampVolume(0, fadeMs, () => {
      if (!this.wantsPlay) {
        this.audio.pause();
        if (rewindAfter) {
          this.audio.currentTime = 0;
        }
      }
    });
  }

  setGain(targetGain: number, rampMs = 60): void {
    if (!this.wantsPlay) {
      return;
    }
    this.audio.muted = false;
    this.rampVolume(clamp01(targetGain), rampMs);
  }

  rewind(): void {
    this.audio.currentTime = 0;
  }

  dispose(): void {
    this.wantsPlay = false;
    this.cancelFade();
    this.audio.pause();
    this.audio.src = '';
  }

  private rampVolume(goal: number, durationMs: number, onComplete?: () => void): void {
    this.cancelFade();
    const startVol = this.audio.volume;

    if (durationMs <= 0 || Math.abs(goal - startVol) < 0.001) {
      this.audio.volume = goal;
      onComplete?.();
      return;
    }

    const startTime = performance.now();
    this.fadeTimer = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth cosine ease for natural-sounding fades
      const eased = 0.5 * (1 - Math.cos(Math.PI * t));
      this.audio.volume = clamp01(startVol + (goal - startVol) * eased);

      if (t >= 1) {
        this.cancelFade();
        this.audio.volume = goal;
        onComplete?.();
      }
    }, FADE_TICK_MS);
  }

  private cancelFade(): void {
    if (this.fadeTimer !== null) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }
}

export class BufferLoopMusicPlayer implements MusicPlayer {
  private readonly ctx: AudioContext;
  private readonly gain: GainNode;
  private buffer: AudioBuffer | null = null;
  private loopStartSec = 0;
  private loopEndSec = 0;
  private source: AudioBufferSourceNode | null = null;

  private wantsPlay = false;
  private disposed = false;
  private targetGain = 0;
  private pendingFadeInMs = 0;
  /** Playback position (seconds into the processed buffer) to resume from. */
  private offsetSec = 0;
  /** ctx.currentTime when the current source started. */
  private startedAtCtx = 0;
  private fadeOutTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    url: string,
    private readonly loopSpec: SeamlessLoopSpec
  ) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(this.ctx.destination);
    void this.load(url);
  }

  static isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      (typeof window.AudioContext !== 'undefined' ||
        typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext !==
          'undefined')
    );
  }

  get playing(): boolean {
    return this.wantsPlay;
  }

  fadeInAndPlay(targetGain: number, fadeMs: number): void {
    this.cancelFadeOutTimer();
    this.wantsPlay = true;
    this.targetGain = clamp01(targetGain);
    this.pendingFadeInMs = Math.max(0, fadeMs);

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }

    if (!this.buffer) {
      return;
    }

    if (!this.source) {
      this.startSourceFromZeroGain(this.targetGain, this.pendingFadeInMs);
    } else {
      this.rampGain(this.targetGain, this.pendingFadeInMs);
    }
  }

  fadeOutAndPause(fadeMs: number, rewindAfter = false): void {
    this.cancelFadeOutTimer();
    this.wantsPlay = false;
    this.targetGain = 0;

    if (!this.source) {
      if (rewindAfter) {
        this.offsetSec = 0;
      }
      return;
    }

    const durationMs = Math.max(0, fadeMs);
    this.rampGain(0, durationMs);

    const finalize = (): void => {
      if (this.wantsPlay || this.disposed) {
        return;
      }
      this.offsetSec = rewindAfter ? 0 : this.currentPosition();
      this.stopSource();
    };

    if (durationMs === 0) {
      finalize();
    } else {
      this.fadeOutTimer = setTimeout(() => {
        this.fadeOutTimer = null;
        finalize();
      }, durationMs + 25);
    }
  }

  setGain(targetGain: number, rampMs = 60): void {
    this.targetGain = clamp01(targetGain);
    if (!this.wantsPlay || !this.source) {
      return;
    }
    this.rampGain(this.targetGain, rampMs);
  }

  rewind(): void {
    this.offsetSec = 0;
    if (this.source && this.wantsPlay) {
      this.stopSource();
      this.startSourceFromZeroGain(this.targetGain, 80);
    }
  }

  dispose(): void {
    this.disposed = true;
    this.wantsPlay = false;
    this.cancelFadeOutTimer();
    this.stopSource();
    this.gain.disconnect();
    void this.ctx.close().catch(() => undefined);
  }

  private async load(url: string): Promise<void> {
    try {
      const response = await fetch(url);
      const data = await response.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(data);
      if (this.disposed) {
        return;
      }

      const rawChannels: Float32Array[] = [];
      for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
        rawChannels.push(decoded.getChannelData(ch));
      }

      const built = buildSeamlessLoopChannels(rawChannels, decoded.sampleRate, this.loopSpec);
      if (built.totalSamples > 0 && built.channels.length > 0) {
        const processed = this.ctx.createBuffer(
          built.channels.length,
          built.totalSamples,
          decoded.sampleRate
        );
        for (let ch = 0; ch < built.channels.length; ch++) {
          processed.getChannelData(ch).set(built.channels[ch]);
        }
        this.buffer = processed;
        this.loopStartSec = built.loopStartSec;
        this.loopEndSec = built.loopEndSec;
      } else {
        this.buffer = decoded;
        this.loopStartSec = 0;
        this.loopEndSec = decoded.duration;
      }

      if (this.wantsPlay && !this.source) {
        this.startSourceFromZeroGain(this.targetGain, this.pendingFadeInMs);
      }
    } catch {
      // Missing or undecodable asset: stay silent rather than break the app
    }
  }

  private startSourceFromZeroGain(goalGain: number, fadeMs: number): void {
    if (!this.buffer || this.source || !this.wantsPlay || this.disposed) {
      return;
    }

    const now = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(0, now);

    const source = this.ctx.createBufferSource();
    source.buffer = this.buffer;
    source.loop = true;
    source.loopStart = this.loopStartSec;
    source.loopEnd = this.loopEndSec;
    source.connect(this.gain);

    const offset = this.offsetSec < this.loopEndSec ? this.offsetSec : this.loopStartSec;
    source.start(0, offset);
    this.offsetSec = offset;
    this.startedAtCtx = now;
    this.source = source;

    const fadeSec = Math.max(0.015, fadeMs / 1000);
    this.gain.gain.linearRampToValueAtTime(clamp01(goalGain), now + fadeSec);
  }

  private rampGain(goalGain: number, rampMs: number): void {
    const now = this.ctx.currentTime;
    const current = this.gain.gain.value;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(current, now);
    const rampSec = Math.max(0.01, rampMs / 1000);
    this.gain.gain.linearRampToValueAtTime(clamp01(goalGain), now + rampSec);
  }

  private stopSource(): void {
    if (!this.source) {
      return;
    }
    try {
      this.source.stop();
    } catch {
      // Already stopped
    }
    this.source.disconnect();
    this.source = null;
  }

  private cancelFadeOutTimer(): void {
    if (this.fadeOutTimer !== null) {
      clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }
  }

  private currentPosition(): number {
    if (!this.source) {
      return this.offsetSec;
    }
    const loopLength = this.loopEndSec - this.loopStartSec;
    const raw = this.offsetSec + Math.max(0, this.ctx.currentTime - this.startedAtCtx);
    if (raw < this.loopEndSec || loopLength <= 0) {
      return raw;
    }
    return this.loopStartSec + ((raw - this.loopStartSec) % loopLength);
  }
}
