import { Injectable, OnDestroy, signal } from '@angular/core';

const GAME_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'w',
  'W',
  'a',
  'A',
  's',
  'S',
  'd',
  'D',
  'e',
  'E',
  ' ',
  'Shift',
]);

@Injectable({ providedIn: 'root' })
export class DeviceCapabilitiesService implements OnDestroy {
  private readonly touchModeSignal = signal<boolean>(false);
  private readonly portraitSignal = signal<boolean>(false);
  private readonly compactViewportSignal = signal<boolean>(false);
  private readonly supportsFullscreenSignal = signal<boolean>(false);

  readonly isTouchMode = this.touchModeSignal.asReadonly();
  readonly isPortrait = this.portraitSignal.asReadonly();
  readonly isCompactViewport = this.compactViewportSignal.asReadonly();
  readonly supportsFullscreen = this.supportsFullscreenSignal.asReadonly();

  private readonly cleanups: (() => void)[] = [];

  constructor() {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const noHoverQuery = window.matchMedia('(hover: none)');
    const portraitQuery = window.matchMedia('(orientation: portrait)');
    const compactQuery = window.matchMedia('(max-width: 960px), (max-height: 540px)');

    const syncCapabilities = (): void => {
      const hasTouchPoints = navigator.maxTouchPoints > 0;
      const touchPrimary =
        (coarseQuery.matches && noHoverQuery.matches) ||
        (hasTouchPoints && compactQuery.matches);
      this.touchModeSignal.set(touchPrimary);
      this.portraitSignal.set(portraitQuery.matches);
      this.compactViewportSignal.set(compactQuery.matches);
    };

    const canFullscreen =
      typeof document.documentElement?.requestFullscreen === 'function' &&
      Boolean(document.fullscreenEnabled);
    this.supportsFullscreenSignal.set(canFullscreen);

    syncCapabilities();

    const bindMediaQuery = (query: MediaQueryList, handler: () => void): void => {
      query.addEventListener('change', handler);
      this.cleanups.push(() => query.removeEventListener('change', handler));
    };

    bindMediaQuery(coarseQuery, syncCapabilities);
    bindMediaQuery(noHoverQuery, syncCapabilities);
    bindMediaQuery(portraitQuery, syncCapabilities);
    bindMediaQuery(compactQuery, syncCapabilities);

    const onPointerDown = (event: PointerEvent): void => {
      if (event.pointerType === 'touch') {
        this.touchModeSignal.set(true);
      } else if (event.pointerType === 'mouse' && !coarseQuery.matches) {
        this.touchModeSignal.set(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (
        GAME_KEYS.has(event.key) &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
      ) {
        this.touchModeSignal.set(false);
      }
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    this.cleanups.push(
      () => window.removeEventListener('pointerdown', onPointerDown),
      () => window.removeEventListener('keydown', onKeyDown)
    );
  }

  ngOnDestroy(): void {
    for (const cleanup of this.cleanups) {
      cleanup();
    }
    this.cleanups.length = 0;
  }
}
