import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CHRONO_SKILLS_DATA, FREE_MODE_KNOWLEDGE_GRANT } from '../../src/app/domain/data/skills.data';
import { DEFAULT_ARENA_SKILL_MODIFIERS } from '../../src/app/domain/models/skill.models';
import {
  canPurchaseSkill,
  computeArenaSkillModifiers,
  computeAvailableKnowledgePoints,
  computeSpentSkillPoints,
  computeTravelerRank,
} from '../../src/app/domain/pure/skills.pure';

describe('Chrono-Traveler Knowledge Skill Lab (Pure Domain)', () => {
  it('defines 5 unique era-authentic skills with valid positive knowledge costs', () => {
    assert.equal(CHRONO_SKILLS_DATA.length, 5);
    const ids = new Set(CHRONO_SKILLS_DATA.map((s) => s.id));
    assert.equal(ids.size, 5);
    for (const skill of CHRONO_SKILLS_DATA) {
      assert.ok(skill.costPoints >= 100);
      assert.ok(skill.title.length > 0);
      assert.ok(skill.historicalInspiration.length > 0);
    }
  });

  it('computes available points properly in Campaign Mode and Free Mode', () => {
    assert.equal(computeAvailableKnowledgePoints(0, [], false), 0);
    assert.equal(computeAvailableKnowledgePoints(250, [], false), 250);
    assert.equal(computeAvailableKnowledgePoints(0, [], true), FREE_MODE_KNOWLEDGE_GRANT);
    assert.equal(
      computeAvailableKnowledgePoints(0, ['chrono-overclock', 'chrono-dilation'], true),
      FREE_MODE_KNOWLEDGE_GRANT - 100 - 120
    );
    assert.equal(computeSpentSkillPoints(['chrono-overclock', 'chrono-overclock']), 100);
  });

  it('validates purchase affordability and prevents duplicate buys', () => {
    assert.equal(canPurchaseSkill('chrono-overclock', 99, []), false);
    assert.equal(canPurchaseSkill('chrono-overclock', 100, []), true);
    assert.equal(canPurchaseSkill('chrono-overclock', 300, ['chrono-overclock']), false);
  });

  it('aggregates arena modifiers cleanly across multiple unlocked skills', () => {
    assert.deepEqual(computeArenaSkillModifiers([]), DEFAULT_ARENA_SKILL_MODIFIERS);

    const allIds = CHRONO_SKILLS_DATA.map((s) => s.id);
    const combined = computeArenaSkillModifiers(allIds);
    assert.equal(combined.speedMultiplier, 1.16);
    assert.equal(combined.extraTimeSec, 8);
    assert.equal(combined.pulseRadiusMultiplier, 1.28);
    assert.equal(combined.extraShieldCharges, 1);
    assert.equal(combined.startingCombo, 2);
    assert.equal(combined.scoreMultiplier, 1.25);
  });

  it('advances Traveler Rank from Visitante to Guardião das 5 Eras', () => {
    assert.equal(computeTravelerRank(0, 0).tier, 1);
    assert.equal(computeTravelerRank(1, 0).tier, 2);
    assert.equal(computeTravelerRank(0, 220).tier, 2);
    assert.equal(computeTravelerRank(3, 400).tier, 3);
    assert.equal(computeTravelerRank(5, 800).tier, 4);
    assert.equal(computeTravelerRank(5, 800).title, 'Guardião das 5 Eras');
  });
});
