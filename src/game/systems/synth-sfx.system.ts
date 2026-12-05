/**
 * 100% offline Matrix-inspired cybernetic Web Audio synthesizer for CYBER ERA.
 * Uses filtered noise sweeps, sub-bass punches, detuned resonant lowpass synths,
 * and a dynamics compressor — zero external audio files, zero network calls,
 * and completely safe in headless/restricted browsers.
 */
class SynthSfxEngine {
  private ctx: AudioContext | null = null;
  private masterNode: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  private static readonly MATRIX_SCALE_HZ = [
    293.66, // D4
    349.23, // F4
    392.0,  // G4
    440.0,  // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    880.0,  // A5
  ] as const;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  toggleMuted(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  /**
   * Synchronously initializes/resumes the Web Audio context inside a user gesture (required by iOS Safari).
   */
  unlock(): void {
    this.getAudioGraph();
  }

  /**
   * Matrix kinetic neural leap: tight sub-bass impulse + upward resonant air sweep + subtle cyber ping.
   */
  playJump(): void {
    this.filteredTone({
      startFreq: 78,
      endFreq: 168,
      durationSec: 0.13,
      type: 'sine',
      volume: 0.14,
      filterType: 'lowpass',
      filterStartHz: 600,
      filterEndHz: 280,
    });
    this.noiseSweep({
      durationSec: 0.14,
      volume: 0.085,
      filterType: 'bandpass',
      startHz: 460,
      endHz: 2150,
      q: 2.6,
    });
    this.filteredTone({
      startFreq: 587.33,
      endFreq: 880,
      durationSec: 0.1,
      type: 'triangle',
      volume: 0.045,
      filterType: 'lowpass',
      filterStartHz: 2200,
      filterEndHz: 1200,
    });
  }

  /**
   * Grounded deep sub-thump when landing on the polished concrete floor.
   */
  playLand(): void {
    this.filteredTone({
      startFreq: 96,
      endFreq: 38,
      durationSec: 0.085,
      type: 'sine',
      volume: 0.095,
      filterType: 'lowpass',
      filterStartHz: 320,
      filterEndHz: 110,
    });
    this.noiseSweep({
      durationSec: 0.05,
      volume: 0.035,
      filterType: 'lowpass',
      startHz: 520,
      endHz: 160,
      q: 1.0,
    });
  }

  /**
   * Signature Matrix Phase-Shift Dash: deep sub-bass drop + resonant bandpass kinetic whoosh + detuned warp.
   */
  playDash(): void {
    // 1. Sub-bass power punch
    this.filteredTone({
      startFreq: 142,
      endFreq: 44,
      durationSec: 0.22,
      type: 'sine',
      volume: 0.18,
      filterType: 'lowpass',
      filterStartHz: 480,
      filterEndHz: 120,
    });
    // 2. Resonant futuristic air-slice whoosh
    this.noiseSweep({
      durationSec: 0.22,
      volume: 0.125,
      filterType: 'bandpass',
      startHz: 2900,
      endHz: 320,
      q: 3.4,
    });
    // 3. Detuned cyber-energy warp (twin sawtooths through closing resonant lowpass)
    this.filteredTone({
      startFreq: 360,
      endFreq: 132,
      durationSec: 0.19,
      type: 'sawtooth',
      volume: 0.055,
      filterType: 'lowpass',
      filterStartHz: 2600,
      filterEndHz: 260,
      q: 4.2,
    });
    this.filteredTone({
      startFreq: 367,
      endFreq: 136,
      durationSec: 0.19,
      type: 'sawtooth',
      volume: 0.045,
      filterType: 'lowpass',
      filterStartHz: 2200,
      filterEndHz: 240,
      q: 3.8,
    });
  }

  /**
   * Crystalline cybernetic hit scaling harmoniously along the Matrix D-minor scale.
   */
  playHit(combo = 1): void {
    const idx = Math.min(SynthSfxEngine.MATRIX_SCALE_HZ.length - 1, Math.max(0, combo - 1));
    const freq = SynthSfxEngine.MATRIX_SCALE_HZ[idx];
    this.filteredTone({
      startFreq: 110,
      endFreq: 52,
      durationSec: 0.065,
      type: 'sine',
      volume: 0.11,
    });
    this.filteredTone({
      startFreq: freq,
      endFreq: freq * 1.02,
      durationSec: 0.12,
      type: 'triangle',
      volume: 0.095,
      filterType: 'lowpass',
      filterStartHz: 3200,
      filterEndHz: 900,
    });
    this.filteredTone({
      startFreq: freq * 2,
      endFreq: freq * 2.01,
      durationSec: 0.08,
      type: 'sine',
      volume: 0.038,
    });
  }

  /**
   * High-tech holographic lock click + warm resonant harmonic.
   */
  playLock(step = 1): void {
    const idx = Math.min(SynthSfxEngine.MATRIX_SCALE_HZ.length - 1, Math.max(0, step));
    const freq = SynthSfxEngine.MATRIX_SCALE_HZ[idx];
    this.noiseSweep({
      durationSec: 0.035,
      volume: 0.04,
      filterType: 'bandpass',
      startHz: 1800,
      endHz: 2600,
      q: 4.0,
    });
    this.filteredTone({
      startFreq: freq,
      endFreq: freq * 1.25,
      durationSec: 0.11,
      type: 'sine',
      volume: 0.085,
    });
  }

  /**
   * Cybernetic firewall reject / glitch pulse.
   */
  playError(): void {
    this.filteredTone({
      startFreq: 122,
      endFreq: 58,
      durationSec: 0.2,
      type: 'sawtooth',
      volume: 0.1,
      filterType: 'lowpass',
      filterStartHz: 780,
      filterEndHz: 180,
      q: 3.0,
    });
    this.filteredTone({
      startFreq: 129,
      endFreq: 61,
      durationSec: 0.2,
      type: 'sawtooth',
      volume: 0.08,
      filterType: 'lowpass',
      filterStartHz: 680,
      filterEndHz: 160,
      q: 2.5,
    });
    this.noiseSweep({
      durationSec: 0.09,
      volume: 0.07,
      filterType: 'bandpass',
      startHz: 950,
      endHz: 320,
      q: 2.2,
    });
  }

  /**
   * Matrix Overdrive awakening arpeggio + sub-bass swell.
   */
  playPowerup(): void {
    this.filteredTone({
      startFreq: 65,
      endFreq: 130,
      durationSec: 0.26,
      type: 'sine',
      volume: 0.13,
    });
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0];
    notes.forEach((freq, idx) => {
      this.filteredTone({
        startFreq: freq,
        endFreq: freq * 1.015,
        durationSec: 0.14,
        type: 'triangle',
        volume: 0.075,
        delaySec: idx * 0.045,
        filterType: 'lowpass',
        filterStartHz: 3600,
        filterEndHz: 1100,
      });
    });
  }

