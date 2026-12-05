import { computed, inject, Injectable, signal } from '@angular/core';
import { DEFAULT_CHARACTER_ID, getCharacterDefinition } from '../../domain/data/characters.data';
import { MACHINES_DATA } from '../../domain/data/machines.data';
import { CHRONO_SKILLS_DATA } from '../../domain/data/skills.data';
import {
  ArenaPrototypeId,
  buildArenaEvaluationResult,
  getBrazilGameByMachine,
  getPrototypeById,
  getWorldGameByMachine,
} from '../../domain/entities/arena-debrief';
import { CharacterDefinition, CharacterId } from '../../domain/models/character.models';
import {
  AnalystProfile,
  ArenaDiagnosticTag,
  AuditReportSummary,
  FeedbackCardData,
  MachineDefinition,
  MachineHubSyncState,
  MachineId,
  MachineProgress,
  MinigameEvaluationResult,
  MinigameKind,
} from '../../domain/models/machine.models';
import {
  ArenaSkillModifiers,
  ChronoSkillDefinition,
  SkillId,
  TravelerRankInfo,
} from '../../domain/models/skill.models';
import {
  computeAuditReport,
  computeMachineStatus,
  countCompletedStages,
  createInitialMachineProgress,
  isMachineUnlocked,
} from '../../domain/pure/scoring.pure';
import {
  canPurchaseSkill,
  computeArenaSkillModifiers,
  computeAvailableKnowledgePoints,
  computeSpentSkillPoints,
  computeTravelerRank,
} from '../../domain/pure/skills.pure';
import { DEFAULT_ERA_ID, getEraDefinition } from '../../../game/data/eras.registry';
import { EraDefinition, ExhibitDefinition } from '../../../game/data/era.models';
import { gameEventBus } from '../../../game/events/game-event-bus';
import { AnalyticsApiService } from './analytics-api.service';
import { TelemetryService } from './telemetry.service';

