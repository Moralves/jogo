import { Component, effect, HostListener, inject, signal } from '@angular/core';
import { DeviceCapabilitiesService } from '../../core/services/device-capabilities.service';
import { MusicAudioService } from '../../core/services/music-audio.service';
import { MuseumStateService } from '../../core/services/museum-state.service';
import { AnalyticsReportModalComponent } from './components/analytics-report-modal/analytics-report-modal.component';
import { ArenaPauseModalComponent } from './components/arena-pause-modal/arena-pause-modal.component';
import { EraCompleteOverlayComponent } from './components/era-complete-overlay/era-complete-overlay.component';
import { MachineTerminalModalComponent } from './components/machine-terminal-modal/machine-terminal-modal.component';
import { MuseumHudComponent } from './components/museum-hud/museum-hud.component';
import { PhaserStageComponent } from './components/phaser-stage/phaser-stage.component';
import { SkillLabModalComponent } from './components/skill-lab-modal/skill-lab-modal.component';
import { StartScreenComponent } from './components/start-screen/start-screen.component';
import { TouchControlsComponent } from './components/touch-controls/touch-controls.component';

@Component({
  selector: 'app-museum-shell',
  standalone: true,
  imports: [
    PhaserStageComponent,
    StartScreenComponent,
    MuseumHudComponent,
    MachineTerminalModalComponent,
    EraCompleteOverlayComponent,
    AnalyticsReportModalComponent,
    ArenaPauseModalComponent,
    SkillLabModalComponent,
    TouchControlsComponent,
  ],
  template: `
    <main class="museum-viewport" data-testid="museum-viewport">
      <app-phaser-stage />

      @if (state.assetError(); as err) {
        <div class="error-banner" role="alert" data-testid="asset-error-banner">
          {{ err }}
        </div>
      }

      @if (state.screen() === 'start') {
        <app-start-screen
          [era]="state.era()"
          [ready]="state.sceneReady()"
          [isFullscreen]="isFullscreen()"
          [initialPlayerName]="state.analyst().nickname"
          [initialCharacterId]="state.analyst().characterId"
          [initialFreeMode]="state.freeMode()"
          (characterChange)="state.selectCharacter($event)"
          (start)="onStartJourney($event)"
          (openSkillLab)="state.openSkillLab()"
          (openApiReport)="state.openApiReportMenu()"
          (toggleFullscreen)="toggleFullscreen()"
        />
      }

      @if (state.screen() === 'exploring' || state.screen() === 'inspecting') {
        <app-museum-hud
          [era]="state.era()"
          [analyst]="state.analyst()"
          [character]="state.selectedCharacter()"
          [machines]="state.machines()"
          [hubStates]="state.hubSyncStates()"
          [score]="state.auditReport().totalScore"
          [availableKnowledgePoints]="state.availableKnowledgePoints()"
          [unlockedSkillsCount]="state.unlockedSkills().length"
          [totalSkillsCount]="state.chronoSkills().length"
          [freeMode]="state.freeMode()"
          [lockedNotice]="state.lockedNotice()"
          [nearbyExhibit]="state.screen() === 'exploring' ? state.nearbyExhibit() : null"
          [isFullscreen]="isFullscreen()"
          (interact)="state.triggerInteractFromUi()"
          (selectMachine)="state.focusMachineInFreeMode($event)"
          (restart)="state.restartExperience()"
          (toggleFreeMode)="state.toggleFreeMode()"
          (openSkillLab)="state.openSkillLab()"
          (openReport)="state.openCompletionSummary()"
          (openApiReport)="state.openApiReportMenu()"
          (openProfile)="state.returnToStart()"
          (toggleFullscreen)="toggleFullscreen()"
        />
      }

      @if (state.screen() === 'playing-arena') {
        <div class="arena-top-actions" [class.touch-mode]="device.isTouchMode()">
          <button
            type="button"
            class="arena-action-btn"
            (click)="toggleArenaAudio()"
            data-testid="arena-audio-btn"
          >
            {{ audioMuted() ? 'Som: Mudo' : 'Som: ON' }}
          </button>
          <button
            type="button"
            class="arena-action-btn"
            (click)="state.restartActiveArena()"
            data-testid="arena-restart-btn"
          >
            {{ device.isTouchMode() ? 'Reiniciar' : 'R · Reiniciar' }}
          </button>
          <button
            type="button"
            class="arena-action-btn pause-btn"
            (click)="state.toggleArenaPause()"
            data-testid="arena-pause-btn"
          >
            {{ device.isTouchMode() ? 'Pausar' : 'P · Pausar' }}
          </button>
        </div>

        @if (state.unlockedSkills().includes('chrono-overclock') || state.unlockedSkills().includes('chrono-dilation')) {
          <div class="arena-active-skills" aria-label="Habilidades ativas">
            @if (state.unlockedSkills().includes('chrono-overclock')) {
              <span class="arena-skill-chip overclock" data-testid="arena-skill-overclock">
                OVERCLOCK · +16% VEL
              </span>
            }
            @if (state.unlockedSkills().includes('chrono-dilation')) {
              <span class="arena-skill-chip dilation" data-testid="arena-skill-dilation">
                SINCRONIA NTP · +8s
              </span>
            }
          </div>
        }

        @if (state.arenaPaused()) {
          <app-arena-pause-modal
            [mission]="state.activeArenaDefinition()"
            [audioMuted]="audioMuted()"
            (resume)="state.resumeArena()"
            (restart)="state.restartActiveArena()"
            (toggleAudio)="toggleArenaAudio()"
            (confirmExitToHub)="state.confirmExitArenaToHub()"
          />
        }
      }

      @if (state.screen() === 'inspecting' && state.activeMachine(); as machine) {
        @if (state.activeMachineProgress(); as progress) {
          <app-machine-terminal-modal
            [machine]="machine"
            [progress]="progress"
            [selectedPrototypeId]="state.activePrototypeId()"
            [testedPrototypes]="state.testedPrototypes()"
            [feedback]="state.activeFeedback()"
            [freeMode]="state.freeMode()"
            (selectPrototype)="state.selectPrototype($event)"
            (launchArena)="state.launchArena($event)"
            (replayFeedback)="state.replayAfterFeedback()"
            (continueFeedback)="state.continueAfterFeedback()"
            (decisionBonus)="state.awardDecisionBonus($event)"
            (close)="state.closeExhibit()"
          />
        }
      }

      @if (state.screen() === 'completed') {
        <app-era-complete-overlay
          [report]="state.auditReport()"
          [telemetryCount]="state.telemetryEventCount()"
          (restart)="state.restartExperience()"
          (backToHub)="state.returnToHubFromReport()"
          (exportTelemetry)="downloadTelemetryJson()"
        />
      }

      @if (state.apiReportOpen()) {
        <app-analytics-report-modal (close)="state.closeApiReportMenu()" />
      }

      @if (state.skillLabOpen()) {
        <app-skill-lab-modal
          [analyst]="state.analyst()"
          [character]="state.selectedCharacter()"
          [skills]="state.chronoSkills()"
          [unlockedSkillIds]="state.unlockedSkills()"
          [modifiers]="state.skillModifiers()"
          [rank]="state.travelerRank()"
          [availablePoints]="state.availableKnowledgePoints()"
          [earnedScore]="state.auditReport().totalScore"
          [spentPoints]="state.spentSkillPoints()"
          [freeMode]="state.freeMode()"
          (purchase)="state.purchaseSkill($event)"
          (close)="state.closeSkillLab()"
        />
      }

      @if (shouldShowTouchControls()) {
        <app-touch-controls
          [mode]="state.screen() === 'playing-arena' ? 'arena' : 'lobby'"
          [arenaPrototypeId]="state.screen() === 'playing-arena' ? state.activeArenaDefinition().id : null"
        />
      }

      @if (shouldSuggestLandscape()) {
        <div
          class="orientation-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Recomendação de orientação horizontal"
          data-testid="orientation-overlay"
        >
          <div class="orientation-card">
            <span class="orientation-eyebrow">MODO PAISAGEM RECOMENDADO</span>
            <h2>Gire o aparelho para a horizontal</h2>
            <p>
              O museu e as arenas 2D foram projetados em formato panorâmico (16:9) para melhor
              leitura e controle.
            </p>
            <button
              type="button"
              class="orientation-dismiss-btn"
              (click)="dismissOrientationHint()"
              data-testid="orientation-dismiss-btn"
            >
              Continuar em retrato
            </button>
          </div>
        </div>
      }
    </main>
  `,
  styles: [
    `
      .museum-viewport {
        position: relative;
        width: 100%;
        height: 100vh;
        height: 100dvh;
        overflow: hidden;
        background: #0a0e12;
      }

      .error-banner {
        position: absolute;
        top: max(16px, var(--ce-safe-top));
        left: 50%;
        transform: translateX(-50%);
        z-index: 50;
        max-width: calc(100% - 24px);
        padding: 10px 18px;
        background: rgba(224, 90, 79, 0.94);
        color: #ffffff;
        font-family: var(--ce-font-mono);
        font-size: 13px;
      }

      .arena-top-actions {
        position: absolute;
        top: max(16px, var(--ce-safe-top));
        right: max(20px, var(--ce-safe-right));
        z-index: 45;
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }

      .arena-active-skills {
        position: absolute;
        top: max(58px, calc(var(--ce-safe-top) + 52px));
        right: max(20px, var(--ce-safe-right));
        z-index: 45;
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        max-width: calc(100% - 20px);
        gap: 6px;
        pointer-events: none;
      }

      .arena-skill-chip {
        padding: 5px 8px;
        background: rgba(7, 13, 19, 0.96);
        border: 1px solid currentColor;
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.02em;
        white-space: nowrap;
      }

      .arena-skill-chip.overclock { color: #38e58c; }
      .arena-skill-chip.dilation { color: #4fc3f7; }

      .arena-action-btn {
        padding: 7px 12px;
        background: rgba(10, 16, 23, 0.94);
        border: 1px solid rgba(56, 229, 140, 0.55);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 700;
      }

      .arena-top-actions.touch-mode .arena-action-btn {
        min-height: 40px;
        padding: 8px 12px;
        font-size: 12px;
      }

      .arena-action-btn:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .arena-action-btn.pause-btn {
        border-color: rgba(232, 168, 73, 0.72);
        color: var(--ce-amber);
      }

      .arena-action-btn.pause-btn:hover {
        background: rgba(232, 168, 73, 0.14);
        border-color: var(--ce-amber);
        color: #fff2d6;
      }

      .orientation-overlay {
        position: absolute;
        inset: 0;
        z-index: 60;
        display: flex;
        align-items: center;
        justify-content: center;
        padding:
          max(20px, var(--ce-safe-top))
          max(20px, var(--ce-safe-right))
          max(20px, var(--ce-safe-bottom))
          max(20px, var(--ce-safe-left));
        background: rgba(8, 12, 16, 0.94);
      }

      .orientation-card {
        width: min(380px, 100%);
        padding: 24px 20px;
        background: rgba(16, 23, 30, 0.98);
        border: 1px solid rgba(56, 229, 140, 0.45);
        display: flex;
        flex-direction: column;
        gap: 10px;
        text-align: center;
      }

      .orientation-eyebrow {
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.12em;
        color: var(--ce-amber);
      }

      .orientation-card h2 {
        margin: 0;
        font-size: 20px;
        color: var(--ce-text-primary);
      }

      .orientation-card p {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.5;
        color: var(--ce-text-secondary);
      }

      .orientation-dismiss-btn {
        margin-top: 6px;
        min-height: 44px;
        padding: 10px 16px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 700;
      }

      @media (max-width: 768px), (max-height: 500px) {
        .arena-top-actions {
          top: max(8px, var(--ce-safe-top));
          right: max(10px, var(--ce-safe-right));
          gap: 6px;
        }
      }
    `,
  ],
})
export class MuseumShellComponent {
  readonly state = inject(MuseumStateService);
  readonly device = inject(DeviceCapabilitiesService);
  readonly music = inject(MusicAudioService);
  readonly isFullscreen = signal<boolean>(false);
  readonly audioMuted = this.music.muted;
  private readonly orientationDismissed = signal<boolean>(false);

