import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FeedbackCardData, SocDecisionOption } from '../../../../domain/models/machine.models';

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
        <!-- BLOCO 1: Veredito + Diagnóstico Causal -->
        <header class="verdict-block">
          <div class="verdict-left">
            <span class="verdict-badge" [class.ok]="feedback.passed" [class.warn]="!feedback.passed" data-testid="feedback-verdict">
              {{ feedback.verdictBadge }}
            </span>
            @if (feedback.diagnosticTitle) {
              <span class="diag-pill" [class.ok]="feedback.passed" [class.warn]="!feedback.passed" data-testid="feedback-diagnostic-badge">
                {{ feedback.diagnosticTitle }}
              </span>
            }
          </div>
          <div class="verdict-metrics">
            <span>TEMPO <strong>{{ formatSeconds(feedback.responseTimeMs) }}s</strong></span>
            <span>PONTOS <strong>+{{ feedback.pointsAwarded + earnedDecisionBonus }}</strong></span>
          </div>
        </header>

        <!-- BLOCO 2: Diagnóstico da Rodada + Lição Histórica -->
        <div class="dual-blocks">
          <section class="info-block">
            <h4 class="block-label">DIAGNÓSTICO DA RODADA</h4>
            <p class="block-text" data-testid="feedback-practical">{{ feedback.whatHappened }}</p>
            @if (feedback.diagnosticExplanation) {
              <p class="diag-sub">{{ feedback.diagnosticExplanation }}</p>
            }
          </section>

          <section class="info-block context-block">
            <h4 class="block-label">LIÇÃO DA ERA</h4>
            <p class="block-text" data-testid="feedback-history">{{ feedback.historicalContext }}</p>
          </section>
        </div>

        <!-- BLOCO 3: Ponte Passado -> Presente + Raio-X APA -->
        @if (feedback.presentBridge || feedback.apaInsight) {
          <div class="bridge-strip">
            @if (feedback.presentBridge) {
              <div class="bridge-chip" data-testid="feedback-present-bridge">
                <span class="chip-tag">PASSADO → PRESENTE</span>
                <span>{{ feedback.presentBridge }}</span>
              </div>
            }
            @if (feedback.apaInsight) {
              <div class="bridge-chip apa" data-testid="feedback-apa-insight">
                <span class="chip-tag apa">ALGORITMOS (APA)</span>
                <span>{{ feedback.apaInsight }}</span>
              </div>
            }
          </div>
        }

        <!-- BLOCO 4: Laudo SOC Interativo (Active Recall em 10s, sem cara de prova!) -->
        @if (feedback.socDecision; as decision) {
          <section class="soc-decision" data-testid="soc-decision-box">
            <div class="soc-head">
              <span class="soc-eyebrow">LAUDO SOC · DECISÃO TÁTICA (+{{ decision.bonusPoints }} PTS LOJA)</span>
              @if (decisionResolved) {
                <span class="soc-status ok" data-testid="soc-decision-validated">LAUDO VALIDADO</span>
              }
            </div>
            <p class="soc-prompt">{{ decision.prompt }}</p>
            <div class="soc-options">
              @for (opt of decision.options; track opt.id) {
                <button
                  type="button"
                  class="soc-opt"
                  [class.correct]="selectedOptionId === opt.id && opt.correct"
                  [class.wrong]="triedWrongIds.has(opt.id)"
                  [disabled]="decisionResolved"
                  (click)="selectDecisionOption(opt, decision.bonusPoints)"
                  [attr.data-testid]="'soc-opt-' + opt.id"
                >
                  {{ opt.label }}
                </button>
              }
            </div>
            @if (decisionRationale) {
              <p class="soc-rationale" [class.ok]="decisionResolved" data-testid="soc-decision-rationale">
                {{ decisionRationale }}
              </p>
            }
          </section>
        }

        <!-- BLOCO 5: Fonte + Ações -->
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
        background: rgba(6, 10, 14, 0.88);
        backdrop-filter: blur(6px);
      }

      .feedback-card {
        width: min(860px, 100%);
        max-height: 94vh;
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 20px 24px;
        background: #101820;
        border: 1px solid rgba(56, 229, 140, 0.48);
        box-shadow: 0 24px 68px rgba(0, 0, 0, 0.82);
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .feedback-card.failed {
        border-color: rgba(232, 168, 73, 0.65);
      }

      .verdict-block {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--ce-border);
      }

      .verdict-left {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
      }

      .verdict-badge {
        padding: 5px 12px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
      }

      .verdict-badge.ok {
        background: var(--ce-phosphor);
        color: #081014;
      }

      .verdict-badge.warn {
        background: var(--ce-amber);
        color: #081014;
      }

      .diag-pill {
        padding: 4px 10px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.07em;
        border: 1px solid rgba(56, 229, 140, 0.45);
        color: var(--ce-phosphor);
        background: rgba(56, 229, 140, 0.1);
      }

      .diag-pill.warn {
        border-color: rgba(232, 168, 73, 0.55);
        color: var(--ce-amber);
        background: rgba(232, 168, 73, 0.12);
      }

      .verdict-metrics {
        display: flex;
        gap: 14px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        color: var(--ce-text-secondary);
      }

      .verdict-metrics strong {
        color: var(--ce-text-primary);
      }

      .dual-blocks {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }

      .info-block {
        padding: 11px 14px;
        background: rgba(10, 14, 18, 0.78);
        border-left: 3px solid var(--ce-phosphor);
      }

      .feedback-card.failed .info-block {
        border-left-color: var(--ce-amber);
      }

      .context-block {
        border-left-color: var(--ce-amber);
      }

      .block-label {
        margin: 0 0 4px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        letter-spacing: 0.11em;
        color: var(--ce-text-secondary);
      }

      .block-text {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.45;
        color: var(--ce-text-primary);
      }

      .diag-sub {
        margin: 5px 0 0;
        font-size: 12px;
        line-height: 1.4;
        color: var(--ce-text-secondary);
      }

      .bridge-strip {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }

      .bridge-chip {
        padding: 9px 12px;
        background: rgba(12, 22, 26, 0.9);
        border: 1px solid rgba(56, 229, 140, 0.28);
        display: flex;
        flex-direction: column;
        gap: 3px;
        font-size: 12px;
        line-height: 1.38;
        color: var(--ce-text-primary);
      }

      .bridge-chip.apa {
        border-color: rgba(232, 168, 73, 0.34);
      }

      .chip-tag {
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: var(--ce-phosphor);
      }

      .chip-tag.apa {
        color: var(--ce-amber);
      }

      .soc-decision {
        padding: 12px 14px;
        background: rgba(9, 16, 22, 0.94);
        border: 1px solid rgba(56, 229, 140, 0.42);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .soc-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .soc-eyebrow {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: var(--ce-amber);
      }

      .soc-status.ok {
        padding: 2px 8px;
        background: var(--ce-phosphor);
        color: #081014;
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
        font-weight: 800;
      }

      .soc-prompt {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        color: var(--ce-text-primary);
      }

      .soc-options {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .soc-opt {
        text-align: left;
        padding: 8px 12px;
        background: rgba(16, 26, 36, 0.9);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 12.5px;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease;
      }

      .soc-opt:hover:not(:disabled) {
        border-color: var(--ce-phosphor);
        background: rgba(56, 229, 140, 0.12);
      }

      .soc-opt.correct {
        border-color: var(--ce-phosphor);
        background: rgba(56, 229, 140, 0.2);
        color: #dffef0;
        font-weight: 700;
      }

      .soc-opt.wrong {
        border-color: rgba(224, 90, 79, 0.72);
        background: rgba(224, 90, 79, 0.14);
        color: #ffb8b2;
      }

      .soc-rationale {
        margin: 2px 0 0;
        font-size: 12px;
        line-height: 1.4;
        color: var(--ce-amber);
      }

      .soc-rationale.ok {
        color: var(--ce-phosphor);
      }

      .reference-block {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-top: 10px;
        border-top: 1px solid var(--ce-border);
      }

      .ref-content {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .ref-label {
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
        letter-spacing: 0.12em;
        color: var(--ce-text-secondary);
      }

      .ref-title {
        font-size: 12.5px;
        color: var(--ce-text-primary);
      }

      .ref-source {
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        color: var(--ce-phosphor);
      }

      .ref-actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-shrink: 0;
      }

      .btn-replay {
        padding: 10px 14px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
      }

      .btn-replay:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .btn-continue {
        flex-shrink: 0;
        padding: 10px 20px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
        font-size: 12.5px;
        font-weight: 800;
        letter-spacing: 0.05em;
        text-transform: uppercase;
      }

      .btn-continue.warn {
        background: var(--ce-amber);
        border-color: var(--ce-amber);
      }

      @media (max-width: 720px), (max-height: 520px) {
        .feedback-card { padding: 14px 16px; gap: 10px; }
        .dual-blocks, .bridge-strip { grid-template-columns: 1fr; }
        .soc-opt { min-height: 44px; padding: 10px 12px; }
        .reference-block { flex-direction: column; align-items: stretch; gap: 12px; }
        .ref-actions { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); }
        .btn-replay, .btn-continue { min-height: 44px; text-align: center; }
      }
    `,
  ],
})
export class FeedbackCardComponent implements OnChanges {
  @Input({ required: true }) feedback!: FeedbackCardData;
  @Output() readonly replayAction = new EventEmitter<void>();
  @Output() readonly continueAction = new EventEmitter<void>();
  @Output() readonly decisionBonus = new EventEmitter<number>();

  selectedOptionId: string | null = null;
  triedWrongIds = new Set<string>();
  decisionResolved = false;
  decisionRationale = '';
  earnedDecisionBonus = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['feedback']) {
      this.selectedOptionId = null;
      this.triedWrongIds = new Set<string>();
      this.decisionResolved = false;
      this.decisionRationale = '';
      this.earnedDecisionBonus = 0;
    }
  }

  selectDecisionOption(opt: SocDecisionOption, bonusPoints: number): void {
    if (this.decisionResolved) {
      return;
    }
    this.selectedOptionId = opt.id;
    this.decisionRationale = opt.rationale;
    if (opt.correct) {
      this.decisionResolved = true;
      const awarded = this.triedWrongIds.size === 0 ? bonusPoints : Math.round(bonusPoints * 0.4);
      this.earnedDecisionBonus = awarded;
      this.decisionBonus.emit(awarded);
    } else {
      this.triedWrongIds.add(opt.id);
    }
  }

  get continueLabel(): string {
    if (this.feedback.kind === 'brazil') {
      return this.feedback.passed ? 'Estabilizar Máquina' : 'Tentar Novamente';
    }
    return this.feedback.passed ? 'Próxima Etapa' : 'Voltar às Opções';
  }

  formatSeconds(ms: number): string {
    return (Math.max(100, ms) / 1000).toFixed(1);
  }
}