export type MuseumScreenState = 'start' | 'exploring' | 'inspecting' | 'playing-arena' | 'completed';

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
    characterId: DEFAULT_CHARACTER_ID,
  });
  private readonly freeModeSignal = signal<boolean>(false);
  private readonly progressMapSignal = signal<Readonly<Record<MachineId, MachineProgress>>>(
    createInitialProgressMap()
  );
  private readonly activeMachineIdSignal = signal<MachineId | null>(null);
  private readonly activePrototypeIdSignal = signal<ArenaPrototypeId>('m1-rotors');
  private readonly testedPrototypesSignal = signal<Readonly<Record<string, 'passed' | 'failed'>>>({});
  private readonly activeFeedbackSignal = signal<FeedbackCardData | null>(null);
  private readonly lockedNoticeSignal = signal<string | null>(null);
  private readonly apiReportOpenSignal = signal<boolean>(false);
  private readonly arenaPausedSignal = signal<boolean>(false);
  private readonly unlockedSkillsSignal = signal<readonly SkillId[]>([]);
  private readonly skillLabOpenSignal = signal<boolean>(false);

  private machineEnteredAt = 0;
  private briefingEnteredAt = 0;
  private arenaAttemptsByKey: Record<string, number> = {};

  readonly era = computed<EraDefinition>(() => getEraDefinition(this.eraIdSignal()));
  readonly machines = signal<readonly MachineDefinition[]>(MACHINES_DATA).asReadonly();
  readonly screen = this.screenSignal.asReadonly();
  readonly sceneReady = this.sceneReadySignal.asReadonly();
  readonly nearbyExhibit = this.nearbyExhibitSignal.asReadonly();
  readonly assetError = this.assetErrorSignal.asReadonly();
  readonly analyst = this.analystSignal.asReadonly();
  readonly selectedCharacter = computed<CharacterDefinition>(() =>
    getCharacterDefinition(this.analystSignal().characterId)
  );
  readonly freeMode = this.freeModeSignal.asReadonly();
  readonly progressMap = this.progressMapSignal.asReadonly();
  readonly activePrototypeId = this.activePrototypeIdSignal.asReadonly();
  readonly testedPrototypes = this.testedPrototypesSignal.asReadonly();
  readonly activeFeedback = this.activeFeedbackSignal.asReadonly();
  readonly lockedNotice = this.lockedNoticeSignal.asReadonly();
  readonly apiReportOpen = this.apiReportOpenSignal.asReadonly();
  readonly arenaPaused = this.arenaPausedSignal.asReadonly();
  readonly chronoSkills = signal<readonly ChronoSkillDefinition[]>(CHRONO_SKILLS_DATA).asReadonly();
  readonly unlockedSkills = this.unlockedSkillsSignal.asReadonly();
  readonly skillLabOpen = this.skillLabOpenSignal.asReadonly();
  readonly activeArenaDefinition = computed(() =>
    getPrototypeById(this.activePrototypeIdSignal())
  );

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

  readonly skillModifiers = computed<ArenaSkillModifiers>(() =>
    computeArenaSkillModifiers(this.unlockedSkillsSignal())
  );

  readonly spentSkillPoints = computed<number>(() =>
    computeSpentSkillPoints(this.unlockedSkillsSignal())
  );

  readonly availableKnowledgePoints = computed<number>(() =>
    computeAvailableKnowledgePoints(
      this.auditReport().totalScore,
      this.unlockedSkillsSignal(),
      this.freeModeSignal()
    )
  );

  readonly travelerRank = computed<TravelerRankInfo>(() =>
    computeTravelerRank(this.unlockedSkillsSignal().length, this.auditReport().totalScore)
  );

  readonly telemetryEventCount = computed<number>(() => this.telemetry.events().length);

  markSceneReady(): void {
    this.sceneReadySignal.set(true);
    const shouldLock =
      this.screenSignal() !== 'exploring' ||
      this.apiReportOpenSignal() ||
      this.skillLabOpenSignal();
    gameEventBus.emit('ui:set-character', { characterId: this.analystSignal().characterId });
    gameEventBus.emit('ui:set-input-locked', { locked: shouldLock });
    this.syncHubToPhaser();
  }

  selectCharacter(characterId: CharacterId): void {
    this.analystSignal.update((current) => ({
      ...current,
      characterId,
    }));
    gameEventBus.emit('ui:set-character', { characterId });
  }

  reportAssetError(message: string): void {
    this.assetErrorSignal.set(message);
  }

  startJourney(
    playerName: string,
    characterId: CharacterId = this.analystSignal().characterId,
    freeMode?: boolean
  ): void {
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      return;
    }

    const normalized: AnalystProfile = {
      nickname: trimmedName,
      registrationId: 'SOC',
      characterId,
    };
    this.analystSignal.set(normalized);
    this.telemetry.setAnalyst(normalized);
    gameEventBus.emit('ui:set-character', { characterId });

    if (typeof freeMode === 'boolean') {
      this.freeModeSignal.set(freeMode);
    }

    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.lockedNoticeSignal.set(null);
    this.apiReportOpenSignal.set(false);
    this.skillLabOpenSignal.set(false);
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
    if (this.screenSignal() === 'exploring' && !this.skillLabOpenSignal()) {
      gameEventBus.emit('ui:set-input-locked', { locked: false });
    }
  }

  openSkillLab(): void {
    this.skillLabOpenSignal.set(true);
    gameEventBus.emit('ui:set-input-locked', { locked: true });
  }

  closeSkillLab(): void {
    this.skillLabOpenSignal.set(false);
    if (this.screenSignal() === 'exploring' && !this.apiReportOpenSignal()) {
      gameEventBus.emit('ui:set-input-locked', { locked: false });
    }
  }

  purchaseSkill(skillId: SkillId): boolean {
    const unlocked = this.unlockedSkillsSignal();
    const available = this.availableKnowledgePoints();
    if (!canPurchaseSkill(skillId, available, unlocked)) {
      return false;
    }
    const nextUnlocked: readonly SkillId[] = [...unlocked, skillId];
    this.unlockedSkillsSignal.set(nextUnlocked);
    this.telemetry.track('skill_unlocked', { skillId, totalUnlocked: nextUnlocked.length });
    this.syncHubToPhaser();
    return true;
  }

  toggleFreeMode(): void {
    this.freeModeSignal.update((current) => !current);
    this.lockedNoticeSignal.set(null);
    this.syncHubToPhaser();
  }

  focusMachineInFreeMode(machineId: MachineId): void {
    if (!this.freeModeSignal()) {
      return;
    }
    this.apiReportOpenSignal.set(false);
    gameEventBus.emit('ui:focus-machine', { machineId });
    this.openExhibitById(machineId);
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
    this.activePrototypeIdSignal.set(getWorldGameByMachine(machine.id).id);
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

  selectPrototype(prototypeId: ArenaPrototypeId): void {
    this.activePrototypeIdSignal.set(prototypeId);
    this.activeFeedbackSignal.set(null);
  }

  launchArena(prototypeId?: ArenaPrototypeId): void {
    const targetId = prototypeId ?? this.activePrototypeIdSignal();
    const proto = getPrototypeById(targetId);
    this.activeMachineIdSignal.set(proto.machineId);
    this.activePrototypeIdSignal.set(proto.id);
    this.arenaPausedSignal.set(false);
    this.skillLabOpenSignal.set(false);
    this.activeFeedbackSignal.set(null);

    const machine = this.activeMachine();
    if (machine && this.briefingEnteredAt > 0) {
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

    this.screenSignal.set('playing-arena');
    gameEventBus.emit('ui:start-arena', {
      prototypeId: proto.id,
      characterId: this.analystSignal().characterId,
      unlockedSkillIds: this.unlockedSkillsSignal(),
      modifiers: this.skillModifiers(),
    });
  }

  pauseArena(): void {
    if (this.screenSignal() !== 'playing-arena' || this.arenaPausedSignal()) {
      return;
    }
    this.arenaPausedSignal.set(true);
    gameEventBus.emit('ui:set-arena-paused', { paused: true });
  }

  resumeArena(): void {
    if (this.screenSignal() !== 'playing-arena' || !this.arenaPausedSignal()) {
      return;
    }
    this.arenaPausedSignal.set(false);
    gameEventBus.emit('ui:set-arena-paused', { paused: false });
  }

  toggleArenaPause(): void {
    if (this.arenaPausedSignal()) {
      this.resumeArena();
    } else {
      this.pauseArena();
    }
  }

  restartActiveArena(): void {
    if (this.screenSignal() !== 'playing-arena') {
      return;
    }
    this.arenaPausedSignal.set(false);
    gameEventBus.emit('ui:set-arena-paused', { paused: false });
    gameEventBus.emit('ui:restart-arena', undefined);
  }

  confirmExitArenaToHub(): void {
    if (this.screenSignal() !== 'playing-arena') {
      return;
    }
    this.arenaPausedSignal.set(false);
    gameEventBus.emit('ui:abort-arena', undefined);
    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.screenSignal.set('exploring');
    gameEventBus.emit('ui:set-input-locked', { locked: false });
  }

  handleArenaFinished(payload: {
    readonly machineId: MachineId;
    readonly prototypeId: ArenaPrototypeId;
    readonly kind: 'attack' | 'defense' | 'brazil';
    readonly passed: boolean;
    readonly scoreBonus: number;
    readonly responseTimeMs: number;
    readonly summaryMetric: string;
    readonly diagnosticTag?: ArenaDiagnosticTag;
  }): void {
    const attempts = (this.arenaAttemptsByKey[payload.prototypeId] ?? 0) + 1;
    this.arenaAttemptsByKey[payload.prototypeId] = attempts;

    this.testedPrototypesSignal.update((current) => ({
      ...current,
      [payload.prototypeId]:
        current[payload.prototypeId] === 'passed'
          ? 'passed'
          : payload.passed
            ? 'passed'
            : 'failed',
    }));

    const result = buildArenaEvaluationResult({
      prototypeId: payload.prototypeId,
      passed: payload.passed,
      scoreBonus: payload.scoreBonus,
      responseTimeMs: payload.responseTimeMs,
      attempts,
      summaryMetric: payload.summaryMetric,
      diagnosticTag: payload.diagnosticTag,
    });

    this.arenaPausedSignal.set(false);
    this.activeMachineIdSignal.set(payload.machineId);
    this.activePrototypeIdSignal.set(payload.prototypeId);
    this.screenSignal.set('inspecting');
    gameEventBus.emit('ui:set-input-locked', { locked: true });
    this.recordStageEvaluation(payload.machineId, payload.kind, result);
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

    const rawPoints = result.passed && !alreadyCompleted ? result.score : 0;
    const pointsToAdd = Math.round(rawPoints * this.skillModifiers().scoreMultiplier);

    const updated: MachineProgress = {
      ...prev,
      attackCompleted:
        prev.attackCompleted || ((kind === 'attack' || kind === 'defense') && result.passed),
      defenseCompleted:
        prev.defenseCompleted || ((kind === 'attack' || kind === 'defense') && result.passed),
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

  awardDecisionBonus(points: number): void {
    const activeMachineId = this.activeMachineIdSignal();
    if (!activeMachineId || points <= 0) {
      return;
    }
    this.progressMapSignal.update((prevMap) => {
      const current = prevMap[activeMachineId];
      return {
        ...prevMap,
        [activeMachineId]: {
          ...current,
          totalPoints: current.totalPoints + points,
        },
      };
    });
    this.telemetry.track('soc_decision_validated', { machineId: activeMachineId, pointsAwarded: points });
  }

  replayAfterFeedback(): void {
    const feedback = this.activeFeedbackSignal();
    this.activeFeedbackSignal.set(null);
    if (!feedback) {
      return;
    }
    this.launchArena(this.activePrototypeIdSignal());
  }

  continueAfterFeedback(): void {
    const feedback = this.activeFeedbackSignal();
    if (!feedback) {
      return;
    }

    this.activeFeedbackSignal.set(null);
    const activeMachine = this.activeMachine();
    const activeProgress = this.activeMachineProgress();

    if (
      activeProgress &&
      (activeProgress.attackCompleted || activeProgress.defenseCompleted) &&
      activeProgress.brazilCompleted
    ) {
      this.closeExhibit();
      return;
    }

    if (activeMachine && feedback.passed && activeProgress && !activeProgress.brazilCompleted) {
      this.activePrototypeIdSignal.set(getBrazilGameByMachine(activeMachine.id).id);
      return;
    }

    if (
      activeMachine &&
      feedback.kind === 'brazil' &&
      feedback.passed &&
      activeProgress &&
      !activeProgress.attackCompleted &&
      !activeProgress.defenseCompleted
    ) {
      this.activePrototypeIdSignal.set(getWorldGameByMachine(activeMachine.id).id);
      return;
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
    this.arenaAttemptsByKey = {};
    this.testedPrototypesSignal.set({});
    this.activeMachineIdSignal.set(null);
    this.activeFeedbackSignal.set(null);
    this.nearbyExhibitSignal.set(null);
    this.lockedNoticeSignal.set(null);
    this.apiReportOpenSignal.set(false);
    this.skillLabOpenSignal.set(false);
    this.unlockedSkillsSignal.set([]);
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
    gameEventBus.emit('ui:sync-skills', {
      unlockedSkillIds: this.unlockedSkillsSignal(),
      modifiers: this.skillModifiers(),
    });
  }
}
