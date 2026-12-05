import { Component, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import {
  AnalyticsApiService,
  ApiAnalyticsReport,
} from '../../../../core/services/analytics-api.service';
import { MACHINES_DATA } from '../../../../domain/data/machines.data';
import { SentinelLogoComponent } from '../sentinel-logo/sentinel-logo.component';

@Component({
  selector: 'app-analytics-report-modal',
  standalone: true,
  imports: [SentinelLogoComponent],
  template: `
    <section
      class="report-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Relatório de Fases (API H2)"
      data-testid="api-report-modal"
    >
      <div class="report-window">
        <header class="report-header">
          <div class="report-brand">
            <app-sentinel-logo [size]="38" variant="badge" />
            <div>
              <span class="eyebrow">OPERAÇÃO SENTINELA · ANALYTICS H2</span>
              <h2>Relatório de Atividades por Fase</h2>
            </div>
          </div>

          <div class="header-actions">
            <select
              class="phase-filter"
              [value]="selectedPhase()"
              (change)="onPhaseFilterChange($event)"
              aria-label="Filtrar por fase"
              data-testid="api-report-phase-filter"
            >
              <option value="ALL">Todas as Fases</option>
              @for (m of machines; track m.id) {
                <option [value]="m.id">{{ m.code }} — {{ m.title }} ({{ m.shortPeriod }})</option>
              }
            </select>

            <button
              type="button"
              class="btn-refresh"
              (click)="loadReport()"
              [disabled]="loading()"
              data-testid="api-report-refresh-btn"
            >
              {{ loading() ? 'Carregando...' : 'Atualizar' }}
            </button>

            <button
              type="button"
              class="btn-close"
              (click)="close.emit()"
              data-testid="api-report-close-btn"
            >
              ESC · Fechar
            </button>
          </div>
        </header>

        <div class="report-body">
          @if (offlineError()) {
            <div class="offline-box" data-testid="api-report-offline">
              <strong>API de Relatórios offline (http://localhost:8080)</strong>
              <p>
                Para gravar e consultar os dados persistidos no banco H2, inicie o servidor Spring Boot em outro terminal:
              </p>
              <code>cd backend &amp;&amp; mvn spring-boot:run</code>
            </div>
          } @else {
            @if (report(); as data) {
            <div class="kpi-grid">
              <div class="kpi-card">
                <span class="kpi-label">JOGADORES / SESSÕES</span>
                <strong class="kpi-val" data-testid="api-kpi-sessions">{{ data.totalSessions }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">REGISTROS NA FASE</span>
                <strong class="kpi-val" data-testid="api-kpi-activities">{{ data.totalActivities }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">TEMPO TOTAL</span>
                <strong class="kpi-val">{{ formatDuration(data.totalDurationMs) }}</strong>
              </div>
              <div class="kpi-card">
                <span class="kpi-label">TEMPO MÉDIO / ETAPA</span>
                <strong class="kpi-val">{{ formatDuration(data.averageDurationMs) }}</strong>
              </div>
            </div>

            @if (data.phaseSummaries.length > 0) {
              <div class="section-title">RESUMO POR FASE</div>
              <div class="summary-grid">
                @for (sum of data.phaseSummaries; track sum.phaseCode) {
                  <div class="summary-card">
                    <span class="sum-code">{{ sum.phaseCode.toUpperCase() }}</span>
                    <strong>{{ sum.phaseName }}</strong>
                    <div class="sum-meta">
                      <span>Jogadores: <b>{{ sum.uniquePlayers }}</b></span>
                      <span>Eventos: <b>{{ sum.activityCount }}</b></span>
                      <span>Tempo total: <b>{{ formatDuration(sum.totalDurationMs) }}</b></span>
                      <span>Acertos: <b>{{ sum.passedCount }}</b></span>
                    </div>
                  </div>
                }
              </div>
            }

            <div class="section-title">HISTÓRICO DETALHADO DE AÇÕES</div>
            @if (data.activities.length === 0) {
              <div class="empty-state">
                Nenhum registro encontrado para o filtro selecionado. Jogue a Máquina 01 para gerar dados no banco H2.
              </div>
            } @else {
              <div class="table-wrap">
                <table class="activity-table">
                  <thead>
                    <tr>
                      <th>Jogador</th>
                      <th>Fase</th>
                      <th>Etapa</th>
                      <th>Ação</th>
                      <th>Tempo</th>
                      <th>Resultado</th>
                      <th>Pontos</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (item of data.activities; track item.id) {
                      <tr>
                        <td class="bold">{{ item.playerName }}</td>
                        <td>{{ item.phaseCode }}</td>
                        <td>{{ stageLabel(item.stage) }}</td>
                        <td class="mono">{{ item.actionType }}</td>
                        <td class="mono">{{ formatDuration(item.durationMs) }}</td>
                        <td>
                          <span class="badge" [class.ok]="item.passed" [class.warn]="!item.passed">
                            {{ item.passed ? 'CONCLUÍDO' : 'TENTATIVA' }}
                          </span>
                        </td>
                        <td class="mono">+{{ item.pointsAwarded }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
            } @else {
              <div class="empty-state">Consultando banco H2...</div>
            }
          }
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .report-backdrop {
        position: absolute;
        inset: 0;
        z-index: 45;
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

      .report-window {
        width: min(1020px, 100%);
        max-height: 92vh;
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        background: rgba(15, 22, 30, 0.98);
        border: 1px solid rgba(56, 229, 140, 0.44);
        box-shadow: 0 28px 76px rgba(0, 0, 0, 0.8);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .report-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 14px;
        padding: 16px 24px;
        background: rgba(10, 14, 18, 0.9);
        border-bottom: 1px solid var(--ce-border);
      }

      .report-brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .eyebrow {
        display: block;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-phosphor);
        margin-bottom: 3px;
      }

      .report-header h2 {
        margin: 0;
        font-size: 20px;
        color: var(--ce-text-primary);
      }

      .header-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
      }

      .phase-filter {
        max-width: 100%;
        padding: 8px 12px;
        background: #080c10;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 13px;
      }

      .btn-refresh,
      .btn-close {
        padding: 8px 14px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-size: 12px;
      }

      .btn-refresh:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .report-body {
        padding: 20px 24px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .offline-box {
        padding: 20px;
        background: rgba(232, 168, 73, 0.1);
        border: 1px solid rgba(232, 168, 73, 0.5);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .offline-box strong {
        color: var(--ce-amber);
        font-family: var(--ce-font-mono);
      }

      .offline-box p {
        margin: 0;
        font-size: 14px;
        color: var(--ce-text-secondary);
      }

      .offline-box code {
        display: inline-block;
        padding: 8px 12px;
        background: #080c10;
        border: 1px solid var(--ce-border);
        font-family: var(--ce-font-mono);
        color: var(--ce-phosphor);
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }

      .kpi-card {
        padding: 12px 14px;
        background: rgba(10, 14, 18, 0.8);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .kpi-label {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        color: var(--ce-text-secondary);
      }

      .kpi-val {
        font-family: var(--ce-font-mono);
        font-size: 22px;
        color: var(--ce-phosphor);
      }

      .section-title {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
      }

      .summary-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 10px;
      }

      .summary-card {
        padding: 12px 14px;
        background: rgba(10, 14, 18, 0.76);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .sum-code {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        color: var(--ce-phosphor);
      }

      .sum-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        font-size: 12px;
        color: var(--ce-text-secondary);
      }

      .sum-meta b {
        color: var(--ce-text-primary);
      }

      .table-wrap {
        overflow-x: auto;
        border: 1px solid var(--ce-border);
      }

      .activity-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }

      .activity-table th,
      .activity-table td {
        padding: 9px 12px;
        text-align: left;
        border-bottom: 1px solid var(--ce-border);
      }

      .activity-table th {
        background: rgba(10, 14, 18, 0.9);
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .bold {
        font-weight: 700;
        color: var(--ce-text-primary);
      }

      .mono {
        font-family: var(--ce-font-mono);
        font-size: 12px;
      }

      .badge {
        padding: 3px 8px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
      }

      .badge.ok {
        background: rgba(56, 229, 140, 0.2);
        color: var(--ce-phosphor);
      }

      .badge.warn {
        background: rgba(232, 168, 73, 0.2);
        color: var(--ce-amber);
      }

      .empty-state {
        padding: 20px;
        text-align: center;
        color: var(--ce-text-secondary);
        border: 1px dashed var(--ce-border);
      }

      @media (max-width: 720px) {
        .report-header, .report-body { padding: 12px 14px; }
        .report-header h2 { font-size: 17px; }
        .header-actions { width: 100%; }
        .phase-filter { flex: 1 1 100%; min-height: 44px; font-size: 16px; }
        .btn-refresh, .btn-close { flex: 1 1 120px; min-height: 44px; text-align: center; }
        .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .activity-table th, .activity-table td { white-space: nowrap; padding: 8px 10px; font-size: 12px; }
      }
    `,
  ],
})
export class AnalyticsReportModalComponent implements OnInit {
  private readonly api = inject(AnalyticsApiService);

