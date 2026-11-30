import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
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
            Você foi convocado como <strong>Analista de Resposta a Incidentes</strong> para estabilizar o Núcleo Histórico do Museu da Computação.
            Cinco terminais cronológicos estão em estado crítico reproduzindo ataques reais da história.
            Contenha o ataque, aplique a defesa e desbloqueie a <strong>Conexão Brasil</strong> em cada máquina.
          </p>
        </div>

        <form class="analyst-form" (submit)="submitStart($event)">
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
        padding: 28px;
        background: radial-gradient(
          circle at 50% 42%,
          rgba(14, 24, 32, 0.76) 0%,
          rgba(8, 12, 16, 0.94) 78%
        );
        backdrop-filter: blur(5px);
      }

      .start-card {
        width: min(760px, 100%);
        padding: 34px 40px;
        background: rgba(16, 23, 30, 0.96);
        border: 1px solid rgba(56, 229, 140, 0.36);
        box-shadow:
          0 24px 72px rgba(0, 0, 0, 0.7),
          inset 0 1px 0 rgba(255, 255, 255, 0.06);
      }

      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        letter-spacing: 0.14em;
        color: var(--ce-phosphor);
        margin-bottom: 10px;
      }

      .pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ce-phosphor);
        box-shadow: 0 0 10px var(--ce-phosphor);
      }

      .brand-title {
        margin: 0 0 18px;
        font-size: clamp(36px, 4.6vw, 54px);
        line-height: 1.02;
        letter-spacing: 0.12em;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .briefing-box {
        padding: 16px 18px;
        background: rgba(10, 14, 18, 0.78);
        border-left: 3px solid var(--ce-amber);
        margin-bottom: 22px;
      }

      .era-badge {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
        margin-bottom: 6px;
      }

      .briefing-text {
        margin: 0;
        font-size: 14px;
        line-height: 1.58;
        color: var(--ce-text-secondary);
      }

      .briefing-text strong {
        color: var(--ce-text-primary);
      }

      .analyst-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-bottom: 20px;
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
        padding: 12px 14px;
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
        gap: 12px;
      }

      .btn-primary {
        padding: 13px 24px;
        border: 1px solid var(--ce-phosphor);
        background: var(--ce-phosphor);
        color: #081014;
        font-size: 14px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      .btn-primary:disabled {
        opacity: 0.48;
        cursor: not-allowed;
      }

      .btn-ghost {
        padding: 13px 18px;
        border: 1px solid var(--ce-border);
        background: rgba(255, 255, 255, 0.03);
        color: var(--ce-text-primary);
        font-size: 13px;
        font-weight: 600;
      }

      .btn-ghost:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .controls-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 20px;
        padding-top: 16px;
        border-top: 1px solid var(--ce-border);
        font-size: 13px;
        color: var(--ce-text-secondary);
      }

      kbd {
        display: inline-block;
        padding: 2px 7px;
        margin-right: 3px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 700;
        color: var(--ce-text-primary);
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.2);
      }
    `,
  ],
})
export class StartScreenComponent implements OnChanges {
  @Input({ required: true }) era!: EraDefinition;
  @Input() ready = false;
  @Input() isFullscreen = false;
  @Input() initialPlayerName = '';
  @Input() initialFreeMode = false;

  @Output() readonly start = new EventEmitter<{
    readonly playerName: string;
    readonly freeMode: boolean;
  }>();
  @Output() readonly openApiReport = new EventEmitter<void>();
  @Output() readonly toggleFullscreen = new EventEmitter<void>();

  playerName = '';
  freeModeEnabled = false;
  showValidationError = false;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['initialPlayerName'] && this.initialPlayerName && !this.playerName) {
      this.playerName = this.initialPlayerName;
    }
    if (changes['initialFreeMode']) {
      this.freeModeEnabled = this.initialFreeMode;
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
      freeMode: this.freeModeEnabled,
    });
  }
}
