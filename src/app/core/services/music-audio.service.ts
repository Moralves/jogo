import { Injectable, OnDestroy, signal } from '@angular/core';
import { synthSfx } from '../../../game/systems/synth-sfx.system';
import {
  BufferLoopMusicPlayer,
  HtmlAudioMusicPlayer,
  MusicPlayer,
} from './music-players';
import { SeamlessLoopSpec } from './seamless-loop.dsp';

export type MusicTrackId = 'menu' | 'gameplay';

interface TrackConfig {
  readonly url: string;
  /** Per-track loudness calibration factor so menu and gameplay match perceived loudness. */
  readonly gainTrim: number;
  /** Optional sample-accurate seamless loop DSP specification. */
  readonly loopSpec?: SeamlessLoopSpec;
}

const VOLUME_STORAGE_KEY = 'cyber-era:music-volume';
const MUTED_STORAGE_KEY = 'cyber-era:audio-muted';
const DEFAULT_VOLUME_PERCENT = 35;

const TRACK_CROSSFADE_MS = 450;
const INITIAL_FADE_IN_MS = 180;
const MUTE_FADE_MS = 90;
const VOLUME_RAMP_MS = 50;

const TRACK_CONFIGS: Readonly<Record<MusicTrackId, TrackConfig>> = {
  menu: {
    url: 'assets/audio/musica_menu.mp3',
    // Active loop RMS ≈ 0.188 (-14.5 dBFS); baseline reference loudness
    gainTrim: 1.0,
    // "Cyber Intro" (20.616 s, exact 140.000 BPM -> 1 bar = 12/7 s ≈ 1.714286 s):
    // - 0.000–0.046 s: MP3 encoder padding silence -> trimmed cleanly at 0.045 s
    // - Bars 1–2 (0.046–3.475 s): 2-bar drum/bass intro (plays ONCE on entry)
    // - Bars 3–6 (3.475–10.332 s): 4-bar main synth loop (F -> G -> Am -> G, exact 48/7 s)
    // - Bar 7 (10.332–12.046 s): natural repeat of Bar 3 (F) with Bar 6's turnaround tail
    // - Crossfade 10.357–10.457 s -> 3.500–3.600 s (corr ≈ 0.94, -0.06 dB) keeps 4/4 phrasing locked
    loopSpec: {
      trimStartSec: 0.045,
      loopStartSec: 3.5,
      periodSec: 48 / 7,
      crossfadeSec: 0.1,
      introFadeInSec: 0.004,
    },
  },
  gameplay: {
    url: 'assets/audio/musica_jogos.mp3',
    // Raw RMS ≈ 0.306 (-10.3 dBFS); -3.7 dB trim balances it with the menu track
    gainTrim: 0.65,
  },
};

@Injectable({ providedIn: 'root' })
export class MusicAudioService implements OnDestroy {
  private readonly volumeSignal = signal<number>(this.readInitialVolume());
  private readonly mutedSignal = signal<boolean>(this.readInitialMuted());
  private readonly activeTrackSignal = signal<MusicTrackId>('menu');

  readonly volume = this.volumeSignal.asReadonly();
  readonly muted = this.mutedSignal.asReadonly();
  readonly activeTrack = this.activeTrackSignal.asReadonly();

  private readonly tracks = new Map<MusicTrackId, MusicPlayer>();
  private unlocked = false;
  private readonly cleanups: (() => void)[] = [];

  constructor() {
    synthSfx.setMuted(this.mutedSignal());

    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return;
    }

    const handleFirstGesture = (): void => {
      this.unlockAndPlay();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    this.cleanups.push(
      () => window.removeEventListener('pointerdown', handleFirstGesture),
      () => window.removeEventListener('keydown', handleFirstGesture)
    );
  }

