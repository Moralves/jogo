import { Component, EventEmitter, Input, Output } from '@angular/core';
import { EraDefinition, ExhibitDefinition } from '../../../../../game/data/era.models';

@Component({
  selector: 'app-museum-hud',
  standalone: true,
  template: `
    <header class="hud-top" data-testid="museum-hud">
      <div class="era-identity">
        <span class="era-code">{{ era.code }}</span>
        <span class="divider"></span>
        <div class="era-titles">
          <strong class="era-title">{{ era.title }}</strong>
          <span class="era-period">{{ era.period }}</span>
        </div>
      </div>

      <div class="hud-right">
        <div class="progress-box" data-testid="progress-indicator" aria-label="Progresso das exposições">
          <div class="progress-meta">
            <span class="progress-label">EXPOSIÇÕES</span>
            <strong class="progress-count" data-testid="progress-count">
              {{ visitedIds.length }} / {{ era.exhibits.length }}
            </strong>
          </div>
          <div class="progress-dots">
            @for (item of era.exhibits; track item.id) {
              <span
                class="step-pill"
                [class.visited]="visitedIds.includes(item.id)"
                [title]="item.year + ' — ' + item.title"
              ></span>
            }
          </div>
        </div>

        <button
          type="button"
          class="hud-btn"
          (click)="restart.emit()"
          title="Reiniciar Era 01"
          data-testid="hud-restart-btn"
        >
          Reiniciar
        </button>

        <button
          type="button"
          class="hud-btn"
          (click)="toggleFullscreen.emit()"
          title="Alternar Tela Cheia"
          data-testid="hud-fullscreen-btn"
        >
          {{ isFullscreen ? 'Janela' : 'Tela Cheia' }}
        </button>
      </div>
    </header>

    <footer class="hud-bottom">
      <div class="controls-hint">
        <span><kbd>A</kbd><kbd>D</kbd> ou <kbd>←</kbd><kbd>→</kbd> Mover</span>
        <span><kbd>E</kbd> Interagir</span>
        <span><kbd>ESC</kbd> Menu</span>
      </div>

      @if (nearbyExhibit) {
        <button
          type="button"
          class="nearby-action"
          (click)="interact.emit()"
          data-testid="hud-interact-btn"
        >
          <span class="nearby-key">E</span>
          <span class="nearby-label">
            Examinar {{ nearbyExhibit.year }} · {{ nearbyExhibit.origin }}
          </span>
        </button>
      } @else {
        <div class="exploration-tip">
          Caminhe pela galeria para explorar os três marcos históricos
        </div>
      }
    </footer>
  `,
  styles: [
    `
      .hud-top {
        position: absolute;
        top: 16px;
        left: 20px;
        right: 20px;
        z-index: 15;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        pointer-events: none;
      }

      .era-identity,
      .hud-right {
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .era-identity {
        padding: 10px 16px;
        background: rgba(12, 18, 24, 0.86);
        border: 1px solid var(--ce-border);
        backdrop-filter: blur(6px);
      }

      .era-code {
        font-family: var(--ce-font-mono);
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.1em;
        color: var(--ce-phosphor);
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
        font-size: 14px;
        font-weight: 700;
        letter-spacing: 0.03em;
        color: var(--ce-text-primary);
      }

      .era-period {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-amber);
      }

      .progress-box {
        padding: 8px 14px;
        background: rgba(12, 18, 24, 0.86);
        border: 1px solid var(--ce-border);
        backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .progress-meta {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }

      .progress-label {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.1em;
        color: var(--ce-text-secondary);
      }

      .progress-count {
        font-family: var(--ce-font-mono);
        font-size: 14px;
        color: var(--ce-phosphor);
      }

      .progress-dots {
        display: flex;
        gap: 6px;
      }

      .step-pill {
        width: 22px;
        height: 6px;
        background: rgba(154, 170, 184, 0.25);
        border: 1px solid rgba(154, 170, 184, 0.35);
        transition: background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
      }

      .step-pill.visited {
        background: var(--ce-phosphor);
        border-color: var(--ce-phosphor);
        box-shadow: 0 0 8px rgba(56, 229, 140, 0.55);
      }

      .hud-btn {
        padding: 9px 14px;
        background: rgba(12, 18, 24, 0.86);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.04em;
        backdrop-filter: blur(6px);
        transition: border-color 0.15s ease, color 0.15s ease;
      }

      .hud-btn:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .hud-bottom {
        position: absolute;
        left: 20px;
        right: 20px;
        bottom: 16px;
        z-index: 15;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        pointer-events: none;
      }

      .controls-hint,
      .exploration-tip {
        padding: 8px 14px;
        background: rgba(10, 14, 18, 0.82);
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

      .nearby-action {
        pointer-events: auto;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        padding: 9px 16px;
        background: rgba(12, 22, 20, 0.94);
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
    `,
  ],
})
export class MuseumHudComponent {
  @Input({ required: true }) era!: EraDefinition;
  @Input() visitedIds: readonly string[] = [];
  @Input() nearbyExhibit: ExhibitDefinition | null = null;
  @Input() isFullscreen = false;

  @Output() readonly interact = new EventEmitter<void>();
  @Output() readonly restart = new EventEmitter<void>();
  @Output() readonly toggleFullscreen = new EventEmitter<void>();
}
