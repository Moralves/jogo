import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FeedbackCardData } from '../../../../domain/models/machine.models';

@Component({
  selector: 'app-feedback-card',
  standalone: true,
  template: `
    <div
      class="feedback-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Feedback Técnico Educativo"
      data-testid="feedback-card-modal"
    >
      <article class="feedback-card" [class.passed]="feedback.passed" [class.failed]="!feedback.passed">
        <!-- BLOCO 1: Veredito Técnico -->
        <header class="verdict-block">
          <div class="verdict-badge" [class.ok]="feedback.passed" [class.warn]="!feedback.passed" data-testid="feedback-verdict">
            {{ feedback.verdictBadge }}
          </div>
          <div class="verdict-metrics">
            <span>TEMPO: <strong>{{ formatSeconds(feedback.responseTimeMs) }}s</strong></span>
            <span>PONTOS: <strong>+{{ feedback.pointsAwarded }}</strong></span>
          </div>
        </header>

        <!-- BLOCO 2: Resultado -->
        <section class="info-block">
          <h4 class="block-label">RESUMO DA RODADA</h4>
          <p class="block-text" data-testid="feedback-practical">{{ feedback.whatHappened }}</p>
        </section>

        <!-- BLOCO 3: Lição Histórica -->
        <section class="info-block context-block">
          <h4 class="block-label">LIÇÃO DA ERA</h4>
          <p class="block-text" data-testid="feedback-history">{{ feedback.historicalContext }}</p>
        </section>

        <!-- BLOCO 4: Fonte -->
        <footer class="reference-block">
          <div class="ref-content">
            <span class="ref-label">FONTE</span>
            <strong class="ref-title">{{ feedback.studyReference.label }}</strong>
            <span class="ref-source">
              {{ feedback.studyReference.institution }} · {{ feedback.studyReference.reference }}
            </span>
          </div>

          <div class="ref-actions">
            @if (feedback.kind !== 'brazil') {
              <button
                type="button"
                class="btn-replay"
                (click)="replayAction.emit()"
                data-testid="feedback-replay-btn"
              >
                Jogar de Novo
              </button>
            }

            <button
              type="button"
              class="btn-continue"
              [class.warn]="!feedback.passed"
              (click)="continueAction.emit()"
              data-testid="feedback-continue-btn"
            >
              {{ continueLabel }}
            </button>
          </div>
        </footer>
      </article>
    </div>
  `,
  styles: [
    `
      .feedback-backdrop {
        position: absolute;
        inset: 0;
        z-index: 40;
        display: flex;
        align-items: center;
        justify-content: center;
        padding:
          max(14px, var(--ce-safe-top))
          max(14px, var(--ce-safe-right))
          max(14px, var(--ce-safe-bottom))
          max(14px, var(--ce-safe-left));
        background: rgba(6, 10, 14, 0.86);
        backdrop-filter: blur(6px);
      }

      .feedback-card {
        width: min(740px, 100%);
        max-height: calc(100vh - 28px);
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 28px 32px;
        background: #101820;
        border: 1px solid rgba(56, 229, 140, 0.48);
        box-shadow: 0 24px 68px rgba(0, 0, 0, 0.78);
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .feedback-card.failed {
        border-color: rgba(232, 168, 73, 0.65);
      }

      .verdict-block {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding-bottom: 14px;
        border-bottom: 1px solid var(--ce-border);
      }

      .verdict-badge {
        padding: 6px 14px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.1em;
      }

      .verdict-badge.ok {
        background: var(--ce-phosphor);
        color: #081014;
      }

      .verdict-badge.warn {
        background: var(--ce-amber);
        color: #081014;
      }

      .verdict-metrics {
        display: flex;
        gap: 18px;
        font-family: var(--ce-font-mono);
        font-size: 13px;
        color: var(--ce-text-secondary);
      }

      .verdict-metrics strong {
        color: var(--ce-text-primary);
      }

      .info-block {
        padding: 14px 16px;
        background: rgba(10, 14, 18, 0.74);
        border-left: 3px solid var(--ce-phosphor);
      }

      .feedback-card.failed .info-block {
        border-left-color: var(--ce-amber);
      }

      .context-block {
        border-left-color: var(--ce-amber);
      }

      .block-label {
        margin: 0 0 6px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-text-secondary);
      }

      .block-text {
        margin: 0;
        font-size: 15px;
        line-height: 1.58;
        color: var(--ce-text-primary);
      }

      .reference-block {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 18px;
        padding-top: 12px;
        border-top: 1px solid var(--ce-border);
      }

      .ref-content {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .ref-label {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        letter-spacing: 0.12em;
        color: var(--ce-text-secondary);
      }

      .ref-title {
        font-size: 13px;
        color: var(--ce-text-primary);
      }

      .ref-source {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-phosphor);
      }

      .ref-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }

      .btn-replay {
        padding: 12px 16px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }

      .btn-replay:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .btn-continue {
        flex-shrink: 0;
        padding: 12px 22px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      .btn-continue.warn {
        background: var(--ce-amber);
        border-color: var(--ce-amber);
      }

      @media (max-width: 640px), (max-height: 520px) {
        .feedback-card { padding: 16px; gap: 12px; }
        .block-text { font-size: 13.5px; line-height: 1.48; }
        .reference-block { flex-direction: column; align-items: stretch; gap: 12px; }
        .ref-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); }
        .btn-replay, .btn-continue { min-height: 44px; text-align: center; }
      }
    `,
  ],
})
export class FeedbackCardComponent {
  @Input({ required: true }) feedback!: FeedbackCardData;
  @Output() readonly replayAction = new EventEmitter<void>();
  @Output() readonly continueAction = new EventEmitter<void>();

  get continueLabel(): string {
    if (this.feedback.kind === 'brazil') {
      return this.feedback.passed ? 'Estabilizar Máquina' : 'Revisar Conexão Brasil';
    }
    return 'Voltar às Opções';
  }

  formatSeconds(ms: number): string {
    return (Math.max(100, ms) / 1000).toFixed(1);
  }
}
