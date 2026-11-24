import { Component, EventEmitter, Input, Output } from '@angular/core';
import { EraDefinition } from '../../../../../game/data/era.models';

@Component({
  selector: 'app-era-complete-overlay',
  standalone: true,
  template: `
    <section
      class="complete-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Conclusão da Era 01"
      data-testid="era-complete-screen"
    >
      <div class="complete-card">
        <div class="complete-tag">{{ era.code }} CONCLUÍDA · {{ era.period }}</div>
        <h2 class="complete-title">{{ era.title }}</h2>
        <p class="complete-summary">{{ era.completionMessage }}</p>

        <div class="milestones-grid">
          @for (item of era.exhibits; track item.id) {
            <div class="milestone-item">
              <div class="milestone-top">
                <span class="milestone-year">{{ item.year }}</span>
                <span class="milestone-origin" [class.br]="item.origin === 'BRASIL'">
                  {{ item.origin }}
                </span>
              </div>
              <strong class="milestone-name">{{ item.title }}</strong>
              <span class="milestone-source">{{ item.source.institution }}</span>
            </div>
          }
        </div>

        <div class="complete-actions">
          <button
            type="button"
            class="btn-primary"
            (click)="restart.emit()"
            data-testid="complete-restart-btn"
          >
            Reiniciar Experiência
          </button>

          <button
            type="button"
            class="btn-secondary"
            (click)="backToStart.emit()"
            data-testid="complete-menu-btn"
          >
            Voltar ao Início
          </button>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .complete-overlay {
        position: absolute;
        inset: 0;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px;
        background: rgba(8, 12, 16, 0.86);
        backdrop-filter: blur(6px);
      }

      .complete-card {
        width: min(820px, 100%);
        padding: 36px 40px;
        background: rgba(16, 23, 30, 0.96);
        border: 1px solid rgba(56, 229, 140, 0.45);
        box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72);
      }

      .complete-tag {
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.14em;
        color: var(--ce-phosphor);
        margin-bottom: 10px;
      }

      .complete-title {
        margin: 0 0 12px;
        font-size: 32px;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .complete-summary {
        margin: 0 0 26px;
        font-size: 16px;
        line-height: 1.6;
        color: var(--ce-text-secondary);
      }

      .milestones-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 28px;
      }

      .milestone-item {
        padding: 16px;
        background: rgba(10, 14, 18, 0.78);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .milestone-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .milestone-year {
        font-family: var(--ce-font-mono);
        font-size: 15px;
        font-weight: 800;
        color: var(--ce-phosphor);
      }

      .milestone-origin {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 700;
        padding: 2px 7px;
        background: rgba(154, 170, 184, 0.18);
        color: var(--ce-text-primary);
      }

      .milestone-origin.br {
        background: var(--ce-amber);
        color: #081014;
      }

      .milestone-name {
        font-size: 14px;
        line-height: 1.35;
        color: var(--ce-text-primary);
      }

      .milestone-source {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .complete-actions {
        display: flex;
        gap: 14px;
      }

      .btn-primary {
        padding: 13px 26px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
        font-size: 14px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .btn-secondary {
        padding: 13px 22px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 14px;
        font-weight: 600;
      }

      .btn-secondary:hover {
        border-color: rgba(237, 242, 244, 0.5);
      }

      @media (max-width: 720px) {
        .milestones-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class EraCompleteOverlayComponent {
  @Input({ required: true }) era!: EraDefinition;

  @Output() readonly restart = new EventEmitter<void>();
  @Output() readonly backToStart = new EventEmitter<void>();
}
