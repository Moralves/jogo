import { Injectable, OnDestroy, signal } from '@angular/core';
import { synthSfx } from '../../../game/systems/synth-sfx.system';

export type MusicTrackId = 'menu' | 'gameplay';

const VOLUME_STORAGE_KEY = 'cyber-era:music-volume';
const MUTED_STORAGE_KEY = 'cyber-era:audio-muted';
const DEFAULT_VOLUME_PERCENT = 35;

const TRACK_URLS: Readonly<Record<MusicTrackId, string>> = {
  menu: 'assets/audio/musica_menu.mp3',
  gameplay: 'assets/audio/musica_jogos.mp3',
};

@Injectable({ providedIn: 'root' })
export class MusicAudioService implements OnDestroy {
  private readonly volumeSignal = signal<number>(this.readInitialVolume());
  private readonly mutedSignal = signal<boolean>(this.readInitialMuted());
  private readonly activeTrackSignal = signal<MusicTrackId>('menu');

  readonly volume = this.volumeSignal.asReadonly();
  readonly muted = this.mutedSignal.asReadonly();
  readonly activeTrack = this.activeTrackSignal.asReadonly();

  private readonly tracks = new Map<MusicTrackId, HTMLAudioElement>();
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
      const prevAudio = this.tracks.get(previous);
      if (prevAudio) {
        prevAudio.pause();
        prevAudio.currentTime = 0;
      }
    }

    if (this.unlocked) {
      this.syncPlayback();
    }
  }

  unlockAndPlay(): void {
    synthSfx.unlock();
    this.unlocked = true;
    this.syncPlayback();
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
    this.syncPlayback();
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
    this.syncPlayback();
    return nextMuted;
  }

  ngOnDestroy(): void {
    for (const cleanup of this.cleanups) {
      cleanup();
    }
    this.cleanups.length = 0;
    for (const audio of this.tracks.values()) {
      audio.pause();
      audio.src = '';
    }
    this.tracks.clear();
  }

  private getOrCreateTrack(track: MusicTrackId): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') {
      return null;
    }
    let audio = this.tracks.get(track);
    if (!audio) {
      audio = new Audio(TRACK_URLS[track]);
      audio.loop = true;
      audio.preload = 'auto';
      this.tracks.set(track, audio);
    }
    return audio;
  }

  private syncPlayback(): void {
    const targetTrack = this.activeTrackSignal();
    const isMuted = this.mutedSignal() || this.volumeSignal() <= 0;
    const normalizedVolume = this.volumeSignal() / 100;

    for (const [id, audio] of this.tracks.entries()) {
      if (id !== targetTrack && !audio.paused) {
        audio.pause();
      }
    }

    const activeAudio = this.getOrCreateTrack(targetTrack);
    if (!activeAudio) {
      return;
    }

    activeAudio.volume = normalizedVolume;
    activeAudio.muted = isMuted;

    if (isMuted) {
      if (!activeAudio.paused) {
        activeAudio.pause();
      }
      return;
    }

    if (activeAudio.paused) {
      const playPromise = activeAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => {
          // Ignore autoplay restriction errors until next user gesture
        });
      }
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
