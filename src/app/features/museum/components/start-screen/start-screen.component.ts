import { Component, EventEmitter, Input, Output } from '@angular/core';
import { EraDefinition } from '../../../../../game/data/era.models';

@Component({
  selector: 'app-start-screen',
  standalone: true,
  template: `
    <section class="start-overlay" role="dialog" aria-modal="true" aria-label="Tela inicial CYBER ERA" data-testid="start-screen">
      <div class="start-card">
        <div class="eyebrow">
          <span class="pulse-dot"></span>
          <span>MUSEU DIGITAL INTERATIVO · SEGURANÇA DA COMPUTAÇÃO</span>
        </div>

        <h1 class="brand-title">CYBER ERA</h1>
        <p class="brand-subtitle">
          Uma jornada interativa pela evolução histórica da cibersegurança no Brasil e no mundo.
        </p>

        <div class="era-preview">
          <div class="era-badge">{{ era.code }} · {{ era.period }}</div>
          <h2 class="era-name">{{ era.title }}</h2>
          <p class="era-desc">{{ era.summary }}</p>
        </div>

        <div class="actions-row">
          <button
            type="button"
            class="btn-primary"
            [disabled]="!ready"
            (click)="start.emit()"
            data-testid="start-journey-btn"
          >
            {{ ready ? 'Iniciar Jornada' : 'Carregando Galeria...' }}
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

        <div class="controls-strip" aria-label="Controles do teclado">
          <span><kbd>A</kbd> <kbd>D</kbd> ou <kbd>←</kbd> <kbd>→</kbd> Caminhar</span>
          <span><kbd>E</kbd> Examinar Exposição</span>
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
        padding: 32px;
        background: radial-gradient(
          circle at 50% 42%,
          rgba(14, 24, 32, 0.72) 0%,
          rgba(8, 12, 16, 0.92) 78%
        );
        backdrop-filter: blur(5px);
      }

      .start-card {
        width: min(740px, 100%);
        padding: 40px 44px;
        background: rgba(16, 23, 30, 0.94);
        border: 1px solid rgba(56, 229, 140, 0.32);
        box-shadow:
          0 24px 72px rgba(0, 0, 0, 0.65),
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
        margin-bottom: 14px;
      }

      .pulse-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ce-phosphor);
        box-shadow: 0 0 10px var(--ce-phosphor);
      }

      .brand-title {
        margin: 0;
        font-size: clamp(40px, 5.2vw, 60px);
        line-height: 1.02;
        letter-spacing: 0.12em;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .brand-subtitle {
        margin: 12px 0 26px;
        font-size: 17px;
        line-height: 1.5;
        color: var(--ce-text-secondary);
        max-width: 58ch;
      }

      .era-preview {
        padding: 18px 20px;
        background: rgba(10, 14, 18, 0.72);
        border-left: 3px solid var(--ce-amber);
        margin-bottom: 28px;
      }

      .era-badge {
        font-family: var(--ce-font-mono);
        font-size: 12px;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
        margin-bottom: 6px;
      }

      .era-name {
        margin: 0 0 6px;
        font-size: 20px;
        font-weight: 700;
        color: var(--ce-text-primary);
      }

      .era-desc {
        margin: 0;
        font-size: 14px;
        line-height: 1.55;
        color: var(--ce-text-secondary);
      }

      .actions-row {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        margin-bottom: 26px;
      }

      .btn-primary {
        padding: 14px 30px;
        border: 1px solid var(--ce-phosphor);
        background: var(--ce-phosphor);
        color: #081014;
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        transition: transform 0.14s ease, filter 0.14s ease;
      }

      .btn-primary:hover:not(:disabled) {
        filter: brightness(1.08);
        transform: translateY(-1px);
      }

      .btn-primary:disabled {
        opacity: 0.55;
        cursor: wait;
      }

      .btn-ghost {
        padding: 14px 20px;
        border: 1px solid var(--ce-border);
        background: rgba(255, 255, 255, 0.03);
        color: var(--ce-text-primary);
        font-size: 14px;
        font-weight: 600;
        transition: border-color 0.14s ease, background 0.14s ease;
      }

      .btn-ghost:hover {
        border-color: rgba(237, 242, 244, 0.48);
        background: rgba(255, 255, 255, 0.07);
      }

      .controls-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 20px;
        padding-top: 18px;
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
export class StartScreenComponent {
  @Input({ required: true }) era!: EraDefinition;
  @Input() ready = false;
  @Input() isFullscreen = false;

  @Output() readonly start = new EventEmitter<void>();
  @Output() readonly toggleFullscreen = new EventEmitter<void>();
}
