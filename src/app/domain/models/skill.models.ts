export type SkillId =
  | 'chrono-overclock'
  | 'chrono-dilation'
  | 'quantum-firewall'
  | 'zero-trust-aegis'
  | 'mastery-cipher';

export interface SkillModifierContribution {
  readonly speedBonusRatio?: number;
  readonly extraTimeSec?: number;
  readonly pulseRadiusBonusRatio?: number;
  readonly extraShieldCharges?: number;
  readonly startingCombo?: number;
  readonly scoreBonusRatio?: number;
}

export interface ChronoSkillDefinition {
  readonly id: SkillId;
  readonly code: string;
  readonly title: string;
  readonly eraOrigin: string;
  readonly costPoints: number;
  readonly effectBadge: string;
  readonly shortEffect: string;
  readonly historicalInspiration: string;
  readonly accentHex: string;
  readonly contribution: SkillModifierContribution;
}

export interface ArenaSkillModifiers {
  readonly speedMultiplier: number;
  readonly extraTimeSec: number;
  readonly pulseRadiusMultiplier: number;
  readonly extraShieldCharges: number;
  readonly startingCombo: number;
  readonly scoreMultiplier: number;
}

export const DEFAULT_ARENA_SKILL_MODIFIERS: ArenaSkillModifiers = {
  speedMultiplier: 1,
  extraTimeSec: 0,
  pulseRadiusMultiplier: 1,
  extraShieldCharges: 0,
  startingCombo: 0,
  scoreMultiplier: 1,
};

export interface TravelerRankInfo {
  readonly title: string;
  readonly tier: 1 | 2 | 3 | 4;
  readonly nextGoalHint: string;
}
