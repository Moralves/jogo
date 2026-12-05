import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ArenaPrototypeDefinition } from '../../../../domain/entities/arena-debrief';
import { AudioControlComponent } from '../audio-control/audio-control.component';
import { SentinelLogoComponent } from '../sentinel-logo/sentinel-logo.component';

@Component({
  selector: 'app-arena-pause-modal',
  standalone: true,
  imports: [SentinelLogoComponent, AudioControlComponent],
  template: `
    <section
      class="pause-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Menu de Pausa da Missão"
      data-testid="arena-pause-modal"
    >
      <div class="pause-card" [class.confirming]="confirmingExit">
        @if (!confirmingExit) {
          <header class="pause-brand-header">
            <app-sentinel-logo [size]="48" variant="badge" />
            <div class="pause-brand-copy">
              <div class="pause-eyebrow">
                <span class="pause-dot"></span>
                <span>PAUSADO</span>
              </div>
              <h2 class="pause-title">Jogo Pausado</h2>
            </div>
          </header>
          <p class="pause-subtitle">
            <strong>{{ mission.title }}</strong>
          </p>

          <div class="pause-actions">
            <button
              type="button"
              class="btn-resume"
              (click)="resume.emit()"
              data-testid="pause-resume-btn"
            >
              Continuar (ESC)
            </button>

            <div class="secondary-row">
              <button
                type="button"
                class="btn-secondary"
                (click)="restart.emit()"
                data-testid="pause-restart-btn"
              >
                Reiniciar (R)
              </button>
              <button
                type="button"
                class="btn-secondary"
                (click)="toggleAudio.emit()"
                data-testid="pause-audio-btn"
              >
                {{ audioMuted ? 'Som: Mudo' : 'Som: ON' }}
              </button>
            </div>

            <div class="pause-volume-row">
              <span class="pause-volume-label">VOLUME DA MÚSICA</span>
              <app-audio-control [compact]="true" />
            </div>

            <div class="divider"></div>

            <button
              type="button"
              class="btn-danger-outline"
              (click)="confirmingExit = true"
              data-testid="pause-request-exit-btn"
            >
              Sair para o Lobby
            </button>
          </div>
        } @else {
          <div class="warning-badge" data-testid="pause-loss-warning">
            PERDA DE PROGRESSO
          </div>

          <h2 class="pause-title">Sair desta missão?</h2>

          <div class="warning-box">
            <p>
              <strong>O progresso desta rodada será perdido</strong> e a missão não será concluída.
            </p>
          </div>

          <div class="confirm-actions">
            <button
              type="button"
              class="btn-secondary"
              (click)="confirmingExit = false"
              data-testid="pause-cancel-exit-btn"
            >
              Voltar
            </button>
            <button
              type="button"
              class="btn-danger-solid"
              (click)="confirmExitToHub.emit()"
              data-testid="pause-confirm-exit-btn"
            >
              Sair e perder progresso
            </button>
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      .pause-backdrop {
        position: absolute;
        inset: 0;
        z-index: 55;
        display: flex;
        align-items: center;
        justify-content: center;
        padding:
          max(14px, var(--ce-safe-top))
          max(14px, var(--ce-safe-right))
          max(14px, var(--ce-safe-bottom))
          max(14px, var(--ce-safe-left));
        background: rgba(6, 10, 14, 0.78);
        backdrop-filter: blur(7px);
      }

      .pause-brand-header {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-bottom: 6px;
      }

      .pause-brand-copy {
        min-width: 0;
      }

      .pause-card {
        width: min(500px, 100%);
        max-height: calc(100vh - 28px);
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 28px 30px;
        background: rgba(14, 21, 28, 0.98);
        border: 1px solid rgba(56, 229, 140, 0.48);
        box-shadow:
          0 28px 80px rgba(0, 0, 0, 0.78),
          inset 0 1px 0 rgba(255, 255, 255, 0.06);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .pause-card.confirming {
        border-color: rgba(224, 90, 79, 0.75);
        box-shadow:
          0 28px 80px rgba(0, 0, 0, 0.82),
          0 0 36px rgba(224, 90, 79, 0.16);
      }

      .pause-eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
      }

      .pause-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ce-amber);
        box-shadow: 0 0 10px var(--ce-amber);
      }

      .warning-badge {
        display: inline-flex;
        align-self: flex-start;
        padding: 4px 10px;
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: #ff9c94;
        background: rgba(224, 90, 79, 0.18);
        border: 1px solid rgba(224, 90, 79, 0.65);
      }

      .pause-title {
        margin: 0;
        font-size: 24px;
        font-weight: 800;
        color: var(--ce-text-primary);
        line-height: 1.15;
      }

      .pause-subtitle {
        margin: -4px 0 4px;
        font-size: 13px;
        line-height: 1.45;
        color: var(--ce-text-secondary);
      }

      .pause-subtitle strong {
        color: var(--ce-text-primary);
      }

      .pause-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .secondary-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }

      .pause-volume-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 6px 10px;
        background: rgba(10, 14, 18, 0.72);
        border: 1px solid var(--ce-border);
      }

      .pause-volume-label {
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--ce-text-secondary);
      }

      .divider {
        height: 1px;
        background: var(--ce-border);
        margin: 4px 0;
      }

      .warning-box {
        padding: 14px 16px;
        background: rgba(34, 15, 16, 0.72);
        border-left: 3px solid var(--ce-alert);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .warning-box p {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.5;
        color: var(--ce-text-primary);
      }

      .warning-box .warning-sub {
        font-size: 12.5px;
        color: var(--ce-text-secondary);
      }

      .confirm-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 4px;
      }

      .btn-resume {
        padding: 13px 20px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #071210;
        font-size: 13.5px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
        cursor: pointer;
        box-shadow: 0 0 22px rgba(56, 229, 140, 0.24);
      }

      .btn-secondary {
        padding: 11px 14px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }

      .btn-secondary:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .btn-danger-outline {
        padding: 12px 16px;
        background: rgba(224, 90, 79, 0.08);
        border: 1px solid rgba(224, 90, 79, 0.55);
        color: #ff9c94;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }

      .btn-danger-outline:hover {
        background: rgba(224, 90, 79, 0.18);
        border-color: var(--ce-alert);
        color: #ffffff;
      }

      .btn-danger-solid {
        padding: 13px 20px;
        background: var(--ce-alert);
        border: 1px solid var(--ce-alert);
        color: #ffffff;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        cursor: pointer;
      }

      .btn-danger-solid:hover {
        filter: brightness(1.08);
      }

      @media (max-width: 600px), (max-height: 500px) {
        .pause-card { padding: 16px 18px; gap: 10px; }
        .pause-title { font-size: 20px; }
        .btn-resume, .btn-secondary, .btn-danger-outline, .btn-danger-solid { min-height: 44px; padding: 10px 14px; }
      }
    `,
  ],
})
export class ArenaPauseModalComponent {
  @Input({ required: true }) mission!: ArenaPrototypeDefinition;
  @Input() audioMuted = false;

  @Output() readonly resume = new EventEmitter<void>();
  @Output() readonly restart = new EventEmitter<void>();
  @Output() readonly toggleAudio = new EventEmitter<void>();
  @Output() readonly confirmExitToHub = new EventEmitter<void>();

  confirmingExit = false;
}
