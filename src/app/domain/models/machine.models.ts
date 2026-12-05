import { CharacterId } from './character.models';

export type MachineId = 'machine-1' | 'machine-2' | 'machine-3' | 'machine-4' | 'machine-5';

export type MachineStatus = 'CRITICAL' | 'PARTIAL' | 'STABILIZED';

export type MachineStage = 'briefing' | 'attack' | 'defense' | 'brazil';

export type MinigameKind = 'attack' | 'defense' | 'brazil';

export type ArenaDiagnosticTag =
  | 'CLEAN_CONTAINMENT'
  | 'CHANNEL_EAVESDROPPED'
  | 'MEMORY_EXPOSED'
  | 'EXPONENTIAL_SPREAD'
  | 'UNPROTECTED_EXPANSION'
  | 'FALSE_POSITIVE_OVERBLOCK'
  | 'FALSE_NEGATIVE_BREACH'
  | 'WRONG_COUNTERMEASURE'
  | 'LATERAL_ENCRYPTION'
  | 'MED_DELAY'
  | 'SCALE_TIMEOUT';

export interface SocDecisionOption {
  readonly id: string;
  readonly label: string;
  readonly correct: boolean;
  readonly rationale: string;
}

export interface SocDecisionChallenge {
  readonly prompt: string;
  readonly bonusPoints: number;
  readonly options: readonly SocDecisionOption[];
}

export interface HistoricalReference {
  readonly label: string;
  readonly institution: string;
  readonly reference: string;
}

export interface FeedbackCardData {
  readonly kind: MinigameKind;
  readonly passed: boolean;
  readonly verdictBadge: string;
  readonly responseTimeMs: number;
  readonly pointsAwarded: number;
  readonly whatHappened: string;
  readonly historicalContext: string;
  readonly studyReference: HistoricalReference;
  readonly diagnosticTag?: ArenaDiagnosticTag;
  readonly diagnosticTitle?: string;
  readonly diagnosticExplanation?: string;
  readonly presentBridge?: string;
  readonly apaInsight?: string;
  readonly socDecision?: SocDecisionChallenge;
}

export interface MinigameEvaluationResult {
  readonly passed: boolean;
  readonly score: number;
  readonly feedback: FeedbackCardData;
}

export interface StageAttemptRecord {
  readonly machineId: MachineId;
  readonly kind: MinigameKind;
  readonly passed: boolean;
  readonly attempts: number;
  readonly responseTimeMs: number;
  readonly pointsAwarded: number;
  readonly timestampIso: string;
}

export interface MachineProgress {
  readonly machineId: MachineId;
  readonly attackCompleted: boolean;
  readonly defenseCompleted: boolean;
  readonly brazilCompleted: boolean;
  readonly totalPoints: number;
  readonly totalAttempts: number;
  readonly successfulAttempts: number;
}

export interface AnalystProfile {
  readonly nickname: string;
  readonly registrationId: string;
  readonly characterId: CharacterId;
}

export interface EraAuditSummary {
  readonly machineId: MachineId;
  readonly code: string;
  readonly period: string;
  readonly title: string;
  readonly status: MachineStatus;
  readonly points: number;
  readonly precisionPercent: number;
  readonly brazilMilestoneTitle: string;
  readonly brazilUnlocked: boolean;
}

export interface AuditReportSummary {
  readonly analyst: AnalystProfile;
  readonly totalScore: number;
  readonly overallPrecisionPercent: number;
  readonly stabilizedCount: number;
  readonly totalMachines: number;
  readonly brazilMilestonesUnlocked: number;
  readonly eras: readonly EraAuditSummary[];
}

export interface MachineDefinition {
  readonly id: MachineId;
  readonly order: number;
  readonly code: string;
  readonly shortPeriod: string;
  readonly period: string;
  readonly title: string;
  readonly visualScenario: string;
  readonly briefing: string;
  readonly objective: string;
  readonly attackTitle: string;
  readonly attackSummary: string;
  readonly defenseTitle: string;
  readonly defenseSummary: string;
  readonly brazilTitle: string;
  readonly brazilSummary: string;
  readonly implemented: boolean;
  readonly worldX: number;
  readonly textureKey: string;
  readonly accentColor: number;
}

export interface MachineHubSyncState {
  readonly machineId: MachineId;
  readonly status: MachineStatus;
  readonly locked: boolean;
  readonly completedStages: number;
}
