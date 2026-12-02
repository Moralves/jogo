import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CHARACTERS_DATA, DEFAULT_CHARACTER_ID } from '../../../../domain/data/characters.data';
import { CharacterDefinition, CharacterId } from '../../../../domain/models/character.models';
import { EraDefinition } from '../../../../../game/data/era.models';

@Component({
  selector: 'app-start-screen',
  standalone: true,
  template: `
    <section
      class="start-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Identificação do Jogador CYBER ERA"
      data-testid="start-screen"
    >
      <div class="start-card">
        <div class="eyebrow">
          <span class="pulse-dot"></span>
          <span>SOC / CSIRT · MUSEU INTERATIVO DA COMPUTAÇÃO</span>
        </div>

        <h1 class="brand-title">CYBER ERA</h1>

        <div class="briefing-box">
          <div class="era-badge">BRIEFING DE MISSÃO · SALA DAS 5 MÁQUINAS</div>
          <p class="briefing-text">
            Você foi {{ selectedCharacterId === 'female' ? 'convocada' : 'convocado' }} como
            <strong>Analista de Resposta a Incidentes</strong> para estabilizar o Núcleo Histórico do Museu da Computação.
            Cinco terminais cronológicos estão em estado crítico reproduzindo ataques reais da história.
            Contenha o ataque, aplique a defesa e desbloqueie a <strong>Conexão Brasil</strong> em cada máquina.
          </p>
        </div>

        <form class="analyst-form" (submit)="submitStart($event)">
          <div class="character-section">
            <div class="section-header">
              <span class="field-label" id="character-picker-label">ESCOLHA SEU PERSONAGEM</span>
              <span class="section-hint">Selecione a representação visual para sua jornada</span>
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
                  [attr.data-testid]="'character-option-' + character.id"
                  (click)="onSelectCharacter(character.id)"
                  (keydown)="onCardKeydown($event, character.id)"
                >
                  <div class="portrait-frame">
                    <img
                      class="portrait-img"
                      [src]="character.portraitPath"
                      [alt]="character.portraitAlt"
                      width="84"
                      height="84"
                      [attr.data-testid]="'character-portrait-' + character.id"
                    />
                  </div>

                  <div class="character-meta">
                    <div class="character-title-row">
                      <strong class="character-label">{{ character.displayName }}</strong>
                      <span class="character-state">
                        {{ selectedCharacterId === character.id ? 'ATIVO' : 'ESCOLHER' }}
                      </span>
                    </div>
                    <span class="character-role">{{ character.roleLabel }}</span>
                    <span
                      class="character-badge-name"
                      [class.assigned]="selectedCharacterId === character.id && !!playerName.trim()"
                      [attr.data-testid]="'character-preview-name-' + character.id"
                    >
                      {{
                        selectedCharacterId === character.id && playerName.trim()
                          ? playerName.trim()
                          : 'Aguardando seu nome...'
                      }}
                    </span>
                  </div>
                </button>
              }
            </div>
          </div>

          <label class="field">
            <span class="field-label">SEU NOME (OBRIGATÓRIO PARA INICIAR)</span>
            <input
              type="text"
              name="playerName"
              [value]="playerName"
              (input)="onNameInput($event)"
              maxlength="40"
              placeholder="Digite seu nome..."
              autocomplete="off"
              data-testid="player-name-input"
            />
          </label>

          @if (showValidationError) {
            <div class="validation-msg" role="alert">
              Informe seu nome antes de entrar na Sala das 5 Máquinas.
            </div>
          }

          <label class="free-mode-toggle">
            <input
              type="checkbox"
              name="freeMode"
              [checked]="freeModeEnabled"
              (change)="onFreeModeChange($event)"
              data-testid="start-freemode-checkbox"
            />
            <span>Modo Livre (libera acesso direto às 5 Máquinas e a todos os minijogos para testes)</span>
          </label>

          <div class="actions-row">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="!ready || !playerName.trim()"
              data-testid="start-journey-btn"
            >
              {{ ready ? 'Entrar na Sala das 5 Máquinas' : 'Carregando Núcleo...' }}
            </button>

            <button
              type="button"
              class="btn-ghost"
              (click)="openApiReport.emit()"
              data-testid="start-api-report-btn"
            >
              Relatório por Fase (API)
            </button>

            <button
              type="button"
              class="btn-ghost"
              (click)="toggleFullscreen.emit()"
              data-testid="start-fullscreen-btn"
            >
              {{ isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia (16:9)' }}
            </button>
          </div>
        </form>

        <div class="controls-strip" aria-label="Controles do teclado">
          <span><kbd>A</kbd> <kbd>D</kbd> ou <kbd>←</kbd> <kbd>→</kbd> Caminhar</span>
          <span><kbd>E</kbd> Acessar Máquina</span>
          <span><kbd>ESC</kbd> Fechar / Menu</span>
        </div>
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
        padding: 18px 24px;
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
        overflow-y: auto;
        padding: 24px 32px;
        background: rgba(16, 23, 30, 0.96);
        border: 1px solid rgba(56, 229, 140, 0.36);
        box-shadow:
          0 24px 72px rgba(0, 0, 0, 0.72),
          inset 0 1px 0 rgba(255, 255, 255, 0.06);
      }

      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.14em;
        color: var(--ce-phosphor);
        margin-bottom: 6px;
      }

      .pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ce-phosphor);
        box-shadow: 0 0 10px var(--ce-phosphor);
      }

      .brand-title {
        margin: 0 0 12px;
        font-size: clamp(32px, 4vw, 44px);
        line-height: 1.02;
        letter-spacing: 0.12em;
        font-weight: 800;
        color: var(--ce-text-primary);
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
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 10px 12px;
        text-align: left;
        background: rgba(10, 14, 18, 0.84);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        cursor: pointer;
        transition:
          border-color 140ms ease,
          background 140ms ease,
          box-shadow 140ms ease;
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
          0 8px 24px rgba(56, 229, 140, 0.12);
      }

      .portrait-frame {
        flex-shrink: 0;
        width: 84px;
        height: 84px;
        padding: 2px;
        background: #090e14;
        border: 1px solid rgba(255, 255, 255, 0.14);
        overflow: hidden;
      }

      .character-card.selected .portrait-frame {
        border-color: var(--ce-phosphor);
        box-shadow: 0 0 14px rgba(56, 229, 140, 0.28);
      }

      .portrait-img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        image-rendering: pixelated;
      }

      .character-meta {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .character-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .character-label {
        font-size: 15px;
        font-weight: 800;
        letter-spacing: 0.03em;
        color: var(--ce-text-primary);
      }

      .character-state {
        padding: 2px 7px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--ce-text-secondary);
        border: 1px solid var(--ce-border);
        background: rgba(255, 255, 255, 0.03);
      }

      .character-card.selected .character-state {
        background: var(--ce-phosphor);
        border-color: var(--ce-phosphor);
        color: #081014;
      }

      .character-role {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-amber);
        letter-spacing: 0.06em;
      }

      .character-badge-name {
        font-family: var(--ce-font-mono);
        font-size: 12px;
        color: var(--ce-text-secondary);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .character-badge-name.assigned {
        color: var(--ce-phosphor);
        font-weight: 700;
      }

      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .field-label {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.1em;
        color: var(--ce-text-secondary);
      }

      .field input {
        padding: 10px 14px;
        background: rgba(10, 14, 18, 0.9);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-size: 15px;
      }

      .field input:focus {
        outline: none;
        border-color: var(--ce-phosphor);
      }

      .validation-msg {
        font-size: 12px;
        color: #ff9c94;
        font-family: var(--ce-font-mono);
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
      }

      .btn-primary:disabled {
        opacity: 0.48;
        cursor: not-allowed;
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
        .character-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class StartScreenComponent implements OnChanges {
  readonly characters: readonly CharacterDefinition[] = CHARACTERS_DATA;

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
  @Output() readonly openApiReport = new EventEmitter<void>();
  @Output() readonly toggleFullscreen = new EventEmitter<void>();

  playerName = '';
  selectedCharacterId: CharacterId = DEFAULT_CHARACTER_ID;
  freeModeEnabled = false;
  showValidationError = false;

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

  submitStart(event?: Event): void {
    event?.preventDefault();
    if (!this.ready) {
      return;
    }
    const trimmed = this.playerName.trim();
    if (!trimmed) {
      this.showValidationError = true;
      return;
    }
    this.start.emit({
      playerName: trimmed,
      characterId: this.selectedCharacterId,
      freeMode: this.freeModeEnabled,
    });
  }
}
