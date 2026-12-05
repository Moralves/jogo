import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import { ArenaPrototypeId } from '../../../../domain/entities/arena-debrief';
import {
  VirtualControlButton,
  virtualInputState,
} from '../../../../../game/input/virtual-input.state';

type TouchAxesLayout = 'horizontal' | 'vertical' | '4-way';

interface TouchControlProfile {
  readonly axes: TouchAxesLayout;
  readonly hasJump: boolean;
  readonly hasAction: boolean;
  readonly actionLabel: string;
  readonly hasDash: boolean;
}

const ARENA_TOUCH_PROFILES: Readonly<Record<ArenaPrototypeId, TouchControlProfile>> = {
  'm1-rotors': { axes: 'horizontal', hasJump: false, hasAction: true, actionLabel: 'TRAVAR', hasDash: true },
  'br1-itamaraty-morse': { axes: '4-way', hasJump: false, hasAction: true, actionLabel: 'DASH', hasDash: false },
  'm2-memory-io': { axes: '4-way', hasJump: false, hasAction: true, actionLabel: 'PULSO', hasDash: true },
  'br2-serpro-conveyor': { axes: 'horizontal', hasJump: false, hasAction: true, actionLabel: 'SMASH', hasDash: true },
  'm3-reaper-maze': { axes: '4-way', hasJump: false, hasAction: false, actionLabel: 'AÇÃO', hasDash: true },
  'br3-rnp-backbone': { axes: '4-way', hasJump: false, hasAction: true, actionLabel: 'LIMPAR', hasDash: true },
  'm4-packet-defender': { axes: 'vertical', hasJump: false, hasAction: true, actionLabel: 'BLOQ', hasDash: false },
  'br4-certbr-banker': { axes: '4-way', hasJump: false, hasAction: true, actionLabel: 'BLOQ', hasDash: true },
  'm5-ransomware-io': { axes: '4-way', hasJump: false, hasAction: true, actionLabel: 'PULSO', hasDash: true },
  'br5-pix-lgpd-med': { axes: '4-way', hasJump: false, hasAction: true, actionLabel: 'MED', hasDash: true },
};

const LOBBY_TOUCH_PROFILE: TouchControlProfile = {
  axes: 'horizontal',
  hasJump: true,
  hasAction: false,
  actionLabel: 'AÇÃO',
  hasDash: true,
};

