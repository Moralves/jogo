import { Component, HostListener, inject, signal } from '@angular/core';
import { MuseumStateService } from '../../core/services/museum-state.service';
import { EraCompleteOverlayComponent } from './components/era-complete-overlay/era-complete-overlay.component';
import { ExhibitModalComponent } from './components/exhibit-modal/exhibit-modal.component';
import { MuseumHudComponent } from './components/museum-hud/museum-hud.component';
import { PhaserStageComponent } from './components/phaser-stage/phaser-stage.component';
import { StartScreenComponent } from './components/start-screen/start-screen.component';

@Component({
  selector: 'app-museum-shell',
  standalone: true,
  imports: [
    PhaserStageComponent,
    StartScreenComponent,
    MuseumHudComponent,
    ExhibitModalComponent,
    EraCompleteOverlayComponent,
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
          (start)="state.startJourney()"
          (toggleFullscreen)="toggleFullscreen()"
        />
      }

      @if (state.screen() === 'exploring' || state.screen() === 'inspecting') {
        <app-museum-hud
          [era]="state.era()"
          [visitedIds]="state.visitedIds()"
          [nearbyExhibit]="state.screen() === 'exploring' ? state.nearbyExhibit() : null"
          [isFullscreen]="isFullscreen()"
          (interact)="state.triggerInteractFromUi()"
          (restart)="state.restartExperience()"
          (toggleFullscreen)="toggleFullscreen()"
        />
      }

      @if (state.screen() === 'inspecting' && state.activeExhibit(); as exhibit) {
        <app-exhibit-modal
          [exhibit]="exhibit"
          [isLastVisit]="state.allVisited()"
          (close)="state.closeExhibit()"
        />
      }

      @if (state.screen() === 'completed') {
        <app-era-complete-overlay
          [era]="state.era()"
          (restart)="state.restartExperience()"
          (backToStart)="state.returnToStart()"
        />
      }
    </main>
  `,
  styles: [
    `
      .museum-viewport {
        position: relative;
        width: 100vw;
        height: 100vh;
        overflow: hidden;
        background: #0a0e12;
      }

      .error-banner {
        position: absolute;
        top: 16px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 50;
        padding: 10px 18px;
        background: rgba(224, 90, 79, 0.94);
        color: #ffffff;
        font-family: var(--ce-font-mono);
        font-size: 13px;
      }
    `,
  ],
})
export class MuseumShellComponent {
  readonly state = inject(MuseumStateService);
  readonly isFullscreen = signal<boolean>(false);

  @HostListener('window:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }

    const current = this.state.screen();
    if (current === 'inspecting') {
      event.preventDefault();
      this.state.closeExhibit();
    } else if (current === 'exploring' || current === 'completed') {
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
}
