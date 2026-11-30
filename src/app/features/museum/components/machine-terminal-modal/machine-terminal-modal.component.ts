import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import {
  ArenaPrototypeDefinition,
  ArenaPrototypeId,
  getPrototypesByMachine,
} from '../../../../domain/entities/arena-debrief';
import { MachineSuiteRegistry } from '../../../../domain/entities/machines-suites';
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
            <span class="dev-pill">DEV · 3 OPÇÕES DE JOGO</span>
            @if (freeMode) {
              <span class="freemode-pill" data-testid="terminal-freemode-badge">MODO LIVRE</span>
            }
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

        <!-- ORGANIZED 2-COLUMN WORKSPACE: OPTIONS LIST + EDUCATIONAL STUDY & TUTORIAL -->
        <div class="workspace-grid">
          <!-- LEFT SIDEBAR: PROTOTYPE SELECTOR FOR TEAM EVALUATION -->
          <aside class="options-sidebar" aria-label="Opções de minijogo da era">
            <div class="sidebar-head">
              <span class="sidebar-eyebrow">ESCOLHA UM PROTÓTIPO</span>
              <span class="sidebar-count">{{ testedCountInMachine }} / {{ machinePrototypes.length }} testados</span>
            </div>

            <div class="options-list">
              @for (proto of machinePrototypes; track proto.id) {
                <button
                  type="button"
                  class="option-item"
                  [class.active]="stage !== 'brazil' && activePrototype.id === proto.id"
                  (click)="onSelectPrototype(proto.id)"
                  [attr.data-testid]="'prototype-option-' + proto.id"
                >
                  <div class="option-top">
                    <span class="opt-badge" [class.primary]="proto.recommended">{{ proto.optionLabel }}</span>
                    @if (testedPrototypes[proto.id]; as testState) {
                      <span class="test-dot" [class.passed]="testState === 'passed'">
                        {{ testState === 'passed' ? 'VENCIDO' : 'TESTADO' }}
                      </span>
                    }
                  </div>
                  <strong class="opt-title">{{ proto.title }}</strong>
                  <span class="opt-genre">{{ proto.genreTag }}</span>
                </button>
              }
            </div>

            <div class="sidebar-divider"></div>

            <button
              type="button"
              class="option-item brazil-item"
              [class.active]="stage === 'brazil'"
              (click)="selectStage('brazil')"
              data-testid="stage-tab-brazil"
            >
              <div class="option-top">
                <span class="opt-badge brazil">CONEXÃO BRASIL</span>
                @if (progress.brazilCompleted) {
                  <span class="test-dot passed">CONCLUÍDO</span>
                }
              </div>
              <strong class="opt-title">{{ machine.brazilTitle }}</strong>
              <span class="opt-genre">Marco histórico nacional da era</span>
            </button>
          </aside>

          <!-- RIGHT PANEL: HISTORICAL STUDY + GAMEPLAY TUTORIAL + PLAY CTA -->
          <div #studyPanel class="study-panel">
            @if (stage !== 'brazil') {
              <article class="study-content" data-testid="stage-briefing-view">
                <div class="proto-hero">
                  <div class="hero-tags">
                    <span class="hero-tag genre">{{ activePrototype.genreTag }}</span>
                    <span class="hero-tag period">{{ machine.period }}</span>
                  </div>
                  <h3 class="proto-title">{{ activePrototype.title }}</h3>
                  <p class="proto-pitch">{{ activePrototype.shortPitch }}</p>
                </div>

                <!-- BLOCO 1: HORA DO ESTUDO (MOMENTO HISTÓRICO) -->
                <section class="study-block history">
                  <span class="block-eyebrow">1 · HORA DO ESTUDO — MOMENTO HISTÓRICO DA ERA</span>
                  <p>{{ activePrototype.historicalMoment }}</p>
                  <div class="source-strip">
                    <strong>Fonte:</strong> {{ activePrototype.reference.label }} — {{ activePrototype.reference.institution }}
                  </div>
                </section>

                <!-- BLOCO 2: CONEXÃO ENTRE A ERA E A MECÂNICA -->
                <section class="study-block connection">
                  <span class="block-eyebrow">2 · POR QUE ESTA MECÂNICA REPRESENTA A ERA</span>
                  <p>{{ activePrototype.whyItFitsEra }}</p>
                </section>

                <!-- BLOCO 3: TUTORIAL EDUCATIVO ANTES DE JOGAR -->
                <section class="tutorial-section">
                  <span class="block-eyebrow">3 · TUTORIAL DE JOGABILIDADE (LEIA ANTES DE JOGAR)</span>
                  <div class="rules-grid">
                    <div class="rule-card win">
                      <span class="rule-label">OBJETIVO (COMO VENCER)</span>
                      <p>{{ activePrototype.howToWin }}</p>
                    </div>
                    <div class="rule-card fail">
                      <span class="rule-label">ATENÇÃO (CONDIÇÃO DE DERROTA)</span>
                      <p>{{ activePrototype.howToFail }}</p>
                    </div>
                  </div>
                  <div class="controls-bar">
                    <span class="ctrl-label">CONTROLES:</span>
                    <code>{{ activePrototype.controls }} · R Reiniciar · ESC Voltar</code>
                  </div>
                </section>

                <!-- BOTÃO DE INÍCIO AO FINAL DO TUTORIAL EDUCATIVO -->
                <footer class="study-footer">
                  <span class="footer-note">
                    Mesmo personagem &amp; estética do museu · Rodada rápida em Phaser 2D
                  </span>
                  <button
                    type="button"
                    class="btn-play"
                    (click)="launchArena.emit(activePrototype.id)"
                    data-testid="launch-arena-btn"
                  >
                    Jogar Este Minijogo (Arena 2D)
                  </button>
                </footer>
              </article>
            } @else {
              <div class="brazil-content" data-testid="stage-brazil-view">
                <div class="proto-hero">
                  <span class="hero-tag brazil">{{ activeBrazilChallenge.getMetadata().subtitle }}</span>
                  <h3 class="proto-title">{{ activeBrazilChallenge.getMetadata().title }}</h3>
                  <p class="proto-pitch">{{ activeBrazilChallenge.getMetadata().instructions }}</p>
                </div>

                <div class="brazil-pairs">
                  @for (pair of activeBrazilChallenge.pairs; track pair.id) {
                    <div class="pair-row">
                      <div class="pair-prompt">{{ pair.prompt }}</div>
                      <select
                        class="pair-select"
                        [value]="brazilSelections[pair.id] || ''"
                        (change)="onBrazilSelect(pair.id, $event)"
                        [attr.data-testid]="'brazil-select-' + pair.id"
                      >
                        <option value="">Selecione a prática de segurança correspondente...</option>
                        @for (opt of activeBrazilChallenge.options; track opt.id) {
                          <option [value]="opt.id">{{ opt.label }}</option>
                        }
                      </select>
                    </div>
                  }
                </div>

                <footer class="study-footer">
                  <button
                    type="button"
                    class="btn-ghost"
                    (click)="selectStage('briefing')"
                  >
                    Voltar aos Minijogos
                  </button>
                  <button
                    type="button"
                    class="btn-play"
                    (click)="submitBrazilBonus()"
                    data-testid="submit-brazil-btn"
                  >
                    Validar Conexão Brasil
                  </button>
                </footer>
              </div>
            }
          </div>
        </div>
      </div>

      @if (feedback) {
        <app-feedback-card
          [feedback]="feedback"
          (replayAction)="replayFeedback.emit()"
          (continueAction)="continueFeedback.emit()"
        />
      }
    </section>
  `,
  styles: [
    `
      .terminal-backdrop { position: absolute; inset: 0; z-index: 25; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(6, 10, 14, 0.82); backdrop-filter: blur(5px); }
      .terminal-window { width: min(1080px, 100%); height: min(676px, 95vh); background: rgba(15, 22, 30, 0.98); border: 1px solid rgba(56, 229, 140, 0.38); box-shadow: 0 28px 78px rgba(0, 0, 0, 0.8); display: flex; flex-direction: column; overflow: hidden; }
      .terminal-header { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 15px 22px; background: rgba(10, 14, 18, 0.9); border-bottom: 1px solid var(--ce-border); }
      .machine-code { display: block; font-family: var(--ce-font-mono); font-size: 11px; letter-spacing: 0.12em; color: var(--ce-amber); margin-bottom: 2px; }
      .machine-title { margin: 0; font-size: 20px; font-weight: 800; color: var(--ce-text-primary); }
      .header-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .status-pill, .freemode-pill, .dev-pill { padding: 5px 10px; font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em; }
      .dev-pill { background: rgba(232, 168, 73, 0.14); border: 1px solid rgba(232, 168, 73, 0.45); color: var(--ce-amber); }
      .freemode-pill { background: rgba(56, 229, 140, 0.14); border: 1px solid rgba(56, 229, 140, 0.5); color: var(--ce-phosphor); }
      .status-pill.critical { background: rgba(224, 90, 79, 0.2); border: 1px solid var(--ce-alert); color: #ff9c94; }
      .status-pill.partial { background: rgba(232, 168, 73, 0.2); border: 1px solid var(--ce-amber); color: var(--ce-amber); }
      .status-pill.stabilized { background: rgba(56, 229, 140, 0.2); border: 1px solid var(--ce-phosphor); color: var(--ce-phosphor); }
      .btn-close { padding: 7px 13px; background: transparent; border: 1px solid var(--ce-border); color: var(--ce-text-secondary); font-family: var(--ce-font-mono); font-size: 11px; }
      .btn-close:hover { border-color: var(--ce-text-primary); color: var(--ce-text-primary); }

      .workspace-grid { display: grid; grid-template-columns: 286px 1fr; flex: 1; min-height: 0; }
      .options-sidebar { background: rgba(9, 14, 19, 0.9); border-right: 1px solid var(--ce-border); padding: 16px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto; }
      .sidebar-head { display: flex; align-items: center; justify-content: space-between; font-family: var(--ce-font-mono); font-size: 10px; letter-spacing: 0.08em; color: var(--ce-text-secondary); }
      .sidebar-count { color: var(--ce-phosphor); font-weight: 700; }
      .options-list { display: flex; flex-direction: column; gap: 8px; }
      .option-item { text-align: left; padding: 12px; background: rgba(16, 24, 32, 0.85); border: 1px solid var(--ce-border); color: var(--ce-text-primary); display: flex; flex-direction: column; gap: 4px; transition: border-color 0.15s ease, background 0.15s ease; }
      .option-item:hover { border-color: rgba(56, 229, 140, 0.55); }
      .option-item.active { border-color: var(--ce-phosphor); background: rgba(56, 229, 140, 0.11); box-shadow: inset 3px 0 0 var(--ce-phosphor); }
      .brazil-item.active { border-color: var(--ce-amber); background: rgba(232, 168, 73, 0.11); box-shadow: inset 3px 0 0 var(--ce-amber); }
      .option-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .opt-badge { font-family: var(--ce-font-mono); font-size: 9px; font-weight: 800; letter-spacing: 0.08em; color: var(--ce-text-secondary); }
      .opt-badge.primary { color: var(--ce-phosphor); }
      .opt-badge.brazil { color: var(--ce-amber); }
      .test-dot { padding: 1px 6px; font-family: var(--ce-font-mono); font-size: 9px; font-weight: 800; background: rgba(232, 168, 73, 0.18); color: var(--ce-amber); border: 1px solid rgba(232, 168, 73, 0.45); }
      .test-dot.passed { background: rgba(56, 229, 140, 0.2); color: var(--ce-phosphor); border-color: rgba(56, 229, 140, 0.55); }
      .opt-title { font-size: 13px; line-height: 1.3; color: var(--ce-text-primary); }
      .opt-genre { font-size: 11px; color: var(--ce-text-secondary); }
      .sidebar-divider { height: 1px; background: var(--ce-border); margin: 4px 0; }

      .study-panel { padding: 20px 26px; overflow-y: auto; display: flex; flex-direction: column; }
      .study-content, .brazil-content { display: flex; flex-direction: column; gap: 14px; flex: 1; }
      .hero-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 6px; }
      .hero-tag { padding: 3px 9px; font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em; background: rgba(56, 229, 140, 0.14); border: 1px solid rgba(56, 229, 140, 0.45); color: var(--ce-phosphor); }
      .hero-tag.period, .hero-tag.brazil { background: rgba(232, 168, 73, 0.14); border-color: rgba(232, 168, 73, 0.45); color: var(--ce-amber); }
      .proto-title { margin: 0 0 5px; font-size: 22px; font-weight: 800; color: var(--ce-text-primary); }
      .proto-pitch { margin: 0; font-size: 14px; color: var(--ce-text-secondary); }

      .study-block { padding: 13px 16px; background: rgba(10, 14, 18, 0.78); border-left: 3px solid var(--ce-amber); display: flex; flex-direction: column; gap: 6px; }
      .study-block.connection { border-left-color: var(--ce-phosphor); }
      .block-eyebrow { font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.1em; color: var(--ce-amber); }
      .study-block.connection .block-eyebrow, .tutorial-section .block-eyebrow { color: var(--ce-phosphor); }
      .study-block p { margin: 0; font-size: 14px; line-height: 1.52; color: var(--ce-text-primary); }
      .source-strip { font-family: var(--ce-font-mono); font-size: 11px; color: var(--ce-text-secondary); }

      .tutorial-section { display: flex; flex-direction: column; gap: 10px; }
      .rules-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .rule-card { padding: 12px 14px; background: rgba(10, 14, 18, 0.8); border: 1px solid var(--ce-border); display: flex; flex-direction: column; gap: 5px; }
      .rule-card.win { border-top: 2px solid var(--ce-phosphor); }
      .rule-card.fail { border-top: 2px solid var(--ce-alert); }
      .rule-label { font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em; color: var(--ce-phosphor); }
      .rule-card.fail .rule-label { color: #ff9c94; }
      .rule-card p { margin: 0; font-size: 13px; line-height: 1.45; color: var(--ce-text-secondary); }
      .controls-bar { padding: 10px 14px; background: #080c10; border: 1px solid var(--ce-border); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-family: var(--ce-font-mono); font-size: 12px; color: var(--ce-text-primary); }
      .ctrl-label { color: var(--ce-amber); font-weight: 800; font-size: 10px; letter-spacing: 0.08em; }

      .study-footer { margin-top: auto; padding-top: 12px; border-top: 1px solid var(--ce-border); display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
      .footer-note { font-size: 12px; color: var(--ce-text-secondary); }
      .btn-play { padding: 13px 28px; background: var(--ce-phosphor); border: 1px solid var(--ce-phosphor); color: #081014; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; box-shadow: 0 0 22px rgba(56, 229, 140, 0.25); }
      .btn-ghost { padding: 11px 16px; background: transparent; border: 1px solid var(--ce-border); color: var(--ce-text-primary); font-size: 12px; font-weight: 700; }

      .brazil-pairs { display: flex; flex-direction: column; gap: 10px; }
      .pair-row { padding: 12px 14px; background: rgba(10, 14, 18, 0.78); border: 1px solid var(--ce-border); display: flex; flex-direction: column; gap: 7px; }
      .pair-prompt { font-size: 14px; font-weight: 600; color: var(--ce-text-primary); }
      .pair-select { padding: 10px 12px; background: #080c10; border: 1px solid var(--ce-border); color: var(--ce-text-primary); font-size: 13px; }

      @media (max-width: 820px) {
        .workspace-grid { grid-template-columns: 1fr; }
        .rules-grid { grid-template-columns: 1fr; }
      }
    `,
  ],
})
export class MachineTerminalModalComponent implements OnChanges {
  @Input({ required: true }) machine!: MachineDefinition;
  @Input({ required: true }) progress!: MachineProgress;
  @Input({ required: true }) stage: MachineStage = 'briefing';
  @Input({ required: true }) selectedPrototypeId: ArenaPrototypeId = 'm1-rotors';
  @Input() testedPrototypes: Readonly<Record<string, 'passed' | 'failed'>> = {};
  @Input() feedback: FeedbackCardData | null = null;
  @Input() freeMode = false;

  @Output() readonly stageChange = new EventEmitter<MachineStage>();
  @Output() readonly selectPrototype = new EventEmitter<ArenaPrototypeId>();
  @Output() readonly launchArena = new EventEmitter<ArenaPrototypeId>();
  @Output() readonly evaluated = new EventEmitter<{
    readonly machineId: MachineId;
    readonly kind: MinigameKind;
    readonly result: MinigameEvaluationResult;
  }>();
  @Output() readonly replayFeedback = new EventEmitter<void>();
  @Output() readonly continueFeedback = new EventEmitter<void>();
  @Output() readonly close = new EventEmitter<void>();

  @ViewChild('studyPanel') private studyPanelRef?: ElementRef<HTMLDivElement>;

  readonly registry = new MachineSuiteRegistry();
  brazilSelections: Record<string, string> = {};

  private stageStartedAt = Date.now();
  private brazilAttempts = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['stage'] || changes['machine']) {
      this.stageStartedAt = Date.now();
    }
    if (changes['machine']) {
      this.brazilSelections = {};
      this.brazilAttempts = 0;
    }
  }

  get machinePrototypes(): readonly ArenaPrototypeDefinition[] {
    return getPrototypesByMachine(this.machine.id);
  }

  get activePrototype(): ArenaPrototypeDefinition {
    return (
      this.machinePrototypes.find((p) => p.id === this.selectedPrototypeId) ??
      this.machinePrototypes[0]
    );
  }

  get testedCountInMachine(): number {
    return this.machinePrototypes.filter((p) => Boolean(this.testedPrototypes[p.id])).length;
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

  get activeBrazilChallenge() {
    return this.registry.getBrazilChallenge(this.machine.id);
  }

  onSelectPrototype(prototypeId: ArenaPrototypeId): void {
    this.selectPrototype.emit(prototypeId);
    if (this.studyPanelRef?.nativeElement) {
      this.studyPanelRef.nativeElement.scrollTop = 0;
    }
  }

  selectStage(next: MachineStage): void {
    this.stageStartedAt = Date.now();
    this.stageChange.emit(next);
  }

  onBrazilSelect(pairId: string, event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    this.brazilSelections = {
      ...this.brazilSelections,
      [pairId]: target?.value ?? '',
    };
  }

  submitBrazilBonus(): void {
    this.brazilAttempts += 1;
    const elapsed = Math.max(500, Date.now() - this.stageStartedAt);
    const result = this.activeBrazilChallenge.evaluate(
      { selections: this.brazilSelections },
      this.brazilAttempts,
      elapsed
    );
    this.evaluated.emit({ machineId: this.machine.id, kind: 'brazil', result });
  }
}