@Component({
  selector: 'app-touch-controls',
  standalone: true,
  template: `
    <div #controlsRoot class="touch-controls-layer" data-testid="touch-controls">
      <!-- LEFT CLUSTER: DIRECTIONAL CONTROLS -->
      <div class="pad-cluster left-cluster">
        @if (profile.axes === 'horizontal') {
          <div class="axis-row">
            <button
              type="button"
              class="pad-btn dir-btn"
              data-virtual-btn="left"
              aria-label="Mover para esquerda"
              data-testid="touch-btn-left"
            >
              ◀
            </button>
            <button
              type="button"
              class="pad-btn dir-btn"
              data-virtual-btn="right"
              aria-label="Mover para direita"
              data-testid="touch-btn-right"
            >
              ▶
            </button>
          </div>
        } @else if (profile.axes === 'vertical') {
          <div class="axis-col">
            <button
              type="button"
              class="pad-btn dir-btn"
              data-virtual-btn="up"
              aria-label="Subir faixa"
              data-testid="touch-btn-up"
            >
              ▲
            </button>
            <button
              type="button"
              class="pad-btn dir-btn"
              data-virtual-btn="down"
              aria-label="Descer faixa"
              data-testid="touch-btn-down"
            >
              ▼
            </button>
          </div>
        } @else {
          <div class="dpad-grid">
            <span class="dpad-spacer"></span>
            <button
              type="button"
              class="pad-btn dpad-btn"
              data-virtual-btn="up"
              aria-label="Mover para cima"
              data-testid="touch-btn-up"
            >
              ▲
            </button>
            <span class="dpad-spacer"></span>

            <button
              type="button"
              class="pad-btn dpad-btn"
              data-virtual-btn="left"
              aria-label="Mover para esquerda"
              data-testid="touch-btn-left"
            >
              ◀
            </button>
            <span class="dpad-center"></span>
            <button
              type="button"
              class="pad-btn dpad-btn"
              data-virtual-btn="right"
              aria-label="Mover para direita"
              data-testid="touch-btn-right"
            >
              ▶
            </button>

            <span class="dpad-spacer"></span>
            <button
              type="button"
              class="pad-btn dpad-btn"
              data-virtual-btn="down"
              aria-label="Mover para baixo"
              data-testid="touch-btn-down"
            >
              ▼
            </button>
            <span class="dpad-spacer"></span>
          </div>
        }
      </div>

      <!-- RIGHT CLUSTER: ACTION / JUMP / DASH -->
      <div class="pad-cluster right-cluster">
        @if (profile.hasDash) {
          <button
            type="button"
            class="pad-btn action-btn dash-btn"
            data-virtual-btn="dash"
            aria-label="Dash"
            data-testid="touch-btn-dash"
          >
            DASH
          </button>
        }

        @if (profile.hasJump) {
          <button
            type="button"
            class="pad-btn action-btn primary-btn"
            data-virtual-btn="jump"
            aria-label="Pular"
            data-testid="touch-btn-jump"
          >
            PULAR
          </button>
        }

        @if (profile.hasAction) {
          <button
            type="button"
            class="pad-btn action-btn primary-btn"
            data-virtual-btn="action"
            [attr.aria-label]="profile.actionLabel"
            data-testid="touch-btn-action"
          >
            {{ profile.actionLabel }}
          </button>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .touch-controls-layer {
        position: absolute;
        inset: 0;
        z-index: 20;
        pointer-events: none;
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        padding:
          0
          max(14px, var(--ce-safe-right))
          max(12px, var(--ce-safe-bottom))
          max(14px, var(--ce-safe-left));
      }

      .pad-cluster {
        pointer-events: none;
        display: flex;
        align-items: flex-end;
        gap: 10px;
      }

      .axis-row {
        display: flex;
        gap: 12px;
      }

      .axis-col {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .dpad-grid {
        display: grid;
        grid-template-columns: repeat(3, 50px);
        grid-template-rows: repeat(3, 50px);
        gap: 4px;
        align-items: center;
        justify-items: center;
      }

      .dpad-center {
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: rgba(56, 229, 140, 0.16);
        border: 1px solid rgba(56, 229, 140, 0.35);
      }

      .pad-btn {
        pointer-events: auto;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: rgba(10, 16, 23, 0.72);
        border: 1.5px solid rgba(154, 170, 184, 0.48);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-weight: 800;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
        transition: transform 60ms ease, background 60ms ease, border-color 60ms ease;
      }

      .dir-btn {
        width: 62px;
        height: 62px;
        border-radius: 12px;
        font-size: 20px;
      }

      .dpad-btn {
        width: 50px;
        height: 50px;
        border-radius: 10px;
        font-size: 17px;
      }

      .action-btn {
        width: 68px;
        height: 68px;
        border-radius: 50%;
        font-size: 11px;
        letter-spacing: 0.06em;
      }

      .primary-btn {
        background: rgba(16, 42, 32, 0.8);
        border-color: rgba(56, 229, 140, 0.85);
        color: var(--ce-phosphor);
      }

      .dash-btn {
        width: 58px;
        height: 58px;
        background: rgba(34, 26, 12, 0.8);
        border-color: rgba(232, 168, 73, 0.85);
        color: var(--ce-amber);
      }

      .pad-btn.pressed {
        transform: scale(0.93);
        background: rgba(56, 229, 140, 0.34);
        border-color: var(--ce-phosphor);
        color: #ffffff;
      }

      .dash-btn.pressed {
        background: rgba(232, 168, 73, 0.38);
        border-color: var(--ce-amber);
      }

      @media (max-height: 430px) {
        .dpad-grid {
          grid-template-columns: repeat(3, 44px);
          grid-template-rows: repeat(3, 44px);
        }
        .dpad-btn { width: 44px; height: 44px; font-size: 15px; }
        .dir-btn { width: 54px; height: 54px; font-size: 18px; }
        .action-btn { width: 60px; height: 60px; font-size: 10.5px; }
        .dash-btn { width: 52px; height: 52px; }
      }
    `,
  ],
})
export class TouchControlsComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() mode: 'lobby' | 'arena' = 'lobby';
  @Input() arenaPrototypeId: ArenaPrototypeId | null = null;

  @ViewChild('controlsRoot', { static: true })
  private readonly controlsRoot!: ElementRef<HTMLDivElement>;

  private readonly ngZone = inject(NgZone);
  private readonly activePointers = new Map<number, { button: VirtualControlButton; el: HTMLElement }>();
  private readonly cleanups: (() => void)[] = [];

  get profile(): TouchControlProfile {
    if (this.mode === 'arena' && this.arenaPrototypeId) {
      return ARENA_TOUCH_PROFILES[this.arenaPrototypeId] ?? LOBBY_TOUCH_PROFILE;
    }
    return LOBBY_TOUCH_PROFILE;
  }

  ngAfterViewInit(): void {
    // Bind pointer events completely outside Angular zone for 60 FPS without change detection overhead
    this.ngZone.runOutsideAngular(() => {
      const root = this.controlsRoot.nativeElement;

      const onPointerDown = (event: PointerEvent): void => {
        const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-virtual-btn]');
        if (!target) {
          return;
        }
        const button = target.dataset['virtualBtn'] as VirtualControlButton | undefined;
        if (!button) {
          return;
        }
        event.preventDefault();
        try {
          target.setPointerCapture(event.pointerId);
        } catch {
          // Ignore capture errors in synthetic test events
        }
        this.activePointers.set(event.pointerId, { button, el: target });
        target.classList.add('pressed');
        virtualInputState.press(button);
      };

      const releasePointer = (event: PointerEvent): void => {
        const active = this.activePointers.get(event.pointerId);
        if (!active) {
          return;
        }
        this.activePointers.delete(event.pointerId);
        active.el.classList.remove('pressed');

        // Keep button pressed if another finger is still holding the same button
        const stillHeld = Array.from(this.activePointers.values()).some(
          (entry) => entry.button === active.button
        );
        if (!stillHeld) {
          virtualInputState.release(active.button);
        }
      };

      root.addEventListener('pointerdown', onPointerDown, { passive: false });
      window.addEventListener('pointerup', releasePointer, { passive: true });
      window.addEventListener('pointercancel', releasePointer, { passive: true });
      window.addEventListener('blur', this.clearAllPointers);

      this.cleanups.push(
        () => root.removeEventListener('pointerdown', onPointerDown),
        () => window.removeEventListener('pointerup', releasePointer),
        () => window.removeEventListener('pointercancel', releasePointer),
        () => window.removeEventListener('blur', this.clearAllPointers)
      );
    });
  }

  ngOnChanges(): void {
    this.clearAllPointers();
  }

  ngOnDestroy(): void {
    this.clearAllPointers();
    for (const cleanup of this.cleanups) {
      cleanup();
    }
    this.cleanups.length = 0;
  }

  private readonly clearAllPointers = (): void => {
    for (const active of this.activePointers.values()) {
      active.el.classList.remove('pressed');
    }
    this.activePointers.clear();
    virtualInputState.reset();
  };
}