  constructor() {
    effect(() => {
      const screen = this.state.screen();
      this.music.setTrack(screen === 'playing-arena' ? 'gameplay' : 'menu');
    });
  }

  shouldShowTouchControls(): boolean {
    if (!this.device.isTouchMode() || this.shouldSuggestLandscape()) {
      return false;
    }
    if (this.state.skillLabOpen() || this.state.apiReportOpen() || this.state.arenaPaused()) {
      return false;
    }
    const screen = this.state.screen();
    return screen === 'exploring' || screen === 'playing-arena';
  }

  shouldSuggestLandscape(): boolean {
    if (this.orientationDismissed()) {
      return false;
    }
    const screen = this.state.screen();
    const isGameplayScreen = screen === 'exploring' || screen === 'playing-arena';
    return (
      isGameplayScreen &&
      this.device.isTouchMode() &&
      this.device.isPortrait() &&
      this.device.isCompactViewport() &&
      !this.state.skillLabOpen() &&
      !this.state.apiReportOpen()
    );
  }

  dismissOrientationHint(): void {
    this.orientationDismissed.set(true);
  }

  toggleArenaAudio(): void {
    this.music.toggleMuted();
  }

  onStartJourney(event: {
    readonly playerName: string;
    readonly characterId: 'male' | 'female';
    readonly freeMode: boolean;
  }): void {
    this.music.unlockAndPlay();
    this.state.startJourney(event.playerName, event.characterId, event.freeMode);
  }

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    const current = this.state.screen();

