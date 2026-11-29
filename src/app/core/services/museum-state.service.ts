import { computed, inject, Injectable, signal } from '@angular/core';
import { MACHINES_DATA } from '../../domain/data/machines.data';
import {
  AnalystProfile,
  AuditReportSummary,
  FeedbackCardData,
  MachineDefinition,
  MachineHubSyncState,
  MachineId,
  MachineProgress,
  MachineStage,
  MinigameEvaluationResult,
  MinigameKind,
} from '../../domain/models/machine.models';
import {
  computeAuditReport,
  computeMachineStatus,
  countCompletedStages,
  createInitialMachineProgress,
  isMachineUnlocked,
} from '../../domain/pure/scoring.pure';
import { DEFAULT_ERA_ID, getEraDefinition } from '../../../game/data/eras.registry';
import { EraDefinition, ExhibitDefinition } from '../../../game/data/era.models';
import { gameEventBus } from '../../../game/events/game-event-bus';
import { AnalyticsApiService } from './analytics-api.service';
import { TelemetryService } from './telemetry.service';

export type MuseumScreenState = 'start' | 'exploring' | 'inspecting' | 'completed';

function createInitialProgressMap(): Readonly<Record<MachineId, MachineProgress>> {
  return {
    'machine-1': createInitialMachineProgress('machine-1'),
    'machine-2': createInitialMachineProgress('machine-2'),
    'machine-3': createInitialMachineProgress('machine-3'),
    'machine-4': createInitialMachineProgress('machine-4'),
    'machine-5': createInitialMachineProgress('machine-5'),
  };
}

@Injectable({ providedIn: 'root' })
export class MuseumStateService {
  private readonly telemetry = inject(TelemetryService);
  private readonly analyticsApi = inject(AnalyticsApiService);

  private readonly eraIdSignal = signal<string>(DEFAULT_ERA_ID);
  private readonly screenSignal = signal<MuseumScreenState>('start');
  private readonly sceneReadySignal = signal<boolean>(false);
  private readonly nearbyExhibitSignal = signal<ExhibitDefinition | null>(null);
  private readonly assetErrorSignal = signal<string | null>(null);

  private readonly analystSignal = signal<AnalystProfile>({
    nickname: '',
    registrationId: 'SOC',
  });
  private readonly freeModeSignal = signal<boolean>(false);
  private readonly progressMapSignal = signal<Readonly<Record<MachineId, MachineProgress>>>(
    createInitialProgressMap()
  );
  private readonly activeMachineIdSignal = signal<MachineId | null>(null);
  private readonly activeStageSignal = signal<MachineStage>('briefing');
  private readonly activeFeedbackSignal = signal<FeedbackCardData | null>(null);
  private readonly lockedNoticeSignal = signal<string | null>(null);
  private readonly apiReportOpenSignal = signal<boolean>(false);

  private machineEnteredAt = 0;
  private briefingEnteredAt = 0;

  readonly era = computed<EraDefinition>(() => getEraDefinition(this.eraIdSignal()));
  readonly machines = signal<readonly MachineDefinition[]>(MACHINES_DATA).asReadonly();
  readonly screen = this.screenSignal.asReadonly();
  readonly sceneReady = this.sceneReadySignal.asReadonly();
  readonly nearbyExhibit = this.nearbyExhibitSignal.asReadonly();
  readonly assetError = this.assetErrorSignal.asReadonly();
  readonly analyst = this.analystSignal.asReadonly();
  readonly freeMode = this.freeModeSignal.asReadonly();
  readonly progressMap = this.progressMapSignal.asReadonly();
  readonly activeStage = this.activeStageSignal.asReadonly();
  readonly activeFeedback = this.activeFeedbackSignal.asReadonly();
  readonly lockedNotice = this.lockedNoticeSignal.asReadonly();
  readonly apiReportOpen = this.apiReportOpenSignal.asReadonly();

  readonly activeMachine = computed<MachineDefinition | null>(() => {
    const id = this.activeMachineIdSignal();
    return id ? (MACHINES_DATA.find((m) => m.id === id) ?? null) : null;
  });

  readonly activeMachineProgress = computed<MachineProgress | null>(() => {
    const id = this.activeMachineIdSignal();
    return id ? this.progressMapSignal()[id] : null;
  });

  readonly hubSyncStates = computed<readonly MachineHubSyncState[]>(() => {
    const progress = this.progressMapSignal();
    const free = this.freeModeSignal();
    return MACHINES_DATA.map((machine) => {
      const itemProgress = progress[machine.id];
      return {
        machineId: machine.id,
        status: computeMachineStatus(itemProgress),
        locked: !isMachineUnlocked(machine.order, free, MACHINES_DATA, progress),
        completedStages: countCompletedStages(itemProgress),
      };
    });
  });

  readonly visitedIds = computed<readonly string[]>(() =>
    this.hubSyncStates()
      .filter((item) => item.status === 'STABILIZED')
      .map((item) => item.machineId)
  );

