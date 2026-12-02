import { CHRONO_SKILLS_DATA, FREE_MODE_KNOWLEDGE_GRANT } from '../data/skills.data';
import {
  ArenaSkillModifiers,
  ChronoSkillDefinition,
  DEFAULT_ARENA_SKILL_MODIFIERS,
  SkillId,
  TravelerRankInfo,
} from '../models/skill.models';

export function computeSpentSkillPoints(
  unlockedSkillIds: readonly SkillId[],
  catalog: readonly ChronoSkillDefinition[] = CHRONO_SKILLS_DATA
): number {
  const uniqueIds = new Set(unlockedSkillIds);
  let spent = 0;
  for (const skill of catalog) {
    if (uniqueIds.has(skill.id)) {
      spent += skill.costPoints;
    }
  }
  return spent;
}

export function computeAvailableKnowledgePoints(
  earnedScore: number,
  unlockedSkillIds: readonly SkillId[],
  freeMode: boolean,
  catalog: readonly ChronoSkillDefinition[] = CHRONO_SKILLS_DATA
): number {
  const totalPool = Math.max(0, earnedScore) + (freeMode ? FREE_MODE_KNOWLEDGE_GRANT : 0);
  const spent = computeSpentSkillPoints(unlockedSkillIds, catalog);
  return Math.max(0, totalPool - spent);
}

export function canPurchaseSkill(
  skillId: SkillId,
  availablePoints: number,
  unlockedSkillIds: readonly SkillId[],
  catalog: readonly ChronoSkillDefinition[] = CHRONO_SKILLS_DATA
): boolean {
  if (unlockedSkillIds.includes(skillId)) {
    return false;
  }
  const skill = catalog.find((item) => item.id === skillId);
  if (!skill) {
    return false;
  }
  return availablePoints >= skill.costPoints;
}

export function computeArenaSkillModifiers(
  unlockedSkillIds: readonly SkillId[],
  catalog: readonly ChronoSkillDefinition[] = CHRONO_SKILLS_DATA
): ArenaSkillModifiers {
  if (unlockedSkillIds.length === 0) {
    return DEFAULT_ARENA_SKILL_MODIFIERS;
  }

  const uniqueIds = new Set(unlockedSkillIds);
  let speedBonus = 0;
  let extraTimeSec = 0;
  let pulseRadiusBonus = 0;
  let extraShieldCharges = 0;
  let startingCombo = 0;
  let scoreBonus = 0;

  for (const skill of catalog) {
    if (!uniqueIds.has(skill.id)) {
      continue;
    }
    const c = skill.contribution;
    speedBonus += c.speedBonusRatio ?? 0;
    extraTimeSec += c.extraTimeSec ?? 0;
    pulseRadiusBonus += c.pulseRadiusBonusRatio ?? 0;
    extraShieldCharges += c.extraShieldCharges ?? 0;
    startingCombo = Math.max(startingCombo, c.startingCombo ?? 0);
    scoreBonus += c.scoreBonusRatio ?? 0;
  }

  return {
    speedMultiplier: Number((1 + speedBonus).toFixed(2)),
    extraTimeSec,
    pulseRadiusMultiplier: Number((1 + pulseRadiusBonus).toFixed(2)),
    extraShieldCharges,
    startingCombo,
    scoreMultiplier: Number((1 + scoreBonus).toFixed(2)),
  };
}

export function computeTravelerRank(
  unlockedCount: number,
  earnedScore: number,
  totalSkillsCount = CHRONO_SKILLS_DATA.length
): TravelerRankInfo {
  if (unlockedCount >= totalSkillsCount) {
    return {
      title: 'Guardião das 5 Eras',
      tier: 4,
      nextGoalHint: 'Maestria máxima alcançada em todo o acervo temporal.',
    };
  }
  if (unlockedCount >= 3) {
    return {
      title: 'Analista Temporal SOC',
      tier: 3,
      nextGoalHint: `Desbloqueie ${totalSkillsCount - unlockedCount} habilidade(s) restante(s) para atingir Guardião das 5 Eras.`,
    };
  }
  if (unlockedCount >= 1 || earnedScore >= 200) {
    return {
      title: 'Viajante das Eras',
      tier: 2,
      nextGoalHint: 'Domine 3 habilidades de conhecimento para alcançar Analista Temporal SOC.',
    };
  }
  return {
    title: 'Visitante Cronológico',
    tier: 1,
    nextGoalHint: 'Conclua missões nas máquinas ou use pontos de conhecimento para desbloquear sua 1ª habilidade.',
  };
}
