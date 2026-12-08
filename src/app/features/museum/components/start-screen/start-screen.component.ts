import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import { DeviceCapabilitiesService } from '../../../../core/services/device-capabilities.service';
import { CHARACTERS_DATA, DEFAULT_CHARACTER_ID } from '../../../../domain/data/characters.data';
import { CharacterDefinition, CharacterId } from '../../../../domain/models/character.models';
import { EraDefinition } from '../../../../../game/data/era.models';
import { AudioControlComponent } from '../audio-control/audio-control.component';
import { SentinelLogoComponent } from '../sentinel-logo/sentinel-logo.component';

@Component({
  selector: 'app-start-screen',
  standalone: true,
  imports: [SentinelLogoComponent, AudioControlComponent],
  template: `
    <section
      class="start-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Identificação do Jogador — Operação Sentinela"
      data-testid="start-screen"
    >
      <div class="start-card">
        <header class="brand-lockup">
          <app-sentinel-logo [size]="84" variant="hero" [decorative]="false" />
          <div class="brand-copy">
            <div class="eyebrow">
              <span class="pulse-dot"></span>
              <span>SOC / CSIRT · MUSEU INTERATIVO DA COMPUTAÇÃO</span>
            </div>

            <h1 class="brand-title" data-testid="brand-title">OPERAÇÃO SENTINELA</h1>
            <p class="brand-slogan" data-testid="brand-slogan">
              Protegendo sistemas do passado ao presente
            </p>
          </div>
        </header>

        <div class="briefing-box">
          <div class="era-badge">SALA DAS 5 MÁQUINAS · MISSÃO</div>
          <p class="briefing-text">
            Você foi {{ selectedCharacterId === 'female' ? 'convocada' : 'convocado' }}:
            estabilize <strong>5 eras críticas</strong> da cibersegurança e desbloqueie a
            <strong>Conexão Brasil</strong>.
          </p>
        </div>

        <form class="analyst-form" (submit)="submitStart($event)">
          <div class="character-section">
            <div class="section-header">
              <span class="field-label" id="character-picker-label">AVATAR</span>
              <span class="section-hint">Escolha seu personagem</span>
            </div>

            <div
              class="character-grid"
              role="radiogroup"
              aria-labelledby="character-picker-label"
              data-testid="character-selector"
            >
              @for (character of characters; track character.id) {
                <button
                  type="button"
                  role="radio"
                  class="character-card"
                  [class.selected]="selectedCharacterId === character.id"
                  [attr.aria-checked]="selectedCharacterId === character.id"
                  [attr.aria-label]="character.portraitAlt"
                  [attr.data-testid]="'character-option-' + character.id"
                  (click)="onSelectCharacter(character.id)"
                  (keydown)="onCardKeydown($event, character.id)"
                >
                  <div class="portrait-frame">
                    <img
                      class="portrait-img"
                      [src]="character.portraitPath"
                      [alt]="character.portraitAlt"
                      width="104"
                      height="104"
                      [attr.data-testid]="'character-portrait-' + character.id"
                    />
                  </div>
                  @if (selectedCharacterId === character.id) {
                    <span class="character-state">SELECIONADO</span>
                  }
                </button>
              }
            </div>
          </div>

          <label
            class="field"
            [class.field--pending]="!hasValidName && !showValidationError"
            [class.field--valid]="hasValidName"
            [class.field--error]="showValidationError"
            [class.field--shake]="shakeField"
          >
            <span class="field-header">
              <span class="field-label">SEU NOME</span>
              @if (!hasValidName) {
                <span
                  id="player-name-feedback"
                  class="field-hint"
                  [class.field-hint--error]="showValidationError"
                  [attr.role]="showValidationError ? 'alert' : null"
                  data-testid="player-name-hint"
                >
                  Escolha um nome para jogar.
                </span>
              }
            </span>
            <input
              #nameInput
              type="text"
              name="playerName"
              [value]="playerName"
              (input)="onNameInput($event)"
              maxlength="40"
              placeholder="Digite seu nome..."
              autocomplete="off"
              [attr.aria-invalid]="showValidationError"
              aria-describedby="player-name-feedback"
              data-testid="player-name-input"
            />
          </label>

          <div class="options-row">
            <label class="free-mode-toggle">
              <input
                type="checkbox"
                name="freeMode"
                [checked]="freeModeEnabled"
                (change)="onFreeModeChange($event)"
                data-testid="start-freemode-checkbox"
              />
              <span>Modo Livre (libera as 5 Máquinas e +300 PTS na Loja)</span>
            </label>
            <app-audio-control [compact]="true" />
          </div>

          <div class="actions-row">
            <span
              class="start-btn-wrap"
              [class.is-locked]="ready && !hasValidName"
              [attr.title]="ready && !hasValidName ? 'Escolha um nome para jogar.' : null"
              (click)="onStartWrapClick()"
              data-testid="start-journey-wrap"
            >
              <button
                type="submit"
                class="btn-primary"
                [disabled]="!ready || !hasValidName"
                data-testid="start-journey-btn"
              >
                {{ ready ? 'Entrar no Lobby' : 'Carregando...' }}
              </button>
            </span>

            <button
              type="button"
              class="btn-shop"
              (click)="openSkillLab.emit()"
              data-testid="start-skill-lab-btn"
            >
              Loja de Habilidades
            </button>

            <button
              type="button"
              class="btn-ghost"
              (click)="openApiReport.emit()"
              data-testid="start-api-report-btn"
            >
              Relatório API
            </button>

            @if (device.supportsFullscreen()) {
              <button
                type="button"
                class="btn-ghost"
                (click)="toggleFullscreen.emit()"
                data-testid="start-fullscreen-btn"
              >
                {{ isFullscreen ? 'Sair Tela Cheia' : 'Tela Cheia' }}
              </button>
            }
          </div>
        </form>

        @if (!device.isTouchMode()) {
          <div class="controls-strip" aria-label="Controles do teclado">
            <span><kbd>A</kbd><kbd>D</kbd> Mover</span>
            <span><kbd>E</kbd> Máquina</span>
            <span><kbd>L</kbd> Loja</span>
            <span><kbd>ESC</kbd> Menu</span>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .start-overlay {
        position: absolute;
        inset: 0;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: center;
        padding:
          max(18px, var(--ce-safe-top))
          max(24px, var(--ce-safe-right))
          max(18px, var(--ce-safe-bottom))
          max(24px, var(--ce-safe-left));
        background: radial-gradient(
          circle at 50% 42%,
          rgba(14, 24, 32, 0.74) 0%,
          rgba(8, 12, 16, 0.94) 78%
        );
        backdrop-filter: blur(5px);
      }

      .start-card {
        width: min(820px, 100%);
        max-height: calc(100vh - 32px);
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 24px 32px;
        background: rgba(16, 23, 30, 0.96);
        border: 1px solid rgba(56, 229, 140, 0.36);
        box-shadow:
          0 24px 72px rgba(0, 0, 0, 0.72),
          inset 0 1px 0 rgba(255, 255, 255, 0.06);
      }

      .brand-lockup {
        display: flex;
        align-items: center;
        gap: 18px;
        margin-bottom: 14px;
      }

      .brand-copy {
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.14em;
        color: var(--ce-phosphor);
        margin-bottom: 5px;
      }

      .pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ce-phosphor);
        box-shadow: 0 0 10px var(--ce-phosphor);
      }

      .brand-title {
        margin: 0 0 4px;
        font-size: clamp(26px, 3.4vw, 38px);
        line-height: 1.04;
        letter-spacing: 0.09em;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .brand-slogan {
        margin: 0;
        font-family: var(--ce-font-mono);
        font-size: 13px;
        letter-spacing: 0.08em;
        color: var(--ce-phosphor);
      }

      .briefing-box {
        padding: 12px 16px;
        background: rgba(10, 14, 18, 0.78);
        border-left: 3px solid var(--ce-amber);
        margin-bottom: 16px;
      }

      .era-badge {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
        margin-bottom: 4px;
      }

      .briefing-text {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.5;
        color: var(--ce-text-secondary);
      }

      .briefing-text strong {
        color: var(--ce-text-primary);
      }

      .analyst-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 14px;
      }

      .character-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .section-header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }

      .section-hint {
        font-size: 12px;
        color: var(--ce-text-secondary);
      }

      .character-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }

      .character-card {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
        background: rgba(10, 14, 18, 0.84);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        cursor: pointer;
        transition:
          border-color 140ms ease,
          background 140ms ease,
          box-shadow 140ms ease,
          transform 140ms ease;
      }

      .character-card:hover {
        border-color: rgba(56, 229, 140, 0.55);
        background: rgba(18, 28, 36, 0.92);
      }

      .character-card:focus-visible {
        outline: 2px solid var(--ce-phosphor);
        outline-offset: 2px;
      }

      .character-card.selected {
        border-color: var(--ce-phosphor);
        background: rgba(16, 30, 32, 0.94);
        box-shadow:
          0 0 0 1px rgba(56, 229, 140, 0.35),
          0 8px 24px rgba(56, 229, 140, 0.14);
      }

      .portrait-frame {
        flex-shrink: 0;
        width: 104px;
        height: 104px;
        padding: 2px;
        background: #090e14;
        border: 1px solid rgba(255, 255, 255, 0.14);
        overflow: hidden;
      }

      .character-card.selected .portrait-frame {
        border-color: var(--ce-phosphor);
        box-shadow: 0 0 16px rgba(56, 229, 140, 0.32);
      }

      .portrait-img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        image-rendering: pixelated;
      }

      .character-state {
        position: absolute;
        top: 8px;
        right: 8px;
        padding: 2px 7px;
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.08em;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
      }

      .field { display: flex; flex-direction: column; gap: 6px; }
      .field-header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
      .field-label { font: 700 11px var(--ce-font-mono); letter-spacing: 0.1em; color: var(--ce-text-primary); }
      .field-hint { font: 600 11.5px var(--ce-font-mono); color: var(--ce-amber); transition: color 140ms ease; }
      .field-hint--error { color: #ff8b82; }
      .field input {
        padding: 10px 14px;
        background: rgba(10, 14, 18, 0.94);
        border: 1.5px solid var(--ce-border);
        color: var(--ce-text-primary);
        font: 16px var(--ce-font-mono);
        min-height: 44px;
        transition: border-color 140ms ease, box-shadow 140ms ease;
      }
      .field--pending input { border-color: rgba(232, 168, 73, 0.72); box-shadow: inset 0 0 16px rgba(232, 168, 73, 0.06); }
      .field--valid input { border-color: rgba(56, 229, 140, 0.72); }
      .field--error input { border-color: #ff7a70; box-shadow: 0 0 0 1px rgba(255, 122, 112, 0.3); }
      .field input:focus { outline: none; border-color: var(--ce-phosphor); box-shadow: 0 0 0 2px rgba(56, 229, 140, 0.22); }
      .field--pending input:focus { border-color: var(--ce-amber); box-shadow: 0 0 0 2px rgba(232, 168, 73, 0.28); }
      .field--error input:focus { border-color: #ff7a70; box-shadow: 0 0 0 2px rgba(255, 122, 112, 0.28); }
      .field--shake { animation: field-shake 320ms ease; }
      @keyframes field-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 50% { transform: translateX(5px); } 75% { transform: translateX(-3px); } }

      .options-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
      }

      .free-mode-toggle {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        color: var(--ce-text-secondary);
        cursor: pointer;
      }

      .free-mode-toggle input {
        accent-color: var(--ce-phosphor);
        width: 16px;
        height: 16px;
      }

      .actions-row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .start-btn-wrap {
        display: inline-flex;
      }

      .start-btn-wrap.is-locked {
        cursor: not-allowed;
      }

      .btn-primary {
        padding: 12px 22px;
        border: 1px solid var(--ce-phosphor);
        background: var(--ce-phosphor);
        color: #081014;
        font-size: 13.5px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 0 18px rgba(56, 229, 140, 0.34);
        transition: background 150ms ease, border-color 150ms ease, color 150ms ease, box-shadow 150ms ease;
      }

      .btn-primary:disabled {
        background: rgba(255, 255, 255, 0.04);
        border: 1px dashed rgba(232, 168, 73, 0.55);
        color: rgba(232, 168, 73, 0.78);
        box-shadow: none;
        cursor: not-allowed;
        pointer-events: none;
      }

      .btn-shop {
        padding: 12px 16px;
        border: 1px solid rgba(232, 168, 73, 0.72);
        background: rgba(232, 168, 73, 0.12);
        color: var(--ce-amber);
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease, color 140ms ease;
      }

      .btn-shop:hover {
        border-color: var(--ce-amber);
        background: rgba(232, 168, 73, 0.22);
        color: #fff2d6;
      }

      .btn-ghost {
        padding: 12px 16px;
        border: 1px solid var(--ce-border);
        background: rgba(255, 255, 255, 0.03);
        color: var(--ce-text-primary);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }

      .btn-ghost:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .controls-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 20px;
        padding-top: 12px;
        border-top: 1px solid var(--ce-border);
        font-size: 12.5px;
        color: var(--ce-text-secondary);
      }

      kbd {
        display: inline-block;
        padding: 2px 7px;
        margin-right: 3px;
        font-family: var(--ce-font-mono);
        font-size: 11.5px;
        font-weight: 700;
        color: var(--ce-text-primary);
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.2);
      }

      @media (max-width: 640px) {
        .start-overlay {
          padding:
            max(10px, var(--ce-safe-top))
            max(10px, var(--ce-safe-right))
            max(10px, var(--ce-safe-bottom))
            max(10px, var(--ce-safe-left));
        }

        .start-card {
          padding: 16px;
        }

        .brand-lockup {
          gap: 12px;
          margin-bottom: 12px;
        }

        .brand-lockup app-sentinel-logo {
          transform: scale(0.76);
          transform-origin: left center;
          margin-right: -18px;
        }

        .eyebrow {
          font-size: 9.5px;
          letter-spacing: 0.08em;
        }

        .brand-title {
          font-size: 22px;
        }

        .brand-slogan {
          font-size: 11.5px;
        }

        .briefing-box {
          padding: 10px 12px;
          margin-bottom: 12px;
        }

        .briefing-text {
          font-size: 12.5px;
        }

        .character-card {
          padding: 10px 8px;
        }

        .portrait-frame {
          width: 76px;
          height: 76px;
        }

        .character-state {
          top: 6px;
          right: 6px;
          font-size: 8.5px;
          padding: 2px 5px;
        }

        .actions-row {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
        }

        .start-btn-wrap {
          grid-column: 1 / -1;
        }

        .btn-primary {
          width: 100%;
          min-height: 46px;
        }

        .btn-shop,
        .btn-ghost {
          min-height: 44px;
          padding: 10px 10px;
          font-size: 12px;
          text-align: center;
        }
      }

      @media (max-height: 520px) {
        .start-overlay {
          padding:
            max(8px, var(--ce-safe-top))
            max(12px, var(--ce-safe-right))
            max(8px, var(--ce-safe-bottom))
            max(12px, var(--ce-safe-left));
        }

        .start-card {
          padding: 14px 18px;
        }

        .brand-lockup {
          margin-bottom: 8px;
          gap: 12px;
        }

        .brand-lockup app-sentinel-logo {
          transform: scale(0.7);
          transform-origin: left center;
          margin-right: -20px;
        }

        .briefing-box {
          padding: 8px 12px;
          margin-bottom: 10px;
        }

        .analyst-form {
          gap: 8px;
          margin-bottom: 8px;
        }

        .portrait-frame {
          width: 64px;
          height: 64px;
        }

        .character-card {
          padding: 8px;
        }
      }
    `,
  ],
})
export class StartScreenComponent implements OnChanges, AfterViewInit, OnDestroy {
  readonly device = inject(DeviceCapabilitiesService);
  readonly characters: readonly CharacterDefinition[] = CHARACTERS_DATA;

