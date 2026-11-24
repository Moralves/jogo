import { computed, Injectable, signal } from '@angular/core';
import { DEFAULT_ERA_ID, getEraDefinition } from '../../../game/data/eras.registry';
import { EraDefinition, ExhibitDefinition } from '../../../game/data/era.models';
import { gameEventBus } from '../../../game/events/game-event-bus';

export type MuseumScreenState = 'start' | 'exploring' | 'inspecting' | 'completed';

@Injectable({ providedIn: 'root' })
export class MuseumStateService {
  private readonly eraIdSignal = signal<string>(DEFAULT_ERA_ID);
  private readonly screenSignal = signal<MuseumScreenState>('start');
  private readonly sceneReadySignal = signal<boolean>(false);
  private readonly nearbyExhibitSignal = signal<ExhibitDefinition | null>(null);
  private readonly activeExhibitSignal = signal<ExhibitDefinition | null>(null);
  private readonly visitedIdsSignal = signal<readonly string[]>([]);
  private readonly assetErrorSignal = signal<string | null>(null);

  readonly era = computed<EraDefinition>(() => getEraDefinition(this.eraIdSignal()));
  readonly screen = this.screenSignal.asReadonly();
  readonly sceneReady = this.sceneReadySignal.asReadonly();
  readonly nearbyExhibit = this.nearbyExhibitSignal.asReadonly();
  readonly activeExhibit = this.activeExhibitSignal.asReadonly();
  readonly visitedIds = this.visitedIdsSignal.asReadonly();
  readonly assetError = this.assetErrorSignal.asReadonly();

  readonly totalExhibits = computed<number>(() => this.era().exhibits.length);
  readonly visitedCount = computed<number>(() => this.visitedIdsSignal().length);
  readonly allVisited = computed<boolean>(
    () => this.totalExhibits() > 0 && this.visitedCount() >= this.totalExhibits()
  );
  readonly progressPercent = computed<number>(() =>
    this.totalExhibits() === 0
      ? 0
      : Math.round((this.visitedCount() / this.totalExhibits()) * 100)
  );

  markSceneReady(): void {
    this.sceneReadySignal.set(true);
    const shouldLock = this.screenSignal() !== 'exploring';
    gameEventBus.emit('ui:set-input-locked', { locked: shouldLock });
    gameEventBus.emit('ui:mark-visited', { visitedIds: this.visitedIdsSignal() });
  }

  reportAssetError(message: string): void {
    this.assetErrorSignal.set(message);
  }

  startJourney(): void {
    this.activeExhibitSignal.set(null);
    this.screenSignal.set('exploring');
    gameEventBus.emit('ui:set-input-locked', { locked: false });
  }

  returnToStart(): void {
    this.activeExhibitSignal.set(null);
    this.screenSignal.set('start');
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  setNearbyExhibit(exhibit: ExhibitDefinition | null): void {
    this.nearbyExhibitSignal.set(exhibit);
  }

  openExhibitById(exhibitId: string): void {
    const exhibit = this.era().exhibits.find((item) => item.id === exhibitId);
    if (!exhibit) {
      return;
    }

    const currentVisited = this.visitedIdsSignal();
    const nextVisited = currentVisited.includes(exhibit.id)
      ? currentVisited
      : [...currentVisited, exhibit.id];

    this.visitedIdsSignal.set(nextVisited);
    this.activeExhibitSignal.set(exhibit);
    this.screenSignal.set('inspecting');

    gameEventBus.emit('ui:set-input-locked', { locked: true });
    gameEventBus.emit('ui:mark-visited', { visitedIds: nextVisited });
  }

  closeExhibit(): void {
    if (this.screenSignal() !== 'inspecting') {
      return;
    }

    this.activeExhibitSignal.set(null);

    if (this.allVisited()) {
      this.screenSignal.set('completed');
      gameEventBus.emit('ui:set-input-locked', { locked: true });
    } else {
      this.screenSignal.set('exploring');
      gameEventBus.emit('ui:set-input-locked', { locked: false });
    }
  }

  openCompletionSummary(): void {
    this.activeExhibitSignal.set(null);
    this.screenSignal.set('completed');
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  triggerInteractFromUi(): void {
    if (this.screenSignal() === 'exploring' && this.nearbyExhibitSignal()) {
      gameEventBus.emit('ui:trigger-interact', undefined);
    }
  }

  restartExperience(): void {
    this.visitedIdsSignal.set([]);
    this.activeExhibitSignal.set(null);
    this.nearbyExhibitSignal.set(null);
    this.screenSignal.set('exploring');
    gameEventBus.emit('ui:restart-era', { eraId: this.era().id });
    gameEventBus.emit('ui:set-input-locked', { locked: false });
  }

  isVisited(exhibitId: string): boolean {
    return this.visitedIdsSignal().includes(exhibitId);
  }
}