  setTrack(track: MusicTrackId): void {
    const previous = this.activeTrackSignal();
    this.activeTrackSignal.set(track);

    if (previous !== track) {
      const prevPlayer = this.tracks.get(previous);
      if (prevPlayer) {
        const fadeOutMs = this.unlocked && !this.isSilenced() ? TRACK_CROSSFADE_MS : 0;
        prevPlayer.fadeOutAndPause(fadeOutMs, true);
      }
    }

    if (this.unlocked) {
      this.syncPlayback(previous !== track ? TRACK_CROSSFADE_MS : INITIAL_FADE_IN_MS);
    }
  }

  unlockAndPlay(): void {
    synthSfx.unlock();
    const wasUnlocked = this.unlocked;
    this.unlocked = true;
    this.syncPlayback(wasUnlocked ? VOLUME_RAMP_MS : INITIAL_FADE_IN_MS);
  }

  setVolume(percent: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    this.volumeSignal.set(clamped);

    if (clamped === 0) {
      this.mutedSignal.set(true);
      synthSfx.setMuted(true);
    } else if (this.mutedSignal()) {
      this.mutedSignal.set(false);
      synthSfx.setMuted(false);
    }

    this.persistPreferences();
    this.unlocked = true;
    this.syncPlayback(VOLUME_RAMP_MS);
  }

  toggleMuted(): boolean {
    const nextMuted = !this.mutedSignal();
    this.mutedSignal.set(nextMuted);
    synthSfx.setMuted(nextMuted);

    if (!nextMuted && this.volumeSignal() === 0) {
      this.volumeSignal.set(DEFAULT_VOLUME_PERCENT);
    }

    this.persistPreferences();
    this.unlocked = true;
    this.syncPlayback(MUTE_FADE_MS);
    return nextMuted;
  }

  ngOnDestroy(): void {
    for (const cleanup of this.cleanups) {
      cleanup();
    }
    this.cleanups.length = 0;
    for (const player of this.tracks.values()) {
      player.dispose();
    }
    this.tracks.clear();
  }

  private isSilenced(): boolean {
    return this.mutedSignal() || this.volumeSignal() <= 0;
  }

  private effectiveGain(track: MusicTrackId): number {
    const normalized = this.volumeSignal() / 100;
    return Math.max(0, Math.min(1, normalized * TRACK_CONFIGS[track].gainTrim));
  }

  private getOrCreateTrack(track: MusicTrackId): MusicPlayer | null {
    if (typeof Audio === 'undefined') {
      return null;
    }
    let player = this.tracks.get(track);
    if (!player) {
      const config = TRACK_CONFIGS[track];
      player =
        config.loopSpec && BufferLoopMusicPlayer.isSupported()
          ? new BufferLoopMusicPlayer(config.url, config.loopSpec)
          : new HtmlAudioMusicPlayer(config.url);
      this.tracks.set(track, player);
    }
    return player;
  }

  private syncPlayback(fadeMs: number): void {
    const targetTrack = this.activeTrackSignal();
    const silenced = this.isSilenced();

    for (const [id, player] of this.tracks.entries()) {
      if (id !== targetTrack && player.playing) {
        player.fadeOutAndPause(silenced ? MUTE_FADE_MS : TRACK_CROSSFADE_MS, true);
      }
    }

    const activePlayer = this.getOrCreateTrack(targetTrack);
    if (!activePlayer) {
      return;
    }

    if (silenced) {
      if (activePlayer.playing) {
        activePlayer.fadeOutAndPause(fadeMs, false);
      }
      return;
    }

    const goalGain = this.effectiveGain(targetTrack);
    if (activePlayer.playing) {
      activePlayer.setGain(goalGain, Math.min(fadeMs, VOLUME_RAMP_MS));
    } else {
      activePlayer.fadeInAndPlay(goalGain, fadeMs);
    }
  }

  private readInitialVolume(): number {
    try {
      const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
          return Math.round(parsed);
        }
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    return DEFAULT_VOLUME_PERCENT;
  }

  private readInitialMuted(): boolean {
    try {
      return window.localStorage.getItem(MUTED_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  private persistPreferences(): void {
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(this.volumeSignal()));
      window.localStorage.setItem(MUTED_STORAGE_KEY, String(this.mutedSignal()));
    } catch {
      // Ignore storage access errors
    }
  }
}
