import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import {
  ArenaPrototypeDefinition,
  ArenaPrototypeId,
  getPrototypesByMachine,
} from '../../../../domain/entities/arena-debrief';
import {
  FeedbackCardData,
  MachineDefinition,
  MachineProgress,
  MachineStatus,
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
      <div class="terminal-window" [class.brazil-mode]="activePrototype.region === 'brazil'">
        <!-- HEADER -->
        <header class="terminal-header">
          <div class="header-left">
            <span class="machine-code">{{ machine.code }} · {{ machine.period }}</span>
            <h2 class="machine-title">{{ machine.title }}</h2>
          </div>

          <div class="header-right">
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

        <!-- ORGANIZED 2-COLUMN WORKSPACE: WORLD MISSION + BRAZIL MISSION (BOTH ARENA 2D!) -->
        <div class="workspace-grid">
          <aside class="options-sidebar" aria-label="Missões jogáveis da era">
            <div class="sidebar-head">
              <span class="sidebar-eyebrow">MISSÕES DA ERA</span>
              <span class="sidebar-count">{{ completedMissionSteps }} / 2 concluídas</span>
            </div>

            <div class="options-list">
              @for (proto of machinePrototypes; track proto.id) {
                <button
                  type="button"
                  class="option-item"
                  [class.brazil-item]="proto.region === 'brazil'"
                  [class.active]="activePrototype.id === proto.id"
                  (click)="onSelectPrototype(proto.id)"
                  [attr.data-testid]="
                    proto.region === 'brazil' ? 'stage-tab-brazil' : 'prototype-option-' + proto.id
                  "
                >
                  <div class="option-top">
                    <span
                      class="opt-badge"
                      [class.primary]="proto.region === 'world'"
                      [class.brazil]="proto.region === 'brazil'"
                    >
                      {{ proto.optionLabel }}
                    </span>
                    @if (isMissionCompleted(proto)) {
                      <span class="test-dot passed">CONCLUÍDA</span>
                    } @else if (testedPrototypes[proto.id]) {
                      <span class="test-dot">EM CURSO</span>
                    }
                  </div>
                  <strong class="opt-title">{{ proto.title }}</strong>
                  <span class="opt-genre">{{ proto.genreTag }}</span>
                </button>
              }
            </div>

            <div class="sidebar-brazil-note">
              <span class="note-stripe"></span>
              <p>Conclua <strong>Mundo</strong> e <strong>Brasil</strong> para estabilizar a era.</p>
            </div>
          </aside>

          <!-- RIGHT PANEL: HISTORICAL STUDY + MISSION + PLAY CTA -->
          <div #studyPanel class="study-panel">
            <article
              class="study-content"
              [class.brazil-theme]="activePrototype.region === 'brazil'"
              data-testid="stage-briefing-view"
            >
              <div class="proto-hero">
                <div class="hero-tags">
                  @if (activePrototype.region === 'brazil') {
                    <span class="hero-tag brazil-flag-tag" data-testid="brazil-arena-badge">
                      CONEXÃO BRASIL
                    </span>
                  }
                  <span class="hero-tag genre">{{ activePrototype.genreTag }}</span>
                  <span class="hero-tag period">{{ machine.period }}</span>
                </div>
                <h3 class="proto-title">{{ activePrototype.title }}</h3>
                <p class="proto-pitch">{{ activePrototype.shortPitch }}</p>
              </div>

              <!-- BLOCO 1: CONTEXTO HISTÓRICO -->
              <section class="study-block history">
                <span class="block-eyebrow">
                  {{ activePrototype.region === 'brazil' ? 'MARCO BRASIL' : 'CONTEXTO HISTÓRICO' }}
                </span>
                <p>{{ activePrototype.historicalMoment }}</p>
                <div class="source-strip">
                  <strong>Fonte:</strong> {{ activePrototype.reference.label }} — {{ activePrototype.reference.institution }}
                </div>
              </section>

              <!-- BLOCO 2: OBJETIVO & CONTROLES -->
              <section class="tutorial-section">
                <span class="block-eyebrow">MISSÃO</span>
                <div class="rules-grid">
                  <div class="rule-card win">
                    <span class="rule-label">VENCER</span>
                    <p>{{ activePrototype.howToWin }}</p>
                  </div>
                  <div class="rule-card fail">
                    <span class="rule-label">EVITAR</span>
                    <p>{{ activePrototype.howToFail }}</p>
                  </div>
                </div>
                <div class="controls-bar">
                  <span class="ctrl-label">CONTROLES</span>
                  <code>{{ activePrototype.controls }} · P Pausar · R Reiniciar</code>
                </div>
              </section>

              <!-- BOTÃO DE INÍCIO -->
              <footer class="study-footer">
                <span class="footer-note">
                  {{ activePrototype.region === 'brazil' ? 'Arena Brasil · 60 FPS' : 'Arena 2D · 60 FPS' }}
                </span>
                <button
                  type="button"
                  class="btn-play"
                  [class.brazil-cta]="activePrototype.region === 'brazil'"
                  (click)="launchArena.emit(activePrototype.id)"
                  data-testid="launch-arena-btn"
                >
                  {{ activePrototype.region === 'brazil' ? 'Jogar Missão Brasil' : 'Jogar Missão' }}
                </button>
              </footer>
            </article>
          </div>
        </div>
      </div>

      @if (feedback) {
        <app-feedback-card
          [feedback]="feedback"
          (replayAction)="replayFeedback.emit()"
          (continueAction)="continueFeedback.emit()"
          (decisionBonus)="decisionBonus.emit($event)"
        />
      }
    </section>
  `,
  styles: [
    `
      .terminal-backdrop { position: absolute; inset: 0; z-index: 25; display: flex; align-items: center; justify-content: center; padding: max(12px, var(--ce-safe-top)) max(12px, var(--ce-safe-right)) max(12px, var(--ce-safe-bottom)) max(12px, var(--ce-safe-left)); background: rgba(6, 10, 14, 0.84); backdrop-filter: blur(5px); }
      .terminal-window { width: min(1090px, 100%); height: min(676px, 95vh); height: min(676px, calc(100dvh - 20px - var(--ce-safe-top) - var(--ce-safe-bottom))); background: rgba(15, 22, 30, 0.98); border: 1px solid rgba(56, 229, 140, 0.38); box-shadow: 0 28px 78px rgba(0, 0, 0, 0.8); display: flex; flex-direction: column; overflow: hidden; transition: border-color 180ms ease; }
      .terminal-window.brazil-mode { border-color: rgba(242, 184, 75, 0.65); box-shadow: 0 28px 78px rgba(0, 0, 0, 0.8), 0 0 32px rgba(45, 224, 133, 0.12); }
      .terminal-header { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 14px 22px; background: rgba(10, 14, 18, 0.92); border-bottom: 1px solid var(--ce-border); }
      .machine-code { display: block; font-family: var(--ce-font-mono); font-size: 11px; letter-spacing: 0.12em; color: var(--ce-amber); margin-bottom: 2px; }
      .machine-title { margin: 0; font-size: 20px; font-weight: 800; color: var(--ce-text-primary); }
      .header-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .status-pill, .freemode-pill { padding: 5px 10px; font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em; }
      .freemode-pill { background: rgba(56, 229, 140, 0.14); border: 1px solid rgba(56, 229, 140, 0.5); color: var(--ce-phosphor); }
      .status-pill.critical { background: rgba(224, 90, 79, 0.2); border: 1px solid var(--ce-alert); color: #ff9c94; }
      .status-pill.partial { background: rgba(232, 168, 73, 0.2); border: 1px solid var(--ce-amber); color: var(--ce-amber); }
      .status-pill.stabilized { background: rgba(56, 229, 140, 0.2); border: 1px solid var(--ce-phosphor); color: var(--ce-phosphor); }
      .btn-close { padding: 7px 13px; background: transparent; border: 1px solid var(--ce-border); color: var(--ce-text-secondary); font-family: var(--ce-font-mono); font-size: 11px; cursor: pointer; }
      .btn-close:hover { border-color: var(--ce-text-primary); color: var(--ce-text-primary); }

      .workspace-grid { display: grid; grid-template-columns: 292px 1fr; flex: 1; min-height: 0; }
      .options-sidebar { background: rgba(9, 14, 19, 0.92); border-right: 1px solid var(--ce-border); padding: 16px; display: flex; flex-direction: column; gap: 12px; overflow-y: auto; }
      .sidebar-head { display: flex; align-items: center; justify-content: space-between; font-family: var(--ce-font-mono); font-size: 10px; letter-spacing: 0.08em; color: var(--ce-text-secondary); }
      .sidebar-count { color: var(--ce-phosphor); font-weight: 700; }
      .options-list { display: flex; flex-direction: column; gap: 10px; }
      .option-item { text-align: left; padding: 13px; background: rgba(16, 24, 32, 0.85); border: 1px solid var(--ce-border); color: var(--ce-text-primary); display: flex; flex-direction: column; gap: 5px; cursor: pointer; transition: border-color 0.15s ease, background 0.15s ease; }
      .option-item:hover { border-color: rgba(56, 229, 140, 0.55); }
      .option-item.active { border-color: var(--ce-phosphor); background: rgba(56, 229, 140, 0.11); box-shadow: inset 3px 0 0 var(--ce-phosphor); }
      .option-item.brazil-item { background: linear-gradient(135deg, rgba(11, 31, 26, 0.92), rgba(20, 26, 30, 0.92)); border-color: rgba(242, 184, 75, 0.32); }
      .option-item.brazil-item:hover { border-color: rgba(242, 184, 75, 0.72); }
      .option-item.brazil-item.active { border-color: #f2b84b; background: linear-gradient(135deg, rgba(16, 46, 36, 0.95), rgba(34, 32, 18, 0.92)); box-shadow: inset 4px 0 0 #2de085, inset 7px 0 0 #f2b84b; }
      .option-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .opt-badge { font-family: var(--ce-font-mono); font-size: 9.5px; font-weight: 800; letter-spacing: 0.08em; color: var(--ce-text-secondary); }
      .opt-badge.primary { color: var(--ce-phosphor); }
      .opt-badge.brazil { color: #f2b84b; }
      .test-dot { padding: 1px 6px; font-family: var(--ce-font-mono); font-size: 9px; font-weight: 800; background: rgba(232, 168, 73, 0.18); color: var(--ce-amber); border: 1px solid rgba(232, 168, 73, 0.45); }
      .test-dot.passed { background: rgba(56, 229, 140, 0.2); color: var(--ce-phosphor); border-color: rgba(56, 229, 140, 0.55); }
      .opt-title { font-size: 13.5px; line-height: 1.3; color: var(--ce-text-primary); }
      .opt-genre { font-size: 11px; color: var(--ce-text-secondary); }

      .sidebar-brazil-note { margin-top: auto; padding: 11px 12px; background: rgba(11, 24, 24, 0.85); border: 1px solid rgba(45, 224, 133, 0.25); display: flex; gap: 10px; align-items: stretch; }
      .note-stripe { width: 4px; flex-shrink: 0; background: linear-gradient(180deg, #2de085 0%, #f2b84b 100%); }
      .sidebar-brazil-note p { margin: 0; font-size: 11.5px; line-height: 1.45; color: var(--ce-text-secondary); }
      .sidebar-brazil-note strong { color: var(--ce-text-primary); }

      .study-panel { padding: 14px 22px; overflow-y: auto; display: flex; flex-direction: column; }
      .study-content { display: flex; flex-direction: column; gap: 10px; flex: 1; }
      .hero-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 4px; }
      .hero-tag { padding: 2px 9px; font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em; background: rgba(56, 229, 140, 0.14); border: 1px solid rgba(56, 229, 140, 0.45); color: var(--ce-phosphor); }
      .hero-tag.period { background: rgba(232, 168, 73, 0.14); border-color: rgba(232, 168, 73, 0.45); color: var(--ce-amber); }
      .hero-tag.brazil-flag-tag { background: linear-gradient(90deg, rgba(45, 224, 133, 0.2), rgba(242, 184, 75, 0.24)); border-color: #f2b84b; color: #f2b84b; }
      .proto-title { margin: 0 0 3px; font-size: 20px; font-weight: 800; color: var(--ce-text-primary); }
      .proto-pitch { margin: 0; font-size: 13px; color: var(--ce-text-secondary); }

      .study-block { padding: 10px 14px; background: rgba(10, 14, 18, 0.78); border-left: 3px solid var(--ce-amber); display: flex; flex-direction: column; gap: 4px; }
      .study-block.connection { border-left-color: var(--ce-phosphor); }
      .study-content.brazil-theme .study-block.history { border-left-color: #f2b84b; background: rgba(10, 20, 20, 0.85); }
      .study-content.brazil-theme .study-block.connection { border-left-color: #2de085; background: rgba(10, 20, 20, 0.85); }
      .block-eyebrow { font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.1em; color: var(--ce-amber); }
      .study-block.connection .block-eyebrow, .tutorial-section .block-eyebrow { color: var(--ce-phosphor); }
      .study-block p { margin: 0; font-size: 13px; line-height: 1.44; color: var(--ce-text-primary); }
      .source-strip { font-family: var(--ce-font-mono); font-size: 10.5px; color: var(--ce-text-secondary); }

      .tutorial-section { display: flex; flex-direction: column; gap: 8px; }
      .rules-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .rule-card { padding: 9px 12px; background: rgba(10, 14, 18, 0.8); border: 1px solid var(--ce-border); display: flex; flex-direction: column; gap: 4px; }
      .rule-card.win { border-top: 2px solid var(--ce-phosphor); }
      .rule-card.fail { border-top: 2px solid var(--ce-alert); }
      .rule-label { font-family: var(--ce-font-mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em; color: var(--ce-phosphor); }
      .rule-card.fail .rule-label { color: #ff9c94; }
      .rule-card p { margin: 0; font-size: 12.5px; line-height: 1.4; color: var(--ce-text-secondary); }
      .controls-bar { padding: 8px 12px; background: #080c10; border: 1px solid var(--ce-border); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-family: var(--ce-font-mono); font-size: 11.5px; color: var(--ce-text-primary); }
      .ctrl-label { color: var(--ce-amber); font-weight: 800; font-size: 10px; letter-spacing: 0.08em; }

      .study-footer { margin-top: auto; padding-top: 10px; border-top: 1px solid var(--ce-border); display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
      .footer-note { font-size: 12px; color: var(--ce-text-secondary); }
      .btn-play { padding: 11px 24px; background: var(--ce-phosphor); border: 1px solid var(--ce-phosphor); color: #081014; font-size: 13px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; box-shadow: 0 0 22px rgba(56, 229, 140, 0.25); cursor: pointer; }
      .btn-play.brazil-cta { background: linear-gradient(90deg, #2de085 0%, #f2b84b 100%); border-color: #f2b84b; color: #071210; box-shadow: 0 0 24px rgba(242, 184, 75, 0.3); }

      @media (max-width: 820px), (max-height: 520px) {
        .terminal-header { padding: 10px 14px; flex-wrap: wrap; gap: 8px; }
        .machine-title { font-size: 16px; }
        .btn-close { min-height: 40px; }
        .workspace-grid { display: flex; flex-direction: column; }
        .options-sidebar { border-right: none; border-bottom: 1px solid var(--ce-border); padding: 8px 12px; gap: 8px; overflow: visible; flex-shrink: 0; }
        .sidebar-head, .sidebar-brazil-note, .opt-genre { display: none; }
        .options-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .option-item { padding: 8px 10px; gap: 3px; }
        .opt-title { font-size: 12px; }
        .study-panel { padding: 12px 14px; flex: 1; min-height: 0; -webkit-overflow-scrolling: touch; }
        .proto-title { font-size: 17px; }
        .btn-play { min-height: 44px; }
      }

      @media (max-width: 640px) {
        .rules-grid { grid-template-columns: 1fr; }
        .study-footer { flex-direction: column; align-items: stretch; gap: 8px; }
        .btn-play { width: 100%; }
      }
    `,
  ],
})
export class MachineTerminalModalComponent {
  @Input({ required: true }) machine!: MachineDefinition;
  @Input({ required: true }) progress!: MachineProgress;
  @Input({ required: true }) selectedPrototypeId: ArenaPrototypeId = 'm1-rotors';
  @Input() testedPrototypes: Readonly<Record<string, 'passed' | 'failed'>> = {};
  @Input() feedback: FeedbackCardData | null = null;
  @Input() freeMode = false;

  @Output() readonly selectPrototype = new EventEmitter<ArenaPrototypeId>();
  @Output() readonly launchArena = new EventEmitter<ArenaPrototypeId>();
  @Output() readonly replayFeedback = new EventEmitter<void>();
  @Output() readonly continueFeedback = new EventEmitter<void>();
  @Output() readonly decisionBonus = new EventEmitter<number>();
  @Output() readonly close = new EventEmitter<void>();

  @ViewChild('studyPanel') private studyPanelRef?: ElementRef<HTMLDivElement>;

  get machinePrototypes(): readonly ArenaPrototypeDefinition[] {
    return getPrototypesByMachine(this.machine.id);
  }

  get activePrototype(): ArenaPrototypeDefinition {
    return (
      this.machinePrototypes.find((p) => p.id === this.selectedPrototypeId) ??
      this.machinePrototypes[0]
    );
  }

  get completedMissionSteps(): number {
    const worldDone = this.progress.attackCompleted || this.progress.defenseCompleted ? 1 : 0;
    const brazilDone = this.progress.brazilCompleted ? 1 : 0;
    return worldDone + brazilDone;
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

  isMissionCompleted(proto: ArenaPrototypeDefinition): boolean {
    if (proto.region === 'brazil') {
      return this.progress.brazilCompleted;
    }
    return this.progress.attackCompleted || this.progress.defenseCompleted;
  }

  onSelectPrototype(prototypeId: ArenaPrototypeId): void {
    this.selectPrototype.emit(prototypeId);
    if (this.studyPanelRef?.nativeElement) {
      this.studyPanelRef.nativeElement.scrollTop = 0;
    }
  }
}