  @ViewChild('nameInput') private nameInputRef?: ElementRef<HTMLInputElement>;

  @Input({ required: true }) era!: EraDefinition;
  @Input() ready = false;
  @Input() isFullscreen = false;
  @Input() initialPlayerName = '';
  @Input() initialCharacterId: CharacterId = DEFAULT_CHARACTER_ID;
  @Input() initialFreeMode = false;

  @Output() readonly characterChange = new EventEmitter<CharacterId>();
  @Output() readonly start = new EventEmitter<{
    readonly playerName: string;
    readonly characterId: CharacterId;
    readonly freeMode: boolean;
  }>();
  @Output() readonly openSkillLab = new EventEmitter<void>();
  @Output() readonly openApiReport = new EventEmitter<void>();
  @Output() readonly toggleFullscreen = new EventEmitter<void>();

  playerName = '';
  selectedCharacterId: CharacterId = DEFAULT_CHARACTER_ID;
  freeModeEnabled = false;
  showValidationError = false;
  shakeField = false;
  private shakeTimer: ReturnType<typeof setTimeout> | null = null;

  get hasValidName(): boolean {
    return this.playerName.trim().length > 0;
  }

  ngAfterViewInit(): void {
    if (!this.device.isTouchMode() && !this.hasValidName) {
      queueMicrotask(() => this.nameInputRef?.nativeElement.focus());
    }
  }

