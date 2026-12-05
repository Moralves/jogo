import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  NgZone,
  OnDestroy,
  ViewChild,
} from '@angular/core';
import Phaser from 'phaser';
import { createPhaserConfig } from '../../../../../game/config/phaser-config';
import { gameEventBus } from '../../../../../game/events/game-event-bus';
import { MuseumStateService } from '../../../../core/services/museum-state.service';

@Component({
  selector: 'app-phaser-stage',
  standalone: true,
  template: `<div #stageHost class="phaser-stage" data-testid="phaser-stage"></div>`,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }
      .phaser-stage {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #0a0e12;
      }
    `,
  ],
})
export class PhaserStageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('stageHost', { static: true })
  private readonly stageHost!: ElementRef<HTMLDivElement>;

  private readonly ngZone = inject(NgZone);
  private readonly state = inject(MuseumStateService);

  private game: Phaser.Game | null = null;
  private unsubscribers: (() => void)[] = [];

  ngAfterViewInit(): void {
    this.unsubscribers.push(
      gameEventBus.on('game:scene-ready', () => {
        this.ngZone.run(() => this.state.markSceneReady());
      }),
      gameEventBus.on('game:asset-error', ({ key, url }) => {
        this.ngZone.run(() =>
          this.state.reportAssetError(`Falha ao carregar asset "${key}" (${url})`)
        );
      }),
      gameEventBus.on('game:proximity-changed', ({ exhibit }) => {
        this.ngZone.run(() => this.state.setNearbyExhibit(exhibit));
      }),
      gameEventBus.on('game:exhibit-interact', ({ exhibitId }) => {
        this.ngZone.run(() => this.state.openExhibitById(exhibitId));
      }),
      gameEventBus.on('game:arena-finished', (payload) => {
        this.ngZone.run(() => this.state.handleArenaFinished(payload));
      })
    );

    // Run Phaser game loop completely outside Angular zone for 60 FPS without unnecessary change detection
    this.ngZone.runOutsideAngular(() => {
      const container = this.stageHost.nativeElement;
      container.innerHTML = '';
      this.game = new Phaser.Game(createPhaserConfig(container));
    });
  }

  ngOnDestroy(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
  }
}
