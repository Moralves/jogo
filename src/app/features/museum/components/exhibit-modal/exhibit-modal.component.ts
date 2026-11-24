import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ExhibitDefinition } from '../../../../../game/data/era.models';

@Component({
  selector: 'app-exhibit-modal',
  standalone: true,
  template: `
    <div class="modal-backdrop" (click)="close.emit()" data-testid="exhibit-modal-backdrop">
      <article
        class="exhibit-panel"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="exhibit.title"
        (click)="$event.stopPropagation()"
        data-testid="exhibit-modal"
      >
        <div class="panel-header">
          <div class="meta-row">
            <span class="year-chip" data-testid="exhibit-year">{{ exhibit.year }}</span>
            <span
              class="origin-chip"
              [class.origin-brazil]="exhibit.origin === 'BRASIL'"
              data-testid="exhibit-origin"
            >
              {{ exhibit.origin }}
            </span>
            <span class="subtitle">{{ exhibit.subtitle }}</span>
          </div>

          <button
            type="button"
            class="close-btn"
            (click)="close.emit()"
            aria-label="Fechar exposição"
            data-testid="exhibit-close-btn"
          >
            ESC · Fechar
          </button>
        </div>

        <h2 class="exhibit-title" data-testid="exhibit-title">{{ exhibit.title }}</h2>
        <p class="exhibit-location">{{ exhibit.location }}</p>

        <p class="exhibit-description" data-testid="exhibit-description">
          {{ exhibit.shortDescription }}
        </p>

        <div class="impact-box">
          <span class="impact-label">IMPACTO HISTÓRICO</span>
          <p class="impact-text">{{ exhibit.historicalImpact }}</p>
        </div>

        <footer class="panel-footer">
          <div class="source-block" data-testid="exhibit-source">
            <span class="source-label">FONTE VERIFICADA</span>
            <strong class="source-institution">{{ exhibit.source.institution }}</strong>
            <span class="source-ref">{{ exhibit.source.label }} ({{ exhibit.source.reference }})</span>
          </div>

          <button
            type="button"
            class="continue-btn"
            (click)="close.emit()"
            data-testid="exhibit-continue-btn"
          >
            {{ isLastVisit ? 'Concluir Era 01' : 'Continuar Exploração' }}
          </button>
        </footer>
      </article>
    </div>
  `,
  styles: [
    `
      .modal-backdrop {
        position: absolute;
        inset: 0;
        z-index: 25;
        display: flex;
        align-items: center;
        justify-content: flex-end;
        padding: 28px 36px;
        background: linear-gradient(
          90deg,
          rgba(8, 12, 16, 0.28) 0%,
          rgba(8, 12, 16, 0.68) 45%,
          rgba(8, 12, 16, 0.84) 100%
        );
        backdrop-filter: blur(3px);
      }

      .exhibit-panel {
        width: min(560px, 92vw);
        max-height: calc(100% - 24px);
        overflow-y: auto;
        padding: 28px 30px;
        background: rgba(16, 23, 30, 0.96);
        border: 1px solid rgba(56, 229, 140, 0.4);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7);
      }

      .panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }

      .meta-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
      }

      .year-chip {
        padding: 4px 10px;
        font-family: var(--ce-font-mono);
        font-size: 14px;
        font-weight: 800;
        background: var(--ce-phosphor);
        color: #081014;
      }

      .origin-chip {
        padding: 4px 10px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--ce-text-primary);
        background: rgba(154, 170, 184, 0.16);
        border: 1px solid rgba(154, 170, 184, 0.36);
      }

      .origin-chip.origin-brazil {
        color: #0a0e12;
        background: var(--ce-amber);
        border-color: var(--ce-amber);
      }

      .subtitle {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .close-btn {
        padding: 6px 12px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-secondary);
        font-family: var(--ce-font-mono);
        font-size: 11px;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .close-btn:hover {
        color: var(--ce-text-primary);
        border-color: rgba(237, 242, 244, 0.5);
      }

      .exhibit-title {
        margin: 0 0 4px;
        font-size: 26px;
        line-height: 1.2;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .exhibit-location {
        margin: 0 0 18px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        color: var(--ce-amber);
      }

      .exhibit-description {
        margin: 0 0 18px;
        font-size: 18px;
        line-height: 1.58;
        color: var(--ce-text-primary);
      }

      .impact-box {
        padding: 14px 16px;
        background: rgba(10, 14, 18, 0.72);
        border-left: 3px solid var(--ce-phosphor);
        margin-bottom: 22px;
      }

      .impact-label {
        display: block;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-phosphor);
        margin-bottom: 6px;
      }

      .impact-text {
        margin: 0;
        font-size: 14px;
        line-height: 1.5;
        color: var(--ce-text-secondary);
      }

      .panel-footer {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding-top: 16px;
        border-top: 1px solid var(--ce-border);
      }

      .source-block {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .source-label {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        letter-spacing: 0.12em;
        color: var(--ce-text-secondary);
      }

      .source-institution {
        font-size: 13px;
        color: var(--ce-text-primary);
      }

      .source-ref {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .continue-btn {
        align-self: flex-end;
        padding: 12px 22px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
        font-size: 14px;
        font-weight: 800;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }

      .continue-btn:hover {
        filter: brightness(1.08);
      }
    `,
  ],
})
export class ExhibitModalComponent {
  @Input({ required: true }) exhibit!: ExhibitDefinition;
  @Input() isLastVisit = false;

  @Output() readonly close = new EventEmitter<void>();
}