  @Output() readonly close = new EventEmitter<void>();

  readonly machines = MACHINES_DATA;
  readonly selectedPhase = signal<string>('ALL');
  readonly loading = signal<boolean>(false);
  readonly offlineError = signal<boolean>(false);
  readonly report = signal<ApiAnalyticsReport | null>(null);

  ngOnInit(): void {
    void this.loadReport();
  }

  onPhaseFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    this.selectedPhase.set(target?.value ?? 'ALL');
    void this.loadReport();
  }

  async loadReport(): Promise<void> {
    this.loading.set(true);
    const data = await this.api.fetchReport(this.selectedPhase());
    this.loading.set(false);
    if (!data) {
      this.offlineError.set(true);
      this.report.set(null);
      return;
    }
    this.offlineError.set(false);
    this.report.set(data);
  }

  formatDuration(ms: number): string {
    if (ms < 1000) {
      return `${ms} ms`;
    }
    const seconds = ms / 1000;
    if (seconds < 60) {
      return `${seconds.toFixed(1)} s`;
    }
    const mins = Math.floor(seconds / 60);
    const rem = Math.round(seconds % 60);
    return `${mins}m ${rem}s`;
  }

  stageLabel(stage: string): string {
    switch (stage) {
      case 'briefing':
        return 'Briefing';
      case 'attack':
        return 'Minijogo 1 (Ataque)';
      case 'defense':
        return 'Minijogo 2 (Defesa)';
      case 'brazil':
        return 'Bônus Brasil';
      case 'phase_complete':
        return 'Fase Estabilizada';
      default:
        return stage;
    }
  }
}
