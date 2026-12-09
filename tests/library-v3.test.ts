import { describe, expect, it } from './vitest-shim.ts';
import {
  ACHIEVEMENT_CATALOG,
  computeGadgetStaminaCost,
  computeStaminaRegen,
  computeUnlockedShardBonus,
  evaluateAchievements,
  formatDepthLabel,
  formatTurnCounter,
  generateCampaignCurve,
  getLocalizedStrings,
  sampleLevelCurve,
  simulateTacticalEncounter,
} from '../src/sim/library/index.ts';

describe('Relay Feature Library v3: Achievements, Combat Rules, Localization & Balance Curves', () => {
  it('evaluates achievements and computes unlocked shard bonuses', () => {
    const statuses = evaluateAchievements({
      turnsTotal: 40,
      stealthTurns: 30,
      relaysActivated: 30,
      relicsCollected: 2,
      chambersCleared: 4,
      expeditionsCompleted: 1,
      perfectRuns: 0,
      shardsEarned: 60,
    });
    expect(statuses).toHaveLength(ACHIEVEMENT_CATALOG.length);
    const unlockedCount = statuses.filter((s) => s.unlocked).length;
    expect(unlockedCount).toBeGreaterThanOrEqual(2);
    expect(computeUnlockedShardBonus(statuses)).toBeGreaterThanOrEqual(40);
  });

  it('calculates tactical gadget stamina costs and counter-play outcomes', () => {
    expect(computeGadgetStaminaCost('sonic-flare', true)).toBeLessThan(
      computeGadgetStaminaCost('sonic-flare', false),
    );
    const sim = simulateTacticalEncounter(
      'null-chime',
      [
        {
          id: 's-high',
          x: 2,
          z: 2,
          facing: { x: 1, z: 0 },
          mode: 'patrol',
          target: null,
          waitTurns: 0,
          patrol: [{ x: 2, z: 2 }],
          patrolIndex: 0,
          hearing: 'high',
          archetype: 'warden',
        },
      ],
      'low',
    );
    expect(sim.maxStunTurns).toBe(2);
    expect(sim.totalScore).toBeGreaterThan(100);
  });

  it('formats localized labels and turn counters accurately', () => {
    expect(getLocalizedStrings('hi-IN').locale).toBe('hi-IN');
    expect(formatDepthLabel(3, 'en-GB')).toContain('3');
    expect(formatTurnCounter(5, 12)).toContain('Under Par');
    expect(formatTurnCounter(15, 12)).toContain('+3 Over');
  });

  it('generates campaign balance curves and stamina regeneration values', () => {
    const curve = generateCampaignCurve(5, 1);
    expect(curve).toHaveLength(5);
    const s1 = sampleLevelCurve(1, 0);
    const s5 = sampleLevelCurve(5, 2);
    expect(s5.parTurns).toBeGreaterThan(s1.parTurns);
    expect(computeStaminaRegen(50, 100, true, false)).toBe(64);
    expect(computeStaminaRegen(50, 100, false, true)).toBe(50);
  });
});
