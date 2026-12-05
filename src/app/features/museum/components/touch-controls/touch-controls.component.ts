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
  readonly hasSecondary: boolean;
  readonly secondaryLabel: string;
  readonly hasDash: boolean;
  readonly hasSlots: boolean;
}

const ARENA_TOUCH_PROFILES: Readonly<Record<ArenaPrototypeId, TouchControlProfile>> = {
  'm1-rotors': {
    axes: 'horizontal',
    hasJump: false,
    hasAction: true,
    actionLabel: 'TRAVAR',
    hasSecondary: false,
    secondaryLabel: '',
    hasDash: true,
    hasSlots: false,
  },
  'br1-itamaraty-morse': {
    axes: 'horizontal',
    hasJump: false,
    hasAction: true,
    actionLabel: 'CIFRAR',
    hasSecondary: false,
    secondaryLabel: '',
    hasDash: true,
    hasSlots: false,
  },
  'm2-memory-io': {
    axes: '4-way',
    hasJump: false,
    hasAction: true,
    actionLabel: 'PULSO',
    hasSecondary: false,
    secondaryLabel: '',
    hasDash: true,
    hasSlots: false,
  },
  'br2-serpro-conveyor': {
    axes: 'horizontal',
    hasJump: false,
    hasAction: true,
    actionLabel: 'SMASH',
    hasSecondary: false,
    secondaryLabel: '',
    hasDash: true,
    hasSlots: false,
  },
  'm3-reaper-maze': {
    axes: '4-way',
    hasJump: false,
    hasAction: true,
    actionLabel: 'VACINA',
    hasSecondary: true,
    secondaryLabel: 'CORTAR',
    hasDash: true,
    hasSlots: false,
  },
  'br3-rnp-backbone': {
    axes: '4-way',
    hasJump: false,
    hasAction: true,
    actionLabel: 'LIMPAR',
    hasSecondary: true,
    secondaryLabel: 'QUARENT.',
    hasDash: true,
    hasSlots: false,
  },
  'm4-packet-defender': {
    axes: '4-way',
    hasJump: false,
    hasAction: true,
    actionLabel: 'ATIRAR',
    hasSecondary: false,
    secondaryLabel: '',
    hasDash: true,
    hasSlots: false,
  },
  'br4-certbr-banker': {
    axes: '4-way',
    hasJump: false,
    hasAction: true,
    actionLabel: 'APLICAR',
    hasSecondary: true,
    secondaryLabel: 'TROCAR',
    hasDash: true,
    hasSlots: true,
  },
  'm5-ransomware-io': {
    axes: '4-way',
    hasJump: false,
    hasAction: true,
    actionLabel: 'TIRO EDR',
    hasSecondary: false,
    secondaryLabel: '',
    hasDash: true,
    hasSlots: true,
  },
  'br5-pix-lgpd-med': {
    axes: 'horizontal',
    hasJump: true,
    hasAction: true,
    actionLabel: 'MED',
    hasSecondary: true,
    secondaryLabel: 'BULLET',
    hasDash: true,
    hasSlots: false,
  },
};

const LOBBY_TOUCH_PROFILE: TouchControlProfile = {
  axes: 'horizontal',
  hasJump: true,
  hasAction: false,
  actionLabel: 'AÇÃO',
  hasSecondary: false,
  secondaryLabel: '',
  hasDash: true,
  hasSlots: false,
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
              aria-label="Subir"
              data-testid="touch-btn-up"
            >
              ▲
            </button>
            <button
              type="button"
              class="pad-btn dir-btn"
              data-virtual-btn="down"
              aria-label="Descer"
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

      <!-- RIGHT CLUSTER: SLOTS + SECONDARY + ACTION / JUMP / DASH -->
      <div class="right-stack">
        @if (profile.hasSlots) {
          <div class="slots-row" aria-label="Slots táticos 1, 2 e 3">
            <button
              type="button"
              class="pad-btn slot-btn"
              data-virtual-btn="slot1"
              aria-label="Slot 1"
              data-testid="touch-btn-slot1"
            >
              1
            </button>
            <button
              type="button"
              class="pad-btn slot-btn"
              data-virtual-btn="slot2"
              aria-label="Slot 2"
              data-testid="touch-btn-slot2"
            >
              2
            </button>
            <button
              type="button"
              class="pad-btn slot-btn"
              data-virtual-btn="slot3"
              aria-label="Slot 3"
              data-testid="touch-btn-slot3"
            >
              3
            </button>
          </div>
        }

        <div class="pad-cluster right-cluster">
          @if (profile.hasSecondary) {
            <button
              type="button"
              class="pad-btn action-btn secondary-btn"
              data-virtual-btn="secondary"
              [attr.aria-label]="profile.secondaryLabel"
              data-testid="touch-btn-secondary"
            >
              {{ profile.secondaryLabel }}
            </button>
          }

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
              class="pad-btn action-btn"
              [class.primary-btn]="!profile.hasAction"
              [class.jump-btn]="profile.hasAction"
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

      .right-stack {
        pointer-events: none;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
      }

      .slots-row {
        pointer-events: none;
        display: flex;
        gap: 8px;
      }

      .pad-cluster {
        pointer-events: none;
        display: flex;
        align-items: flex-end;
        gap: 8px;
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
        grid-template-columns: repeat(3, 48px);
        grid-template-rows: repeat(3, 48px);
        gap: 4px;
        align-items: center;
        justify-items: center;
      }

      .dpad-center {
        width: 16px;
        height: 16px;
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
        background: rgba(10, 16, 23, 0.74);
        border: 1.5px solid rgba(154, 170, 184, 0.48);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-weight: 800;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
        transition: transform 60ms ease, background 60ms ease, border-color 60ms ease;
      }

      .dir-btn {
        width: 60px;
        height: 60px;
        border-radius: 12px;
        font-size: 20px;
      }

      .dpad-btn {
        width: 48px;
        height: 48px;
        border-radius: 10px;
        font-size: 16px;
      }

      .slot-btn {
        width: 42px;
        height: 36px;
        border-radius: 8px;
        font-size: 13px;
        border-color: rgba(116, 198, 255, 0.72);
        color: #9ed8ff;
        background: rgba(12, 24, 38, 0.82);
      }

      .action-btn {
        width: 66px;
        height: 66px;
        border-radius: 50%;
        font-size: 10.5px;
        letter-spacing: 0.04em;
        text-align: center;
        line-height: 1.1;
        padding: 4px;
      }

      .primary-btn {
        background: rgba(16, 42, 32, 0.82);
        border-color: rgba(56, 229, 140, 0.85);
        color: var(--ce-phosphor);
      }

      .secondary-btn,
      .jump-btn {
        width: 56px;
        height: 56px;
        background: rgba(16, 28, 42, 0.82);
        border-color: rgba(116, 198, 255, 0.82);
        color: #9ed8ff;
        font-size: 9.5px;
      }

      .dash-btn {
        width: 56px;
        height: 56px;
        background: rgba(34, 26, 12, 0.82);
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
          grid-template-columns: repeat(3, 42px);
          grid-template-rows: repeat(3, 42px);
        }
        .dpad-btn { width: 42px; height: 42px; font-size: 14px; }
        .dir-btn { width: 52px; height: 52px; font-size: 18px; }
        .action-btn { width: 58px; height: 58px; font-size: 10px; }
        .dash-btn, .secondary-btn, .jump-btn { width: 50px; height: 50px; font-size: 9px; }
        .slot-btn { width: 38px; height: 32px; font-size: 12px; }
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
        event.stopPropagation();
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
