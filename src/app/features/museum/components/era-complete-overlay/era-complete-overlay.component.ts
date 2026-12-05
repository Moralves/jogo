import { Component, EventEmitter, Input, Output } from '@angular/core';
import { getCharacterDefinition } from '../../../../domain/data/characters.data';
import { CharacterDefinition } from '../../../../domain/models/character.models';
import { AuditReportSummary } from '../../../../domain/models/machine.models';
import { SentinelLogoComponent } from '../sentinel-logo/sentinel-logo.component';

@Component({
  selector: 'app-era-complete-overlay',
  standalone: true,
  imports: [SentinelLogoComponent],
  template: `
    <section
      class="complete-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Relatório Final de Auditoria do Museu"
      data-testid="era-complete-screen"
    >
      <div class="complete-card">
        <header class="report-header">
          <div class="report-brand">
            <app-sentinel-logo [size]="52" variant="badge" />
            <div>
              <div class="complete-tag">OPERAÇÃO SENTINELA · RELATÓRIO FINAL DE AUDITORIA</div>
              <h2 class="complete-title">Protegendo sistemas do passado ao presente</h2>
            </div>
          </div>
          <div class="analyst-pill">
            <img
              class="analyst-avatar"
              [src]="analystCharacter.portraitPath"
              [alt]="analystCharacter.portraitAlt"
              width="38"
              height="38"
              data-testid="audit-character-avatar"
            />
            <div class="analyst-pill-text">
              <span>ANALISTA: <strong>{{ report.analyst.nickname }}</strong></span>
              <span class="analyst-character-label" data-testid="audit-character-role">
                {{ analystCharacter.roleLabel }}
              </span>
            </div>
          </div>
        </header>

        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">PONTUAÇÃO TOTAL</span>
            <strong class="kpi-value" data-testid="audit-total-score">{{ report.totalScore }}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">PRECISÃO TÉCNICA</span>
            <strong class="kpi-value" data-testid="audit-precision">{{ report.overallPrecisionPercent }}%</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">ESTABILIZADAS</span>
            <strong class="kpi-value" data-testid="audit-stabilized">{{ report.stabilizedCount }} / {{ report.totalMachines }}</strong>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">MARCOS BRASIL</span>
            <strong class="kpi-value" data-testid="audit-brazil">{{ report.brazilMilestonesUnlocked }} / {{ report.totalMachines }}</strong>
          </div>
        </div>

        <section class="pillars-strip" aria-label="Matriz de Competências Sentinela" data-testid="audit-pillars">
          @for (pillar of competencyPillars; track pillar.label) {
            <div class="pillar-item">
              <div class="pillar-head">
                <span class="pillar-label">{{ pillar.label }}</span>
                <strong class="pillar-pct">{{ pillar.percent }}%</strong>
              </div>
              <div class="pillar-track">
                <span class="pillar-fill" [style.width.%]="pillar.percent"></span>
              </div>
            </div>
          }
        </section>

        <div class="eras-table">
          @for (era of report.eras; track era.machineId) {
            <div class="era-row">
              <div class="era-main">
                <span class="era-code">{{ era.code }} · {{ era.period }}</span>
                <strong>{{ era.title }}</strong>
                <span class="era-br" [class.unlocked]="era.brazilUnlocked">
                  BRASIL: {{ era.brazilMilestoneTitle }}
                </span>
              </div>
              <div class="era-metrics">
                <span
                  class="status-tag"
                  [class.critical]="era.status === 'CRITICAL'"
                  [class.partial]="era.status === 'PARTIAL'"
                  [class.stabilized]="era.status === 'STABILIZED'"
                >
                  {{ era.status === 'STABILIZED' ? 'ESTABILIZADA' : era.status === 'PARTIAL' ? 'PARCIAL' : 'CRÍTICO' }}
                </span>
                <span class="metric-mono">{{ era.points }} pts</span>
                <span class="metric-mono">{{ era.precisionPercent }}%</span>
              </div>
            </div>
          }
        </div>

        <footer class="complete-actions">
          <div class="telemetry-note">
            Telemetria local estática: <strong>{{ telemetryCount }}</strong> eventos registrados
          </div>
          <div class="btn-group">
            <button
              type="button"
              class="btn-secondary"
              (click)="exportTelemetry.emit()"
              data-testid="audit-export-btn"
            >
              Exportar JSON
            </button>
            <button
              type="button"
              class="btn-secondary"
              (click)="backToHub.emit()"
              data-testid="audit-back-hub-btn"
            >
              Voltar à Sala
            </button>
            <button
              type="button"
              class="btn-primary"
              (click)="restart.emit()"
              data-testid="complete-restart-btn"
            >
              Reiniciar Operação
            </button>
          </div>
        </footer>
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
        padding:
          max(14px, var(--ce-safe-top))
          max(14px, var(--ce-safe-right))
          max(14px, var(--ce-safe-bottom))
          max(14px, var(--ce-safe-left));
        background: rgba(8, 12, 16, 0.88);
        backdrop-filter: blur(6px);
      }

      .complete-card {
        width: min(940px, 100%);
        max-height: 94vh;
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        padding: 16px 26px;
        background: rgba(16, 23, 30, 0.98);
        border: 1px solid rgba(56, 229, 140, 0.45);
        box-shadow: 0 28px 72px rgba(0, 0, 0, 0.75);
      }

      .report-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 14px;
      }

      .report-brand {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .complete-tag {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        color: var(--ce-phosphor);
        margin-bottom: 4px;
      }

      .complete-title {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .analyst-pill {
        padding: 7px 12px 7px 8px;
        background: rgba(10, 14, 18, 0.82);
        border: 1px solid var(--ce-border);
        display: flex;
        align-items: center;
        gap: 10px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .analyst-avatar {
        display: block;
        width: 38px;
        height: 38px;
        flex-shrink: 0;
        object-fit: cover;
        image-rendering: pixelated;
        border: 1px solid rgba(56, 229, 140, 0.55);
      }

      .analyst-pill-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .analyst-character-label {
        font-size: 10px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ce-amber);
      }

      .analyst-pill strong {
        color: var(--ce-text-primary);
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 14px;
      }

      .kpi-card {
        padding: 10px 14px;
        background: rgba(10, 14, 18, 0.78);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .kpi-label {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        letter-spacing: 0.1em;
        color: var(--ce-text-secondary);
      }

      .kpi-value {
        font-family: var(--ce-font-mono);
        font-size: 21px;
        color: var(--ce-phosphor);
      }

      .pillars-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 12px;
      }

      .pillar-item {
        padding: 8px 10px;
        background: rgba(10, 14, 18, 0.72);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .pillar-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
      }

      .pillar-label {
        color: var(--ce-text-secondary);
        letter-spacing: 0.06em;
      }

      .pillar-pct {
        color: var(--ce-amber);
      }

      .pillar-track {
        height: 5px;
        background: rgba(255, 255, 255, 0.08);
        overflow: hidden;
      }

      .pillar-fill {
        display: block;
        height: 100%;
        background: linear-gradient(90deg, var(--ce-phosphor), var(--ce-amber));
      }

      .eras-table {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 12px;
      }

      .era-row {
        padding: 7px 14px;
        background: rgba(10, 14, 18, 0.72);
        border: 1px solid var(--ce-border);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
      }

      .era-main {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .era-code {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-amber);
      }

      .era-main strong {
        font-size: 14px;
        color: var(--ce-text-primary);
      }

      .era-br {
        font-size: 12px;
        color: var(--ce-text-secondary);
      }

      .era-br.unlocked {
        color: var(--ce-phosphor);
      }

      .era-metrics {
        display: flex;
        align-items: center;
        gap: 12px;
        flex-shrink: 0;
      }

      .status-tag {
        padding: 4px 10px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
      }

      .status-tag.critical {
        background: rgba(224, 90, 79, 0.2);
        color: #ff9c94;
      }

      .status-tag.partial {
        background: rgba(232, 168, 73, 0.2);
        color: var(--ce-amber);
      }

      .status-tag.stabilized {
        background: var(--ce-phosphor);
        color: #081014;
      }

      .metric-mono {
        font-family: var(--ce-font-mono);
        font-size: 12px;
        color: var(--ce-text-primary);
        min-width: 52px;
        text-align: right;
      }

      .complete-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
        padding-top: 14px;
        border-top: 1px solid var(--ce-border);
      }

      .telemetry-note {
        font-family: var(--ce-font-mono);
        font-size: 12px;
        color: var(--ce-text-secondary);
      }

      .btn-group {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }

      .btn-primary {
        padding: 11px 20px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
        font-size: 13px;
        font-weight: 800;
        text-transform: uppercase;
      }

      .btn-secondary {
        padding: 11px 16px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 13px;
        font-weight: 600;
      }

      @media (max-width: 720px) {
        .complete-card { padding: 14px 16px; }
        .complete-title { font-size: 18px; }
        .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .pillars-strip { grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); }
        .era-row { flex-direction: column; align-items: flex-start; }
        .btn-group { width: 100%; }
        .btn-primary, .btn-secondary { flex: 1 1 130px; min-height: 44px; text-align: center; }
      }
    `,
  ],
})
export class EraCompleteOverlayComponent {
  @Input({ required: true }) report!: AuditReportSummary;
  @Input() telemetryCount = 0;

  @Output() readonly restart = new EventEmitter<void>();
  @Output() readonly backToHub = new EventEmitter<void>();
  @Output() readonly exportTelemetry = new EventEmitter<void>();

  get analystCharacter(): CharacterDefinition {
    return getCharacterDefinition(this.report.analyst.characterId);
  }

  get competencyPillars(): readonly { readonly label: string; readonly percent: number }[] {
    const labels = ['Criptografia', 'Isolamento', 'Redes/Grafo', 'Perímetro', 'PIX & LGPD'];
    return this.report.eras.map((era, idx) => ({
      label: labels[idx] ?? era.code,
      percent:
        era.status === 'STABILIZED'
          ? Math.max(85, era.precisionPercent)
          : era.status === 'PARTIAL'
            ? Math.max(45, era.precisionPercent)
            : era.precisionPercent,
    }));
  }
}
