import { describe, expect, it } from './vitest-shim.ts';
import { createInitialState } from '../src/sim/engine.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import {
  buildPatrolSchedule,
  computeEffectiveHearingRadius,
  createMoveMacro,
  createPulseSequenceMacro,
  createSaveSnapshot,
  diffSnapshots,
  evaluateSentinelPerception,
  getBiomePalette,
  hasLineOfSight,
  rankSentinelsByProximity,
  synthesizeProceduralChamber,
  validateMacroSequence,
  verifySaveSnapshot,
} from '../src/sim/library/index.ts';

describe('Relay Feature Library v2: Sentinel AI, Biome Generator, Save Snapshots & Input Macros', () => {
  it('evaluates sentinel perception, hearing radius, line of sight, and patrol schedules', () => {
    const state = createInitialState(CHAMBERS[0]);
    const sentinel = {
      id: 's-test',
      x: 3,
      z: 3,
      facing: { x: 1, z: 0 },
      mode: 'patrol' as const,
      target: null,
      waitTurns: 0,
      patrol: [
        { x: 3, z: 3 },
        { x: 5, z: 3 },
      ],
      patrolIndex: 0,
      hearing: 'high' as const,
      archetype: 'warden' as const,
    };

    expect(computeEffectiveHearingRadius(sentinel, 'crystal', false)).toBeGreaterThan(
      computeEffectiveHearingRadius(sentinel, 'moss', true),
    );
    expect(hasLineOfSight({ x: 1, z: 1 }, { x: 3, z: 1 }, state.tiles)).toBe(true);
    const report = evaluateSentinelPerception(sentinel, { ...state, sentinels: [sentinel] });
    expect(report.sentinelId).toBe('s-test');
    expect(buildPatrolSchedule(sentinel)).toHaveLength(2);
    expect(rankSentinelsByProximity([sentinel], state.player)).toHaveLength(1);
  });

  it('synthesizes procedural chambers across biomes with palettes', () => {
    const palette = getBiomePalette('canopy');
    expect(palette.biome).toBe('canopy');
    const chamber = synthesizeProceduralChamber(404, 'sanctum', 10);
    expect(chamber.width).toBe(10);
    expect(chamber.height).toBe(10);
    expect(chamber.relays.length).toBeGreaterThanOrEqual(2);
    expect(chamber.sentinels.length).toBeGreaterThanOrEqual(1);
  });

  it('creates, verifies, and diffs save snapshots with checksums', () => {
    const s1 = createSaveSnapshot({
      slotId: 'slot-1',
      label: 'Run A',
      levelId: 'chamber-01',
      turn: 3,
      fragments: 1,
      savedAtIso: '2026-12-09T12:00:00.000Z',
    });
    expect(verifySaveSnapshot(s1)).toBe(true);
    const s2 = createSaveSnapshot({
      slotId: 'slot-1',
      label: 'Run A',
      levelId: 'chamber-02',
      turn: 9,
      fragments: 2,
      savedAtIso: '2026-12-09T12:05:00.000Z',
    });
    const diff = diffSnapshots(s1, s2);
    expect(diff.levelChanged).toBe(true);
    expect(diff.turnDelta).toBe(6);
    expect(diff.fragmentDelta).toBe(1);
  });

  it('builds and validates movement and pulse input macros', () => {
    const moveMacro = createMoveMacro('m-1', 'Scout Step', [{ dx: 1, dz: 0 }, { dx: 0, dz: 1, sprint: true }]);
    const pulseMacro = createPulseSequenceMacro('p-1', 'Tri-Band Sweep', ['low', 'mid', 'high']);
    expect(validateMacroSequence(moveMacro).valid).toBe(true);
    expect(validateMacroSequence(pulseMacro).valid).toBe(true);
  });
});
