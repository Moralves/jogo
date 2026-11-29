import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import {
  MachineOneSuite,
  OtpStrategy,
} from '../../../../domain/entities/minigame.base';
import {
  FeedbackCardData,
  MachineDefinition,
  MachineId,
  MachineProgress,
  MachineStage,
  MachineStatus,
  MinigameEvaluationResult,
  MinigameKind,
} from '../../../../domain/models/machine.models';
import {
  computeLetterFrequencies,
  LetterFrequency,
  xorBinaryStrings,
} from '../../../../domain/pure/crypto.pure';
import { computeMachineStatus } from '../../../../domain/pure/scoring.pure';
import { FeedbackCardComponent } from '../feedback-card/feedback-card.component';

@Component({
  selector: 'app-machine-terminal-modal',
  standalone: true,
  imports: [FeedbackCardComponent],
  template: `
    <section
      class="terminal-backdrop"
      role="dialog"
      aria-modal="true"
      [attr.aria-label]="machine.code + ' — ' + machine.title"
      data-testid="machine-terminal-modal"
    >
      <div class="terminal-window">
        <!-- HEADER -->
        <header class="terminal-header">
          <div class="header-left">
            <span class="machine-code">{{ machine.code }} · {{ machine.period }}</span>
            <h2 class="machine-title">{{ machine.title }}</h2>
          </div>

          <div class="header-right">
            <span
              class="status-pill"
              [class.critical]="status === 'CRITICAL'"
              [class.partial]="status === 'PARTIAL'"
              [class.stabilized]="status === 'STABILIZED'"
              data-testid="terminal-status-badge"
            >
              {{ statusLabel }}
            </span>

            <button
              type="button"
              class="btn-close"
              (click)="close.emit()"
              data-testid="terminal-close-btn"
            >
              ESC · Sair
            </button>
          </div>
        </header>

        <!-- 4-STAGE JOURNEY STEPPER -->
        <nav class="stepper" aria-label="Etapas da máquina">
          <button
            type="button"
            class="step-tab"
            [class.active]="stage === 'briefing'"
            (click)="selectStage('briefing')"
            data-testid="stage-tab-briefing"
          >
            <span class="step-num">1</span>
            <span>Briefing</span>
          </button>

          <button
            type="button"
            class="step-tab"
            [class.active]="stage === 'attack'"
            [class.done]="progress.attackCompleted"
            [disabled]="!machine.implemented"
            (click)="selectStage('attack')"
            data-testid="stage-tab-attack"
          >
            <span class="step-num">2</span>
            <span>Minijogo 1 · Ataque</span>
          </button>

          <button
            type="button"
            class="step-tab"
            [class.active]="stage === 'defense'"
            [class.done]="progress.defenseCompleted"
            [disabled]="!machine.implemented || !progress.attackCompleted"
            (click)="selectStage('defense')"
            data-testid="stage-tab-defense"
          >
            <span class="step-num">3</span>
            <span>Minijogo 2 · Defesa</span>
          </button>

          <button
            type="button"
            class="step-tab"
            [class.active]="stage === 'brazil'"
            [class.done]="progress.brazilCompleted"
            [disabled]="!machine.implemented || !progress.defenseCompleted"
            (click)="selectStage('brazil')"
            data-testid="stage-tab-brazil"
          >
            <span class="step-num">4</span>
            <span>Bônus Brasil</span>
          </button>
        </nav>

        <!-- BODY -->
        <div class="terminal-body">
          @if (stage === 'briefing') {
            <div class="briefing-view" data-testid="stage-briefing-view">
              <div class="scenario-chip">CENÁRIO: {{ machine.visualScenario }}</div>
              <p class="lead-text">{{ machine.briefing }}</p>

              <div class="objective-card">
                <span class="card-eyebrow">OBJETIVO DA INTERVENÇÃO SOC</span>
                <p>{{ machine.objective }}</p>
              </div>

              <div class="stages-preview-grid">
                <div class="preview-card">
                  <span class="preview-tag attack">MINIJOGO 1 · ATAQUE</span>
                  <strong>{{ machine.attackTitle }}</strong>
                  <p>{{ machine.attackSummary }}</p>
                </div>
                <div class="preview-card">
                  <span class="preview-tag defense">MINIJOGO 2 · DEFESA</span>
                  <strong>{{ machine.defenseTitle }}</strong>
                  <p>{{ machine.defenseSummary }}</p>
                </div>
                <div class="preview-card">
                  <span class="preview-tag brazil">BÔNUS BRASIL</span>
                  <strong>{{ machine.brazilTitle }}</strong>
                  <p>{{ machine.brazilSummary }}</p>
                </div>
              </div>

              @if (machine.implemented) {
                <div class="stage-footer">
                  <button
                    type="button"
                    class="btn-primary"
                    (click)="selectStage('attack')"
                    data-testid="start-attack-btn"
                  >
                    Iniciar Minijogo 1: Anatomia do Ataque
                  </button>
                </div>
              } @else {
                <div class="roadmap-banner" data-testid="machine-preview-banner">
                  <strong>PRÓXIMO SPRINT · ROTEIRO APROVADO</strong>
                  <span>
                    A Máquina 01 (Antes de 1950) está 100% jogável nesta entrega. Os minijogos interativos da {{ machine.code }} seguem exatamente esta estrutura OO/polimórfica na próxima etapa.
                  </span>
                </div>
              }
            </div>
          }

          @if (machine.implemented && stage === 'attack') {
            <div class="minigame-view" data-testid="stage-attack-view">
              <div class="mg-header">
                <span class="mg-tag attack">{{ suite.attack.getMetadata().subtitle }}</span>
                <h3>{{ suite.attack.getMetadata().title }}</h3>
                <p>{{ suite.attack.getMetadata().instructions }}</p>
              </div>

              <div class="enigma-layout">
                <div class="cipher-panel">
                  <div class="cipher-block">
                    <span class="mono-label">MENSAGEM INTERCEPTADA (CIFRADA)</span>
                    <code class="cipher-text" data-testid="enigma-ciphertext">{{ suite.attack.ciphertext }}</code>
                  </div>

                  <div class="rotors-row">
                    @for (val of rotors; track $index) {
                      <div class="rotor-box">
                        <span class="rotor-label">ROTOR {{ $index + 1 }}</span>
                        <div class="rotor-controls">
                          <button
                            type="button"
                            class="rotor-btn"
                            (click)="adjustRotor($index, -1)"
                            [attr.data-testid]="'rotor-' + ($index + 1) + '-dec'"
                          >−</button>
                          <strong class="rotor-val" [attr.data-testid]="'rotor-' + ($index + 1) + '-val'">{{ val }}</strong>
                          <button
                            type="button"
                            class="rotor-btn"
                            (click)="adjustRotor($index, 1)"
                            [attr.data-testid]="'rotor-' + ($index + 1) + '-inc'"
                          >+</button>
                        </div>
                      </div>
                    }
                  </div>

                  <div class="cipher-block decoded-block">
                    <span class="mono-label">SAÍDA DECIFRADA EM TEMPO REAL</span>
                    <code class="decoded-text" data-testid="enigma-decoded">{{ decodedPreview }}</code>
                  </div>
                </div>

                <aside class="freq-panel">
                  <span class="mono-label">ANÁLISE DE FREQUÊNCIA (REF. PT: E ≈ 15%, A ≈ 14%)</span>
                  <div class="freq-bars">
                    @for (item of liveFrequencies; track item.letter) {
                      <div class="freq-row">
                        <span class="freq-letter" [class.highlight]="item.letter === 'E'">{{ item.letter }}</span>
                        <div class="freq-track">
                          <div class="freq-fill" [class.highlight]="item.letter === 'E'" [style.width.%]="item.percent * 2.8"></div>
                        </div>
                        <span class="freq-pct">{{ item.percent }}%</span>
                      </div>
                    }
                  </div>
                  <p class="hint-note">
                    Dica de criptoanálise: procure alinhar os rotores para que a letra <strong>E</strong> apareça no topo da frequência e revele palavras legíveis em português.
                  </p>
                </aside>
              </div>

              <div class="stage-footer">
                <button
                  type="button"
                  class="btn-primary"
                  (click)="submitAttack()"
                  data-testid="submit-attack-btn"
                >
                  Validar Quebra de Cifra
                </button>
              </div>
            </div>
          }

          @if (machine.implemented && stage === 'defense') {
            <div class="minigame-view" data-testid="stage-defense-view">
              <div class="mg-header">
                <span class="mg-tag defense">{{ suite.defense.getMetadata().subtitle }}</span>
                <h3>{{ suite.defense.getMetadata().title }}</h3>
                <p>{{ suite.defense.getMetadata().instructions }}</p>
              </div>

              <div class="otp-strategies">
                <button
                  type="button"
                  class="strategy-card"
                  [class.selected]="otpStrategy === 'reuse-short-key'"
                  (click)="selectOtpStrategy('reuse-short-key')"
                  data-testid="otp-strategy-reuse"
                >
                  <span class="strategy-badge warn">OPÇÃO A · CHAVE CURTA REUTILIZADA</span>
                  <strong>Reutilizar chave de 4 bits (1011)</strong>
                  <p>Mais fácil de distribuir, porém a chave se repete ao longo da mensagem e já foi usada antes.</p>
                </button>

                <button
                  type="button"
                  class="strategy-card"
                  [class.selected]="otpStrategy === 'random-one-time-key'"
                  (click)="selectOtpStrategy('random-one-time-key')"
                  data-testid="otp-strategy-random"
                >
                  <span class="strategy-badge ok">OPÇÃO B · ONE-TIME PAD (12 BITS)</span>
                  <strong>Aplicar chave aleatória única ({{ activeOtpKey }})</strong>
                  <p>Mesmo tamanho da ordem militar, gerada aleatoriamente e descartada após uma única transmissão.</p>
                </button>
              </div>

              <div class="xor-console">
                <div class="xor-row">
                  <span class="xor-label">ORDEM MILITAR (12 bits)</span>
                  <code class="xor-bits">{{ suite.defense.messageBits }}</code>
                </div>
                <div class="xor-row">
                  <span class="xor-label">CHAVE APLICADA (⊕ XOR)</span>
                  <code class="xor-bits accent">{{ expandedOtpKey }}</code>
                </div>
                <div class="xor-row result">
                  <span class="xor-label">MENSAGEM CIFRADA (SAÍDA)</span>
                  <code class="xor-bits" data-testid="otp-xor-output">{{ otpXorOutput }}</code>
                </div>
              </div>

              <div class="stage-footer">
                @if (otpStrategy === 'random-one-time-key') {
                  <button
                    type="button"
                    class="btn-ghost"
                    (click)="regenerateRandomOtpKey()"
                    data-testid="otp-regen-btn"
                  >
                    Gerar Nova Chave Aleatória
                  </button>
                }
                <button
                  type="button"
                  class="btn-primary"
                  (click)="submitDefense()"
                  data-testid="submit-defense-btn"
                >
                  Transmitir Ordem Cifrada
                </button>
              </div>
            </div>
          }

          @if (machine.implemented && stage === 'brazil') {
            <div class="minigame-view" data-testid="stage-brazil-view">
              <div class="mg-header">
                <span class="mg-tag brazil">{{ suite.brazilBonus.getMetadata().subtitle }}</span>
                <h3>{{ suite.brazilBonus.getMetadata().title }}</h3>
                <p>{{ suite.brazilBonus.getMetadata().instructions }}</p>
              </div>

              <div class="brazil-pairs">
                @for (pair of suite.brazilBonus.pairs; track pair.id) {
                  <div class="pair-row">
                    <div class="pair-prompt">{{ pair.prompt }}</div>
                    <select
                      class="pair-select"
                      [value]="brazilSelections[pair.id] || ''"
                      (change)="onBrazilSelect(pair.id, $event)"
                      [attr.data-testid]="'brazil-select-' + pair.id"
                    >
                      <option value="">Selecione a prática de segurança correspondente...</option>
                      @for (opt of suite.brazilBonus.options; track opt.id) {
                        <option [value]="opt.id">{{ opt.label }}</option>
                      }
                    </select>
                  </div>
                }
              </div>

              <div class="stage-footer">
                <button
                  type="button"
                  class="btn-primary"
                  (click)="submitBrazilBonus()"
                  data-testid="submit-brazil-btn"
                >
                  Validar Conexão Brasil
                </button>
              </div>
            </div>
          }
        </div>
      </div>

      @if (feedback) {
        <app-feedback-card
          [feedback]="feedback"
          (continueAction)="continueFeedback.emit()"
        />
      }
    </section>
  `,
  styles: [
    `
      .terminal-backdrop {
        position: absolute;
        inset: 0;
        z-index: 25;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        background: rgba(6, 10, 14, 0.8);
        backdrop-filter: blur(5px);
      }

      .terminal-window {
        width: min(940px, 100%);
        max-height: min(670px, 94vh);
        background: rgba(15, 22, 30, 0.98);
        border: 1px solid rgba(56, 229, 140, 0.36);
        box-shadow: 0 28px 78px rgba(0, 0, 0, 0.78);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .terminal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 18px 26px;
        background: rgba(10, 14, 18, 0.85);
        border-bottom: 1px solid var(--ce-border);
      }

      .machine-code {
        display: block;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
        margin-bottom: 3px;
      }

      .machine-title {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .header-right {
        display: flex;
        align-items: center;
        gap: 12px;
      }

      .status-pill {
        padding: 5px 12px;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.1em;
      }

      .status-pill.critical {
        background: rgba(224, 90, 79, 0.2);
        border: 1px solid var(--ce-alert);
        color: #ff9c94;
      }

      .status-pill.partial {
        background: rgba(232, 168, 73, 0.2);
        border: 1px solid var(--ce-amber);
        color: var(--ce-amber);
      }

      .status-pill.stabilized {
        background: rgba(56, 229, 140, 0.2);
        border: 1px solid var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .btn-close {
        padding: 8px 14px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-secondary);
        font-family: var(--ce-font-mono);
        font-size: 12px;
      }

      .btn-close:hover {
        border-color: var(--ce-text-primary);
        color: var(--ce-text-primary);
      }

      .stepper {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        background: rgba(10, 14, 18, 0.65);
        border-bottom: 1px solid var(--ce-border);
      }

      .step-tab {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 12px 10px;
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        color: var(--ce-text-secondary);
        font-size: 12px;
        font-weight: 700;
      }

      .step-tab.active {
        color: var(--ce-text-primary);
        background: rgba(56, 229, 140, 0.08);
        border-bottom-color: var(--ce-phosphor);
      }

      .step-tab.done .step-num {
        background: var(--ce-phosphor);
        color: #081014;
      }

      .step-tab:disabled {
        opacity: 0.42;
        cursor: not-allowed;
      }

      .step-num {
        width: 20px;
        height: 20px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        background: rgba(255, 255, 255, 0.1);
      }

      .terminal-body {
        padding: 24px 28px;
        overflow-y: auto;
        flex: 1;
      }

      .scenario-chip {
        display: inline-block;
        padding: 4px 10px;
        margin-bottom: 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--ce-border);
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .lead-text {
        margin: 0 0 18px;
        font-size: 16px;
        line-height: 1.6;
        color: var(--ce-text-primary);
      }

      .objective-card {
        padding: 14px 18px;
        background: rgba(10, 14, 18, 0.72);
        border-left: 3px solid var(--ce-phosphor);
        margin-bottom: 18px;
      }

      .card-eyebrow {
        display: block;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        letter-spacing: 0.1em;
        color: var(--ce-phosphor);
        margin-bottom: 6px;
      }

      .objective-card p {
        margin: 0;
        font-size: 14px;
        line-height: 1.5;
        color: var(--ce-text-secondary);
      }

      .stages-preview-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 20px;
      }

      .preview-card {
        padding: 14px;
        background: rgba(10, 14, 18, 0.7);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .preview-card strong {
        font-size: 13px;
        color: var(--ce-text-primary);
      }

      .preview-card p {
        margin: 0;
        font-size: 12px;
        line-height: 1.45;
        color: var(--ce-text-secondary);
      }

      .preview-tag,
      .mg-tag {
        display: inline-block;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.1em;
      }

      .preview-tag.attack,
      .mg-tag.attack {
        color: #ff9c94;
      }

      .preview-tag.defense,
      .mg-tag.defense {
        color: var(--ce-phosphor);
      }

      .preview-tag.brazil,
      .mg-tag.brazil {
        color: var(--ce-amber);
      }

      .roadmap-banner {
        padding: 14px 18px;
        background: rgba(232, 168, 73, 0.12);
        border: 1px solid rgba(232, 168, 73, 0.45);
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 13px;
        color: var(--ce-text-secondary);
      }

      .roadmap-banner strong {
        font-family: var(--ce-font-mono);
        font-size: 12px;
        color: var(--ce-amber);
      }

      .mg-header h3 {
        margin: 4px 0 6px;
        font-size: 20px;
        color: var(--ce-text-primary);
      }

      .mg-header p {
        margin: 0 0 18px;
        font-size: 14px;
        color: var(--ce-text-secondary);
      }

      .enigma-layout {
        display: grid;
        grid-template-columns: 1.35fr 1fr;
        gap: 18px;
        margin-bottom: 18px;
      }

      .cipher-panel,
      .freq-panel {
        padding: 16px;
        background: rgba(10, 14, 18, 0.76);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .mono-label {
        display: block;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        letter-spacing: 0.1em;
        color: var(--ce-text-secondary);
        margin-bottom: 6px;
      }

      .cipher-text,
      .decoded-text {
        display: block;
        padding: 10px 12px;
        background: #080c10;
        border: 1px solid var(--ce-border);
        font-family: var(--ce-font-mono);
        font-size: 18px;
        letter-spacing: 0.14em;
        color: var(--ce-amber);
      }

      .decoded-text {
        color: var(--ce-phosphor);
        border-color: rgba(56, 229, 140, 0.4);
      }

      .rotors-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
      }

      .rotor-box {
        padding: 10px;
        background: rgba(20, 28, 36, 0.9);
        border: 1px solid var(--ce-border);
        text-align: center;
      }

      .rotor-label {
        display: block;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        color: var(--ce-text-secondary);
        margin-bottom: 8px;
      }

      .rotor-controls {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }

      .rotor-btn {
        width: 30px;
        height: 30px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 16px;
        font-weight: 700;
      }

      .rotor-btn:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .rotor-val {
        font-family: var(--ce-font-mono);
        font-size: 18px;
        color: var(--ce-text-primary);
      }

      .freq-bars {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .freq-row {
        display: grid;
        grid-template-columns: 22px 1fr 38px;
        align-items: center;
        gap: 8px;
        font-family: var(--ce-font-mono);
        font-size: 12px;
      }

      .freq-letter.highlight {
        color: var(--ce-phosphor);
        font-weight: 800;
      }

      .freq-track {
        height: 8px;
        background: rgba(255, 255, 255, 0.08);
        overflow: hidden;
      }

      .freq-fill {
        height: 100%;
        background: var(--ce-amber);
        max-width: 100%;
      }

      .freq-fill.highlight {
        background: var(--ce-phosphor);
      }

      .hint-note {
        margin: 4px 0 0;
        font-size: 12px;
        line-height: 1.45;
        color: var(--ce-text-secondary);
      }

      .otp-strategies {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
        margin-bottom: 16px;
      }

      .strategy-card {
        text-align: left;
        padding: 16px;
        background: rgba(10, 14, 18, 0.78);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .strategy-card.selected {
        border-color: var(--ce-phosphor);
        background: rgba(56, 229, 140, 0.08);
      }

      .strategy-card p {
        margin: 0;
        font-size: 13px;
        color: var(--ce-text-secondary);
      }

      .strategy-badge {
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
      }

      .strategy-badge.warn {
        color: var(--ce-amber);
      }

      .strategy-badge.ok {
        color: var(--ce-phosphor);
      }

      .xor-console {
        padding: 16px 18px;
        background: #080c10;
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-bottom: 18px;
      }

      .xor-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      .xor-row.result {
        padding-top: 10px;
        border-top: 1px solid var(--ce-border);
      }

      .xor-label {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .xor-bits {
        font-family: var(--ce-font-mono);
        font-size: 17px;
        letter-spacing: 0.18em;
        color: var(--ce-text-primary);
      }

      .xor-bits.accent {
        color: var(--ce-amber);
      }

      .xor-row.result .xor-bits {
        color: var(--ce-phosphor);
        font-weight: 800;
      }

      .brazil-pairs {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 18px;
      }

      .pair-row {
        padding: 14px 16px;
        background: rgba(10, 14, 18, 0.78);
        border: 1px solid var(--ce-border);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      .pair-prompt {
        font-size: 14px;
        font-weight: 600;
        color: var(--ce-text-primary);
      }

      .pair-select {
        padding: 10px 12px;
        background: #080c10;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 13px;
      }

      .stage-footer {
        display: flex;
        justify-content: flex-end;
        gap: 12px;
      }

      .btn-primary {
        padding: 12px 24px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #081014;
        font-size: 13px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }

      .btn-ghost {
        padding: 12px 18px;
        background: transparent;
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-size: 13px;
        font-weight: 600;
      }

      @media (max-width: 780px) {
        .enigma-layout,
        .otp-strategies,
        .stages-preview-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class MachineTerminalModalComponent implements OnChanges {
  @Input({ required: true }) machine!: MachineDefinition;
  @Input({ required: true }) progress!: MachineProgress;
  @Input({ required: true }) stage: MachineStage = 'briefing';
  @Input() feedback: FeedbackCardData | null = null;

  @Output() readonly stageChange = new EventEmitter<MachineStage>();
  @Output() readonly evaluated = new EventEmitter<{
    readonly machineId: MachineId;
    readonly kind: MinigameKind;
    readonly result: MinigameEvaluationResult;
  }>();
  @Output() readonly continueFeedback = new EventEmitter<void>();
  @Output() readonly close = new EventEmitter<void>();

  readonly suite = new MachineOneSuite();

  rotors: [number, number, number] = [0, 0, 0];
  otpStrategy: OtpStrategy = 'reuse-short-key';
  randomOtpKey = this.suite.defense.recommendedRandomKey;
  brazilSelections: Record<string, string> = {};

  private stageStartedAt = Date.now();
  private attemptCountByKind: { attack: number; defense: number; brazil: number } = {
    attack: 0,
    defense: 0,
    brazil: 0,
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['stage'] || changes['machine']) {
      this.stageStartedAt = Date.now();
    }
    if (changes['machine']) {
      this.rotors = [0, 0, 0];
      this.otpStrategy = 'reuse-short-key';
      this.randomOtpKey = this.suite.defense.recommendedRandomKey;
      this.brazilSelections = {};
      this.attemptCountByKind = { attack: 0, defense: 0, brazil: 0 };
    }
  }

  get status(): MachineStatus {
    return computeMachineStatus(this.progress);
  }

  get statusLabel(): string {
    if (this.status === 'STABILIZED') {
      return 'ESTABILIZADA';
    }
    if (this.status === 'PARTIAL') {
      return 'PARCIAL';
    }
    return 'CRÍTICO';
  }

  get decodedPreview(): string {
    return this.suite.attack.previewDecryption(this.rotors);
  }

  get liveFrequencies(): readonly LetterFrequency[] {
    return computeLetterFrequencies(this.decodedPreview, 5);
  }

  get activeOtpKey(): string {
    return this.otpStrategy === 'random-one-time-key'
      ? this.randomOtpKey
      : this.suite.defense.shortReusedKey;
  }

  get expandedOtpKey(): string {
    const key = this.activeOtpKey;
    const len = this.suite.defense.messageBits.length;
    return key.repeat(Math.ceil(len / key.length)).slice(0, len);
  }

  get otpXorOutput(): string {
    return xorBinaryStrings(this.suite.defense.messageBits, this.activeOtpKey);
  }

  selectStage(next: MachineStage): void {
    this.stageStartedAt = Date.now();
    this.stageChange.emit(next);
  }

  adjustRotor(index: number, delta: number): void {
    const next: [number, number, number] = [...this.rotors];
    next[index] = (next[index] + delta + 26) % 26;
    this.rotors = next;
  }

  submitAttack(): void {
    this.attemptCountByKind.attack += 1;
    const elapsed = Math.max(500, Date.now() - this.stageStartedAt);
    const result = this.suite.attack.evaluate(
      { rotors: this.rotors },
      this.attemptCountByKind.attack,
      elapsed
    );
    this.evaluated.emit({ machineId: this.machine.id, kind: 'attack', result });
  }

  selectOtpStrategy(strategy: OtpStrategy): void {
    this.otpStrategy = strategy;
  }

  regenerateRandomOtpKey(): void {
    let bits = '';
    for (let i = 0; i < this.suite.defense.messageBits.length; i += 1) {
      bits += Math.random() >= 0.5 ? '1' : '0';
    }
    this.randomOtpKey = bits.includes('0') && bits.includes('1') ? bits : this.suite.defense.recommendedRandomKey;
  }

  submitDefense(): void {
    this.attemptCountByKind.defense += 1;
    const elapsed = Math.max(500, Date.now() - this.stageStartedAt);
    const reused = this.otpStrategy === 'reuse-short-key';
    const result = this.suite.defense.evaluate(
      {
        strategy: this.otpStrategy,
        keyBits: this.activeOtpKey,
        reusedKey: reused,
      },
      this.attemptCountByKind.defense,
      elapsed
    );
    this.evaluated.emit({ machineId: this.machine.id, kind: 'defense', result });
  }

  onBrazilSelect(pairId: string, event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    this.brazilSelections = {
      ...this.brazilSelections,
      [pairId]: target?.value ?? '',
    };
  }

  submitBrazilBonus(): void {
    this.attemptCountByKind.brazil += 1;
    const elapsed = Math.max(500, Date.now() - this.stageStartedAt);
    const result = this.suite.brazilBonus.evaluate(
      { selections: this.brazilSelections },
      this.attemptCountByKind.brazil,
      elapsed
    );
    this.evaluated.emit({ machineId: this.machine.id, kind: 'brazil', result });
  }
}
