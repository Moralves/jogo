import {
  AnalystProfile,
  AuditReportSummary,
  EraAuditSummary,
  MachineDefinition,
  MachineId,
  MachineProgress,
  MachineStatus,
} from '../models/machine.models';

export function createInitialMachineProgress(machineId: MachineId): MachineProgress {
  return {
    machineId,
    attackCompleted: false,
    defenseCompleted: false,
    brazilCompleted: false,
    totalPoints: 0,
    totalAttempts: 0,
    successfulAttempts: 0,
  };
}

/**
 * Pure status derivation:
 * - STABILIZED: attack + defense + brazil completed (or core stabilized with bonus)
 * - PARTIAL: at least 1 minigame completed (attack or defense)
 * - CRITICAL: no minigames completed yet
 */
export function computeMachineStatus(progress: MachineProgress): MachineStatus {
  if (progress.attackCompleted && progress.defenseCompleted && progress.brazilCompleted) {
    return 'STABILIZED';
  }
  if (progress.attackCompleted || progress.defenseCompleted || progress.brazilCompleted) {
    return 'PARTIAL';
  }
  return 'CRITICAL';
}

export function countCompletedStages(progress: MachineProgress): number {
  return (
    (progress.attackCompleted ? 1 : 0) +
    (progress.defenseCompleted ? 1 : 0) +
    (progress.brazilCompleted ? 1 : 0)
  );
}

/**
 * Pure sequential unlock rule:
 * Machine 1 is always unlocked. In Free Mode (Modo Livre), all machines are unlocked.
 * Otherwise, machine N unlocks once machine N-1 reaches STABILIZED.
 */
export function isMachineUnlocked(
  machineOrder: number,
  freeMode: boolean,
  machines: readonly MachineDefinition[],
  progressById: Readonly<Record<MachineId, MachineProgress>>
): boolean {
  if (freeMode || machineOrder <= 1) {
    return true;
  }

  const previous = machines.find((item) => item.order === machineOrder - 1);
  if (!previous) {
    return true;
  }

  const prevProgress = progressById[previous.id];
  return prevProgress ? computeMachineStatus(prevProgress) === 'STABILIZED' : false;
}

/**
 * Pure scoring function for PLP:
 * Awards basePoints + speed bonus minus retry penalty, clamped to a minimum floor when passed.
 */
export function calculateStageScore(
  passed: boolean,
  attempts: number,
  responseTimeMs: number,
  basePoints = 100
): number {
  if (!passed) {
    return 0;
  }

  const retryPenalty = Math.max(0, attempts - 1) * 15;
  const speedBonus = responseTimeMs <= 20_000 ? 25 : responseTimeMs <= 45_000 ? 10 : 0;
  return Math.max(40, basePoints + speedBonus - retryPenalty);
}

export function computePrecisionPercent(successfulAttempts: number, totalAttempts: number): number {
  if (totalAttempts <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((successfulAttempts / totalAttempts) * 100));
}

export function computeAuditReport(
  analyst: AnalystProfile,
  machines: readonly MachineDefinition[],
  progressById: Readonly<Record<MachineId, MachineProgress>>
): AuditReportSummary {
  const eras: EraAuditSummary[] = machines.map((machine) => {
    const progress = progressById[machine.id] ?? createInitialMachineProgress(machine.id);
    const status = computeMachineStatus(progress);
    return {
      machineId: machine.id,
      code: machine.code,
      period: machine.period,
      title: machine.title,
      status,
      points: progress.totalPoints,
      precisionPercent: computePrecisionPercent(progress.successfulAttempts, progress.totalAttempts),
      brazilMilestoneTitle: machine.brazilTitle,
      brazilUnlocked: progress.brazilCompleted,
    };
  });

  const totalScore = eras.reduce((acc, era) => acc + era.points, 0);
  const stabilizedCount = eras.filter((era) => era.status === 'STABILIZED').length;
  const brazilMilestonesUnlocked = eras.filter((era) => era.brazilUnlocked).length;

  const totalAttempts = machines.reduce(
    (acc, m) => acc + (progressById[m.id]?.totalAttempts ?? 0),
    0
  );
  const totalSuccess = machines.reduce(
    (acc, m) => acc + (progressById[m.id]?.successfulAttempts ?? 0),
    0
  );

  return {
    analyst,
    totalScore,
    overallPrecisionPercent: computePrecisionPercent(totalSuccess, totalAttempts),
    stabilizedCount,
    totalMachines: machines.length,
    brazilMilestonesUnlocked,
    eras,
  };
}
