import { Component, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { DeviceCapabilitiesService } from '../../../../core/services/device-capabilities.service';
import { CharacterDefinition } from '../../../../domain/models/character.models';
import {
  AnalystProfile,
  MachineDefinition,
  MachineHubSyncState,
  MachineId,
} from '../../../../domain/models/machine.models';
import { EraDefinition, ExhibitDefinition } from '../../../../../game/data/era.models';
import { AudioControlComponent } from '../audio-control/audio-control.component';
import { SentinelLogoComponent } from '../sentinel-logo/sentinel-logo.component';

@Component({
  selector: 'app-museum-hud',
  standalone: true,
  imports: [SentinelLogoComponent, AudioControlComponent],
  template: `
    <header class="hud-top" data-testid="museum-hud">
      <div class="era-identity">
        <button
          type="button"
          class="brand-mark-btn"
          (click)="openProfile.emit()"
          title="Operação Sentinela — Menu Principal (ESC)"
          data-testid="hud-brand-logo-btn"
        >
          <app-sentinel-logo [size]="30" variant="hud" />
        </button>
        <span class="divider"></span>
        <button
          type="button"
          class="profile-trigger"
          (click)="openProfile.emit()"
          title="Alterar personagem ou nome (ESC)"
          data-testid="hud-profile-btn"
        >
          <span class="hud-avatar-wrap">
            <img
              class="hud-avatar"
              [src]="character.portraitPath"
              [alt]="character.portraitAlt"
              width="34"
              height="34"
              data-testid="hud-character-avatar"
            />
          </span>
          <span class="analyst-tag">
            <span class="era-code" data-testid="hud-analyst-name">{{ analyst.nickname }}</span>
            <span class="character-sub" data-testid="hud-character-role">{{ character.roleLabel }}</span>
          </span>
        </button>
        <span class="divider"></span>
        <div class="era-titles">
          <strong class="era-title">Sala das 5 Máquinas</strong>
          <span class="era-period">{{ score }} PTS</span>
        </div>
      </div>

      <div class="mobile-top-controls">
        <span class="mobile-progress-chip" aria-label="Progresso das máquinas">
          {{ stabilizedCount }}/{{ machines.length }}
        </span>
        <button
          type="button"
          class="mobile-menu-toggle"
          [class.open]="menuOpen()"
          [attr.aria-expanded]="menuOpen()"
          aria-label="Abrir menu do museu"
          (click)="toggleMobileMenu()"
          data-testid="hud-mobile-menu-btn"
        >
          {{ menuOpen() ? '✕ Fechar' : '☰ Menu' }}
        </button>
      </div>

      <div class="hud-right" [class.mobile-open]="menuOpen()">
        <div class="progress-box" data-testid="progress-indicator" aria-label="Status das 5 Máquinas">
          <div class="progress-meta">
            <span class="progress-label">MÁQUINAS</span>
            <strong class="progress-count" data-testid="progress-count">
              {{ stabilizedCount }} / {{ machines.length }}
            </strong>
          </div>
          <div class="progress-dots">
            @for (item of hubStates; track item.machineId; let i = $index) {
              <button
                type="button"
                class="machine-pill"
                [class.critical]="!item.locked && item.status === 'CRITICAL'"
                [class.partial]="!item.locked && item.status === 'PARTIAL'"
                [class.stabilized]="item.status === 'STABILIZED'"
                [class.locked]="item.locked"
                [class.clickable]="freeMode"
                [disabled]="!freeMode"
                (click)="onMachinePillClick(item.machineId)"
                [title]="
                  freeMode
                    ? 'Ir para Máquina 0' + (i + 1) + ' — ' + statusText(item) + ' (Modo Livre)'
                    : 'Máquina 0' + (i + 1) + ' — ' + statusText(item)
                "
                [attr.data-testid]="'hud-machine-pill-' + (i + 1)"
              >
                M{{ i + 1 }}
              </button>
            }
          </div>
        </div>

        <button
          type="button"
          class="hud-btn skills-btn"
          [class.has-points]="availableKnowledgePoints >= 100"
          (click)="onMenuAction(openSkillLab)"
          title="Abrir Loja de Habilidades (L)"
          data-testid="hud-skills-btn"
        >
          @if (availableKnowledgePoints >= 100) {
            <span class="shop-dot" aria-hidden="true"></span>
          }
          Loja ({{ unlockedSkillsCount }}/{{ totalSkillsCount }}) · {{ availableKnowledgePoints }} PTS
        </button>

        <button
          type="button"
          class="hud-btn"
          [class.active]="freeMode"
          (click)="onMenuAction(toggleFreeMode)"
          title="Alternar Modo Livre"
          data-testid="hud-freemode-btn"
        >
          {{ freeMode ? 'Livre: ON' : 'Modo Livre' }}
        </button>

        <button
          type="button"
          class="hud-btn"
          (click)="onMenuAction(openApiReport)"
          title="Relatório API (H2)"
          data-testid="hud-api-report-btn"
        >
          API
        </button>

        <button
          type="button"
          class="hud-btn"
          (click)="onMenuAction(openReport)"
          title="Auditoria da Sessão"
          data-testid="hud-report-btn"
        >
          Auditoria
        </button>

        <button
          type="button"
          class="hud-btn"
          (click)="onMenuAction(restart)"
          title="Reiniciar"
          data-testid="hud-restart-btn"
        >
          Reiniciar
        </button>

        <app-audio-control [compact]="true" />

        @if (device.supportsFullscreen()) {
          <button
            type="button"
            class="hud-btn"
            (click)="onMenuAction(toggleFullscreen)"
            title="Alternar Tela Cheia"
            data-testid="hud-fullscreen-btn"
          >
            {{ isFullscreen ? 'Janela' : 'Tela Cheia' }}
          </button>
        }
      </div>
    </header>

    @if (lockedNotice) {
      <div class="locked-toast" role="status" data-testid="locked-notice-toast">
        {{ lockedNotice }}
      </div>
    }

    <footer class="hud-bottom" [class.touch-active]="device.isTouchMode()">
      @if (!device.isTouchMode()) {
        <div class="controls-hint">
          <span><kbd>A</kbd><kbd>D</kbd> Mover</span>
          <span><kbd>Espaço</kbd> Pular</span>
          <span><kbd>Shift</kbd> Dash</span>
          <span><kbd>E</kbd> Máquina</span>
          <span><kbd>L</kbd> Loja</span>
        </div>
      }

      <div class="bottom-actions">
        <button
          type="button"
          class="lobby-shop-cta"
          [class.has-points]="availableKnowledgePoints >= 100"
          (click)="openSkillLab.emit()"
          data-testid="lobby-shop-btn"
        >
          @if (!device.isTouchMode()) {
            <span class="shop-key">L</span>
          }
          <span class="shop-copy">
            <strong>Loja de Habilidades</strong>
            <span class="shop-pts">{{ availableKnowledgePoints }} PTS</span>
          </span>
        </button>

        @if (nearbyExhibit) {
          <button
            type="button"
            class="nearby-action"
            (click)="interact.emit()"
            data-testid="hud-interact-btn"
          >
            @if (!device.isTouchMode()) {
              <span class="nearby-key">E</span>
            }
            <span class="nearby-label">
              Acessar {{ nearbyExhibit.year }}
            </span>
          </button>
        }
      </div>
    </footer>
  `,
  styles: [
    `
      .hud-top {
        position: absolute;
        top: max(14px, var(--ce-safe-top));
        left: max(16px, var(--ce-safe-left));
        right: max(16px, var(--ce-safe-right));
        z-index: 15;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        pointer-events: none;
      }

      .mobile-top-controls {
        display: none;
        pointer-events: auto;
        align-items: center;
        gap: 6px;
      }

      .mobile-progress-chip {
        padding: 6px 9px;
        background: rgba(12, 18, 24, 0.92);
        border: 1px solid rgba(56, 229, 140, 0.45);
        color: var(--ce-phosphor);
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 800;
        white-space: nowrap;
      }

      .mobile-menu-toggle {
        min-height: 40px;
        padding: 8px 12px;
        background: rgba(12, 18, 24, 0.94);
        border: 1px solid rgba(56, 229, 140, 0.6);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
      }

      .mobile-menu-toggle.open {
        border-color: var(--ce-amber);
        color: var(--ce-amber);
      }

      .era-identity,
      .hud-right {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      .era-identity {
        padding: 4px 10px 4px 6px;
        background: rgba(12, 18, 24, 0.88);
        border: 1px solid var(--ce-border);
        backdrop-filter: blur(6px);
      }

      .brand-mark-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px;
        background: transparent;
        border: 1px solid transparent;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease;
      }

      .brand-mark-btn:hover {
        border-color: rgba(232, 168, 73, 0.55);
        background: rgba(232, 168, 73, 0.08);
      }

      .profile-trigger {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 2px 6px 2px 2px;
        background: transparent;
        border: 1px solid transparent;
        text-align: left;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease;
      }

      .profile-trigger:hover {
        border-color: rgba(56, 229, 140, 0.45);
        background: rgba(56, 229, 140, 0.08);
      }

      .hud-avatar-wrap {
        display: block;
        width: 30px;
        height: 30px;
        flex-shrink: 0;
        border: 1px solid rgba(56, 229, 140, 0.55);
        background: #090e14;
        overflow: hidden;
      }

      .hud-avatar {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        image-rendering: pixelated;
      }

      .analyst-tag {
        display: flex;
        flex-direction: column;
        gap: 1px;
      }

      .character-sub {
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ce-text-secondary);
        white-space: nowrap;
      }

      .era-code {
        font-family: var(--ce-font-mono);
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: var(--ce-phosphor);
        white-space: nowrap;
        max-width: 132px;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .divider {
        width: 1px;
        height: 24px;
        background: var(--ce-border);
      }

      .era-titles {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .era-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--ce-text-primary);
        white-space: nowrap;
      }

      .era-period {
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        color: var(--ce-amber);
        white-space: nowrap;
      }

      .progress-box {
        padding: 6px 9px;
        background: rgba(12, 18, 24, 0.88);
        border: 1px solid var(--ce-border);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        gap: 8px;
        white-space: nowrap;
      }

      .progress-meta {
        display: flex;
        align-items: baseline;
        gap: 5px;
        white-space: nowrap;
      }

      .progress-label {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        letter-spacing: 0.1em;
        color: var(--ce-text-secondary);
      }

      .progress-count {
        font-family: var(--ce-font-mono);
        font-size: 13px;
        color: var(--ce-phosphor);
      }

      .progress-dots {
        display: flex;
        gap: 5px;
      }

      .machine-pill {
        padding: 2px 6px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-secondary);
        cursor: default;
      }

      .machine-pill.clickable {
        cursor: pointer;
      }

      .machine-pill.clickable:hover {
        border-color: var(--ce-phosphor);
        box-shadow: 0 0 8px rgba(56, 229, 140, 0.35);
      }

      .machine-pill.critical {
        border-color: var(--ce-alert);
        background: rgba(224, 90, 79, 0.2);
        color: #ff9c94;
      }

      .machine-pill.partial {
        border-color: var(--ce-amber);
        background: rgba(232, 168, 73, 0.22);
        color: var(--ce-amber);
      }

      .machine-pill.stabilized {
        border-color: var(--ce-phosphor);
        background: var(--ce-phosphor);
        color: #081014;
      }

      .machine-pill.locked {
        opacity: 0.45;
      }

      .hud-btn {
        padding: 7px 9px;
        background: rgba(12, 18, 24, 0.88);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 11px;
        font-weight: 600;
        white-space: nowrap;
        backdrop-filter: blur(6px);
      }

      .hud-btn:hover,
      .hud-btn.active {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .hud-btn.skills-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border-color: rgba(232, 168, 73, 0.65);
        color: var(--ce-amber);
        font-weight: 700;
      }

      .hud-btn.skills-btn.has-points {
        border-color: var(--ce-amber);
        background: rgba(34, 26, 12, 0.94);
        box-shadow: 0 0 14px rgba(232, 168, 73, 0.28);
      }

      .shop-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--ce-phosphor);
        box-shadow: 0 0 8px var(--ce-phosphor);
      }

      .hud-btn.skills-btn:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .locked-toast {
        position: absolute;
        top: 76px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 18;
        padding: 10px 18px;
        background: rgba(24, 18, 12, 0.94);
        border: 1px solid var(--ce-amber);
        color: var(--ce-amber);
        font-family: var(--ce-font-mono);
        font-size: 12px;
      }

      .hud-bottom {
        position: absolute;
        left: max(20px, var(--ce-safe-left));
        right: max(20px, var(--ce-safe-right));
        bottom: max(16px, var(--ce-safe-bottom));
        z-index: 15;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        pointer-events: none;
      }

      .controls-hint {
        padding: 8px 14px;
        background: rgba(10, 14, 18, 0.84);
        border: 1px solid var(--ce-border);
        font-size: 12px;
        color: var(--ce-text-secondary);
        display: flex;
        align-items: center;
        gap: 14px;
      }

      kbd {
        display: inline-block;
        padding: 1px 6px;
        margin-right: 3px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 700;
        color: var(--ce-text-primary);
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.22);
      }

      .bottom-actions {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 10px;
      }

      .lobby-shop-cta {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        padding: 8px 14px;
        background: rgba(22, 18, 12, 0.94);
        border: 1px solid rgba(232, 168, 73, 0.72);
        color: var(--ce-text-primary);
        font-size: 12.5px;
        cursor: pointer;
        transition: border-color 140ms ease, box-shadow 140ms ease, transform 120ms ease;
      }

      .lobby-shop-cta.has-points {
        border-color: var(--ce-amber);
        box-shadow: 0 0 18px rgba(232, 168, 73, 0.28);
      }

      .lobby-shop-cta:hover {
        border-color: var(--ce-phosphor);
        box-shadow: 0 0 20px rgba(56, 229, 140, 0.28);
        transform: translateY(-1px);
      }

      .shop-key {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        background: var(--ce-amber);
        color: #081014;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 800;
      }

      .shop-copy {
        display: inline-flex;
        align-items: baseline;
        gap: 8px;
      }

      .shop-copy strong {
        font-weight: 700;
        color: var(--ce-text-primary);
      }

      .shop-pts {
        font-family: var(--ce-font-mono);
        font-size: 11.5px;
        font-weight: 800;
        color: var(--ce-amber);
      }

      .nearby-action {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 9px 16px;
        background: rgba(12, 22, 20, 0.95);
        border: 1px solid var(--ce-phosphor);
        color: var(--ce-text-primary);
        font-size: 13px;
        font-weight: 700;
        box-shadow: 0 0 20px rgba(56, 229, 140, 0.22);
      }

      .nearby-key {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        background: var(--ce-phosphor);
        color: #081014;
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 800;
      }

      .hud-bottom.touch-active {
        bottom: max(92px, calc(var(--ce-safe-bottom) + 86px));
      }

      @media (max-width: 960px), (max-height: 520px) {
        .hud-top { top: max(8px, var(--ce-safe-top)); left: max(10px, var(--ce-safe-left)); right: max(10px, var(--ce-safe-right)); }
        .mobile-top-controls { display: inline-flex; }
        .era-identity { max-width: calc(100% - 148px); padding: 4px 8px 4px 5px; }
        .era-titles .era-title, .character-sub, .controls-hint, .lobby-shop-cta { display: none; }
        .hud-right {
          display: none; position: absolute; top: calc(100% + 8px); right: 0;
          width: min(300px, calc(100vw - 20px));
          max-height: calc(100dvh - 76px - var(--ce-safe-top) - var(--ce-safe-bottom));
          overflow-y: auto; padding: 10px; background: rgba(10, 16, 23, 0.97);
          border: 1px solid rgba(56, 229, 140, 0.45); box-shadow: 0 18px 48px rgba(0, 0, 0, 0.78);
          flex-direction: column; align-items: stretch; gap: 8px; z-index: 22;
        }
        .hud-right.mobile-open { display: flex; }
        .progress-box { flex-direction: column; align-items: stretch; gap: 6px; }
        .progress-meta { justify-content: space-between; }
        .progress-dots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
        .machine-pill { min-height: 36px; font-size: 11px; }
        .hud-btn { min-height: 44px; padding: 10px 12px; font-size: 12.5px; text-align: left; justify-content: flex-start; }
        .locked-toast { top: max(60px, calc(var(--ce-safe-top) + 52px)); max-width: calc(100% - 24px); text-align: center; font-size: 11px; padding: 8px 12px; }
        .hud-bottom { left: max(10px, var(--ce-safe-left)); right: max(10px, var(--ce-safe-right)); bottom: max(10px, var(--ce-safe-bottom)); justify-content: flex-end; }
        .nearby-action { min-height: 44px; padding: 10px 16px; }
      }
    `,
  ],
})
export class MuseumHudComponent {
  readonly device = inject(DeviceCapabilitiesService);
  readonly menuOpen = signal<boolean>(false);

  @Input({ required: true }) era!: EraDefinition;
  @Input({ required: true }) analyst!: AnalystProfile;
  @Input({ required: true }) character!: CharacterDefinition;
  @Input() machines: readonly MachineDefinition[] = [];
  @Input() hubStates: readonly MachineHubSyncState[] = [];
  @Input() score = 0;
  @Input() availableKnowledgePoints = 0;
  @Input() unlockedSkillsCount = 0;
  @Input() totalSkillsCount = 5;
  @Input() freeMode = false;
  @Input() lockedNotice: string | null = null;
  @Input() nearbyExhibit: ExhibitDefinition | null = null;
  @Input() isFullscreen = false;

  @Output() readonly interact = new EventEmitter<void>();
  @Output() readonly selectMachine = new EventEmitter<MachineId>();
  @Output() readonly restart = new EventEmitter<void>();
  @Output() readonly toggleFreeMode = new EventEmitter<void>();
  @Output() readonly openSkillLab = new EventEmitter<void>();
  @Output() readonly openReport = new EventEmitter<void>();
  @Output() readonly openApiReport = new EventEmitter<void>();
  @Output() readonly openProfile = new EventEmitter<void>();
  @Output() readonly toggleFullscreen = new EventEmitter<void>();

  get stabilizedCount(): number {
    return this.hubStates.filter((s) => s.status === 'STABILIZED').length;
  }

  toggleMobileMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  onMenuAction(emitter: EventEmitter<void>): void {
    this.menuOpen.set(false);
    emitter.emit();
  }

  onMachinePillClick(machineId: MachineId): void {
    if (this.freeMode) {
      this.menuOpen.set(false);
      this.selectMachine.emit(machineId);
    }
  }

  statusText(item: MachineHubSyncState): string {
    if (item.locked) {
      return 'BLOQUEADA';
    }
    if (item.status === 'STABILIZED') {
      return 'ESTABILIZADA';
    }
    if (item.status === 'PARTIAL') {
      return 'PARCIAL';
    }
    return 'CRÍTICO';
  }
}