  readonly auditReport = computed<AuditReportSummary>(() =>
    computeAuditReport(this.analystSignal(), MACHINES_DATA, this.progressMapSignal())
  );

  readonly telemetryEventCount = computed<number>(() => this.telemetry.events().length);

  markSceneReady(): void {
    this.sceneReadySignal.set(true);
    const shouldLock = this.screenSignal() !== 'exploring' || this.apiReportOpenSignal();
    gameEventBus.emit('ui:set-input-locked', { locked: shouldLock });
    this.syncHubToPhaser();
  }

  reportAssetError(message: string): void {
    this.assetErrorSignal.set(message);
  }

  startJourney(playerName: string, freeMode?: boolean): void {
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      return;
    }

    const normalized: AnalystProfile = {
      nickname: trimmedName,
      registrationId: 'SOC',
    };
    this.analystSignal.set(normalized);
    this.telemetry.setAnalyst(normalized);

    if (typeof freeMode === 'boolean') {
      this.freeModeSignal.set(freeMode);
    }

    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.lockedNoticeSignal.set(null);
    this.apiReportOpenSignal.set(false);
    this.screenSignal.set('exploring');

    this.analyticsApi.clearSession();
    void this.analyticsApi.startSession(trimmedName);

    this.telemetry.track('session_started', { freeMode: this.freeModeSignal() });
    this.syncHubToPhaser();
    gameEventBus.emit('ui:set-input-locked', { locked: false });
  }

  openApiReportMenu(): void {
    this.apiReportOpenSignal.set(true);
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  closeApiReportMenu(): void {
    this.apiReportOpenSignal.set(false);
    if (this.screenSignal() === 'exploring') {
      gameEventBus.emit('ui:set-input-locked', { locked: false });
    }
  }

  toggleFreeMode(): void {
    this.freeModeSignal.update((current) => !current);
    this.lockedNoticeSignal.set(null);
    this.syncHubToPhaser();
  }

  returnToStart(): void {
    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.lockedNoticeSignal.set(null);
    this.apiReportOpenSignal.set(false);
    this.screenSignal.set('start');
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  setNearbyExhibit(exhibit: ExhibitDefinition | null): void {
    this.nearbyExhibitSignal.set(exhibit);
    if (!exhibit) {
      this.lockedNoticeSignal.set(null);
    }
  }

  isMachineCurrentlyUnlocked(machineId: MachineId): boolean {
    const machine = MACHINES_DATA.find((m) => m.id === machineId);
    if (!machine) {
      return false;
    }
    return isMachineUnlocked(
      machine.order,
      this.freeModeSignal(),
      MACHINES_DATA,
      this.progressMapSignal()
    );
  }

  openExhibitById(exhibitId: string): void {
    const machine = MACHINES_DATA.find((item) => item.id === exhibitId);
    if (!machine) {
      return;
    }

    if (!this.isMachineCurrentlyUnlocked(machine.id)) {
      this.lockedNoticeSignal.set(
        `${machine.code} bloqueada: estabilize a Máquina 0${machine.order - 1} ou ative o Modo Livre.`
      );
      return;
    }

    this.lockedNoticeSignal.set(null);
    this.activeMachineIdSignal.set(machine.id);
    this.activeStageSignal.set('briefing');
    this.activeFeedbackSignal.set(null);
    this.screenSignal.set('inspecting');

    const now = Date.now();
    this.machineEnteredAt = now;
    this.briefingEnteredAt = now;

    this.telemetry.track('machine_opened', { machineId: machine.id });
    void this.analyticsApi.recordActivity(this.analystSignal().nickname, {
      phaseCode: machine.id,
      phaseName: `${machine.code} — ${machine.title}`,
      stage: 'briefing',
      actionType: 'phase_entered',
      durationMs: 0,
      passed: true,
      pointsAwarded: 0,
      attempts: 1,
    });
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  setStage(stage: MachineStage): void {
    const previous = this.activeStageSignal();
    const machine = this.activeMachine();
    if (machine && previous === 'briefing' && stage !== 'briefing' && this.briefingEnteredAt > 0) {
      const briefingDuration = Math.max(200, Date.now() - this.briefingEnteredAt);
      this.briefingEnteredAt = 0;
      void this.analyticsApi.recordActivity(this.analystSignal().nickname, {
        phaseCode: machine.id,
        phaseName: `${machine.code} — ${machine.title}`,
        stage: 'briefing',
        actionType: 'briefing_completed',
        durationMs: briefingDuration,
        passed: true,
        pointsAwarded: 0,
        attempts: 1,
      });
    }

    this.activeFeedbackSignal.set(null);
    this.activeStageSignal.set(stage);
  }

  recordStageEvaluation(
    machineId: MachineId,
    kind: MinigameKind,
    result: MinigameEvaluationResult
  ): void {
    const prevMap = this.progressMapSignal();
    const prev = prevMap[machineId];

    const alreadyCompleted =
      (kind === 'attack' && prev.attackCompleted) ||
      (kind === 'defense' && prev.defenseCompleted) ||
      (kind === 'brazil' && prev.brazilCompleted);

    const pointsToAdd = result.passed && !alreadyCompleted ? result.score : 0;

    const updated: MachineProgress = {
      ...prev,
      attackCompleted: prev.attackCompleted || (kind === 'attack' && result.passed),
      defenseCompleted: prev.defenseCompleted || (kind === 'defense' && result.passed),
      brazilCompleted: prev.brazilCompleted || (kind === 'brazil' && result.passed),
      totalPoints: prev.totalPoints + pointsToAdd,
      totalAttempts: prev.totalAttempts + 1,
      successfulAttempts: prev.successfulAttempts + (result.passed ? 1 : 0),
    };

    const nextMap: Record<MachineId, MachineProgress> = {
      ...prevMap,
      [machineId]: updated,
    };

    const wasStabilized = computeMachineStatus(prev) === 'STABILIZED';
    const isNowStabilized = computeMachineStatus(updated) === 'STABILIZED';

    this.progressMapSignal.set(nextMap);
    this.activeFeedbackSignal.set(result.feedback);

    const machine = MACHINES_DATA.find((m) => m.id === machineId);
    const phaseName = machine ? `${machine.code} — ${machine.title}` : machineId;
    const playerName = this.analystSignal().nickname;

    this.telemetry.track('stage_attempt', {
      machineId,
      stageKind: kind,
      passed: result.passed,
      responseTimeMs: result.feedback.responseTimeMs,
      pointsAwarded: pointsToAdd,
    });

    void this.analyticsApi.recordActivity(playerName, {
      phaseCode: machineId,
      phaseName,
      stage: kind,
      actionType: 'stage_attempt',
      durationMs: result.feedback.responseTimeMs,
      passed: result.passed,
      pointsAwarded: pointsToAdd,
      attempts: updated.totalAttempts,
    });

    if (!wasStabilized && isNowStabilized) {
      this.telemetry.track('machine_stabilized', { machineId });
      const totalPhaseDuration =
        this.machineEnteredAt > 0 ? Math.max(500, Date.now() - this.machineEnteredAt) : 0;
      void this.analyticsApi.recordActivity(playerName, {
        phaseCode: machineId,
        phaseName,
        stage: 'phase_complete',
        actionType: 'phase_stabilized',
        durationMs: totalPhaseDuration,
        passed: true,
        pointsAwarded: updated.totalPoints,
        attempts: updated.totalAttempts,
      });
    }

    this.syncHubToPhaser();
  }

  continueAfterFeedback(): void {
    const feedback = this.activeFeedbackSignal();
    if (!feedback) {
      return;
    }

    this.activeFeedbackSignal.set(null);

    if (!feedback.passed) {
      return;
    }

    if (feedback.kind === 'attack') {
      this.activeStageSignal.set('defense');
    } else if (feedback.kind === 'defense') {
      this.activeStageSignal.set('brazil');
    } else {
      this.closeExhibit();
    }
  }

  closeExhibit(): void {
    if (this.screenSignal() !== 'inspecting') {
      return;
    }

    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);

    const report = this.auditReport();
    if (report.stabilizedCount === report.totalMachines) {
      this.openCompletionSummary();
    } else {
      this.screenSignal.set('exploring');
      gameEventBus.emit('ui:set-input-locked', { locked: false });
    }
  }

  openCompletionSummary(): void {
    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.screenSignal.set('completed');
    this.telemetry.track('audit_report_viewed');
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  returnToHubFromReport(): void {
    this.screenSignal.set('exploring');
    gameEventBus.emit('ui:set-input-locked', { locked: false });
  }

  triggerInteractFromUi(): void {
    if (this.screenSignal() === 'exploring' && this.nearbyExhibitSignal()) {
      gameEventBus.emit('ui:trigger-interact', undefined);
    }
  }

  exportTelemetryJson(): string {
    return this.telemetry.exportAsJson();
  }

  restartExperience(): void {
    this.progressMapSignal.set(createInitialProgressMap());
    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.nearbyExhibitSignal.set(null);
    this.lockedNoticeSignal.set(null);
    this.apiReportOpenSignal.set(false);
    this.screenSignal.set('exploring');

    const playerName = this.analystSignal().nickname;
    if (playerName) {
      this.analyticsApi.clearSession();
      void this.analyticsApi.startSession(playerName);
    }

    this.telemetry.track('session_restarted');
    gameEventBus.emit('ui:restart-era', { eraId: this.era().id });
    this.syncHubToPhaser();
    gameEventBus.emit('ui:set-input-locked', { locked: false });
  }

  private syncHubToPhaser(): void {
    gameEventBus.emit('ui:mark-visited', { visitedIds: this.visitedIds() });
    gameEventBus.emit('ui:sync-machine-statuses', { machines: this.hubSyncStates() });
  }
}
