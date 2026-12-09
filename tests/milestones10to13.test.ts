import { describe, expect, it } from './vitest-shim.ts';
import { RESONANCE_LOCKS, computeHarmonicIntervalRatio, evaluateHarmonicInput } from '../src/sim/harmonics.ts';
import { ASCENT_TIERS, computeMasteryScore } from '../src/sim/mastery.ts';
import { generateSeededExpeditionLevel } from '../src/sim/expedition.ts';

describe('Milestones 10-13: Harmonic Locks, Ascent Mastery & Expedition Progression', () => {
  it('solves multi-band harmonic sequences and resets cleanly on wrong tone', () => {
    const lock = RESONANCE_LOCKS[0];
    let prog = { lockId: lock.id, enteredSequence: [] as ('low' | 'mid' | 'high')[], solved: false, attempts: 0 };

    prog = evaluateHarmonicInput(lock, prog, 'high');
    expect(prog.attempts).toBe(1);
    expect(prog.enteredSequence).toEqual([]);

    for (const tone of lock.requiredSequence) {
      prog = evaluateHarmonicInput(lock, prog, tone);
    }
    expect(prog.solved).toBe(true);
    expect(computeHarmonicIntervalRatio('low', 'high')).toBeGreaterThan(1);
  });

  it('computes ascent tier multipliers and mastery rank progression', () => {
    expect(ASCENT_TIERS[3].shardMultiplier).toBe(2.0);
    const mastery = computeMasteryScore({
      clearedLevels: 24,
      totalLevels: 39,
      totalFragments: 12,
      questsCompleted: 3,
      ascentTier: 1,
    });
    expect(mastery.score).toBe(5000);
    expect(mastery.rankLabel).toBe('Grand Acoustic Cartographer');
  });

  it('generates distinct floors across depths for the same seed', () => {
    const f1 = generateSeededExpeditionLevel({ seed: 777, floorDepth: 1, biome: 'nave' });
    const f4 = generateSeededExpeditionLevel({ seed: 777, floorDepth: 4, biome: 'sanctum' });
    expect(f1.id).not.toBe(f4.id);
    expect(f4.parTurns).toBeGreaterThan(f1.parTurns);
    expect(f4.sentinels.length).toBeGreaterThanOrEqual(f1.sentinels.length);
  });
});