    // Global L key shortcut to toggle Skill Shop in the 2D Lobby
    if (
      (event.key === 'l' || event.key === 'L') &&
      current === 'exploring' &&
      !this.state.apiReportOpen() &&
      !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
    ) {
      event.preventDefault();
      if (this.state.skillLabOpen()) {
        this.state.closeSkillLab();
      } else {
        this.state.openSkillLab();
      }
      return;
    }

    // Global P key shortcut to pause/resume inside any 2D Arena
    if (
      (event.key === 'p' || event.key === 'P') &&
      current === 'playing-arena' &&
      !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
    ) {
      event.preventDefault();
      this.state.toggleArenaPause();
      return;
    }

    if (event.key !== 'Escape') {
      return;
    }

    if (this.state.skillLabOpen()) {
      event.preventDefault();
      this.state.closeSkillLab();
      return;
    }

    if (this.state.apiReportOpen()) {
      event.preventDefault();
      this.state.closeApiReportMenu();
      return;
    }

    if (current === 'playing-arena') {
      event.preventDefault();
      this.state.toggleArenaPause();
    } else if (current === 'inspecting') {
      event.preventDefault();
      if (this.state.activeFeedback()) {
        this.state.continueAfterFeedback();
      } else {
        this.state.closeExhibit();
      }
    } else if (current === 'completed') {
      event.preventDefault();
      this.state.returnToHubFromReport();
    } else if (current === 'exploring') {
      event.preventDefault();
      this.state.returnToStart();
    }
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    this.isFullscreen.set(Boolean(document.fullscreenElement));
  }

  async toggleFullscreen(): Promise<void> {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in headless or sandboxed contexts
    }
  }

  downloadTelemetryJson(): void {
    const json = this.state.exportTelemetryJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `operacao-sentinela-audit-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