  /**
   * Lush futuristic victory chord resolution.
   */
  playWin(): void {
    this.filteredTone({
      startFreq: 73.42,
      endFreq: 73.42,
      durationSec: 0.42,
      type: 'sine',
      volume: 0.14,
    });
    const chord = [293.66, 440.0, 554.37, 659.25, 880.0];
    chord.forEach((freq, idx) => {
      this.filteredTone({
        startFreq: freq,
        endFreq: freq,
        durationSec: 0.28,
        type: 'triangle',
        volume: 0.075,
        delaySec: idx * 0.055,
        filterType: 'lowpass',
        filterStartHz: 3400,
        filterEndHz: 950,
      });
    });
  }

  /**
   * Deep cybernetic power-down sweep.
   */
  playFail(): void {
    this.filteredTone({
      startFreq: 196,
      endFreq: 72,
      durationSec: 0.34,
      type: 'sawtooth',
      volume: 0.095,
      filterType: 'lowpass',
      filterStartHz: 1200,
      filterEndHz: 150,
      q: 3.2,
    });
    this.filteredTone({
      startFreq: 98,
      endFreq: 42,
      durationSec: 0.38,
      type: 'sine',
      volume: 0.13,
      delaySec: 0.06,
    });
  }

  private getAudioGraph(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(0.9, this.ctx.currentTime);
        master.connect(compressor);
        compressor.connect(this.ctx.destination);
        this.masterNode = master;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      return this.masterNode ? { ctx: this.ctx, out: this.masterNode } : null;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private filteredTone(opts: {
    readonly startFreq: number;
    readonly endFreq: number;
    readonly durationSec: number;
    readonly type: OscillatorType;
    readonly volume: number;
    readonly delaySec?: number;
    readonly filterType?: BiquadFilterType;
    readonly filterStartHz?: number;
    readonly filterEndHz?: number;
    readonly q?: number;
  }): void {
    const graph = this.getAudioGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    try {
      const now = ctx.currentTime + (opts.delaySec ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = opts.type;
      osc.frequency.setValueAtTime(Math.max(25, opts.startFreq), now);
      if (opts.endFreq !== opts.startFreq) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(25, opts.endFreq),
          now + opts.durationSec
        );
      }

      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(opts.volume, now + Math.min(0.015, opts.durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0008, now + opts.durationSec);

      if (opts.filterType && opts.filterStartHz) {
        const filter = ctx.createBiquadFilter();
        filter.type = opts.filterType;
        filter.Q.setValueAtTime(opts.q ?? 1.2, now);
        filter.frequency.setValueAtTime(opts.filterStartHz, now);
        if (opts.filterEndHz && opts.filterEndHz !== opts.filterStartHz) {
          filter.frequency.exponentialRampToValueAtTime(
            Math.max(40, opts.filterEndHz),
            now + opts.durationSec
          );
        }
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }

      gain.connect(out);
      osc.start(now);
      osc.stop(now + opts.durationSec + 0.03);
    } catch {
      // Ignore scheduling errors in restricted browser contexts
    }
  }

  private noiseSweep(opts: {
    readonly durationSec: number;
    readonly volume: number;
    readonly filterType: BiquadFilterType;
    readonly startHz: number;
    readonly endHz: number;
    readonly q: number;
    readonly delaySec?: number;
  }): void {
    const graph = this.getAudioGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    try {
      const now = ctx.currentTime + (opts.delaySec ?? 0);
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);

      const filter = ctx.createBiquadFilter();
      filter.type = opts.filterType;
      filter.Q.setValueAtTime(opts.q, now);
      filter.frequency.setValueAtTime(Math.max(60, opts.startHz), now);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(60, opts.endHz),
        now + opts.durationSec
      );

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0008, now);
      gain.gain.linearRampToValueAtTime(opts.volume, now + Math.min(0.018, opts.durationSec * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0008, now + opts.durationSec);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + opts.durationSec + 0.02);
    } catch {
      // Ignore scheduling errors in restricted browser contexts
    }
  }
}

export const synthSfx = new SynthSfxEngine();