  ngOnDestroy(): void {
    if (this.shakeTimer !== null) {
      clearTimeout(this.shakeTimer);
      this.shakeTimer = null;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialPlayerName'] && this.initialPlayerName && !this.playerName) {
      this.playerName = this.initialPlayerName;
    }
    if (changes['initialCharacterId']) {
      this.selectedCharacterId = this.initialCharacterId;
    }
    if (changes['initialFreeMode']) {
      this.freeModeEnabled = this.initialFreeMode;
    }
  }

  onSelectCharacter(characterId: CharacterId): void {
    this.selectedCharacterId = characterId;
    this.characterChange.emit(characterId);
  }

  onCardKeydown(event: KeyboardEvent, currentId: CharacterId): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const nextId: CharacterId = currentId === 'male' ? 'female' : 'male';
      this.onSelectCharacter(nextId);
    }
  }

  onNameInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.playerName = target?.value ?? '';
    if (this.playerName.trim()) {
      this.showValidationError = false;
    }
  }

  onFreeModeChange(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.freeModeEnabled = Boolean(target?.checked);
  }

  onStartWrapClick(): void {
    if (!this.ready || this.hasValidName) {
      return;
    }
    this.promptMissingName();
  }

  submitStart(event?: Event): void {
    event?.preventDefault();
    if (!this.ready) {
      return;
    }
    const trimmed = this.playerName.trim();
    if (!trimmed) {
      this.promptMissingName();
      return;
    }
    this.start.emit({
      playerName: trimmed,
      characterId: this.selectedCharacterId,
      freeMode: this.freeModeEnabled,
    });
  }

  private promptMissingName(): void {
    this.showValidationError = true;
    this.shakeField = false;
    if (this.shakeTimer !== null) {
      clearTimeout(this.shakeTimer);
    }
    queueMicrotask(() => {
      this.shakeField = true;
      this.nameInputRef?.nativeElement.focus();
      this.shakeTimer = setTimeout(() => {
        this.shakeField = false;
        this.shakeTimer = null;
      }, 340);
    });
  }
}
