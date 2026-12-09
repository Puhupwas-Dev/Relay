import { describe, expect, it } from './vitest-shim.ts';
import { createInitialState } from '../src/sim/engine.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import {
  buildHarmonicLattice,
  buildThreatHeatmap,
  computeRunEfficiency,
  computeSurfaceAbsorption,
  detectRelayCycle,
  evaluateStandingWaveAttenuation,
  findOptimalEntryRelay,
  planSafestStealthStep,
  simulateRelayPropagation,
  synthesizeRoomProfile,
  traceAcousticRays,
} from '../src/sim/library/index.ts';

describe('Relay Feature Library: Acoustics, Stealth Graph, Relay Matrix & Campaign Analytics', () => {
  it('synthesizes room profiles, traces echo rays, and computes standing wave attenuation', () => {
    const state = createInitialState(CHAMBERS[0]);
    const profile = synthesizeRoomProfile(state);
    expect(profile.chamberId).toBe(state.levelId);
    expect(profile.reverbDecaySeconds).toBeGreaterThan(0);

    const rays = traceAcousticRays(state.player, 'mid', state.tiles, 4);
    expect(Array.isArray(rays)).toBe(true);
    expect(computeSurfaceAbsorption('moss', true)).toBeGreaterThan(computeSurfaceAbsorption('crystal', false));
    expect(evaluateStandingWaveAttenuation(2, 'low', 'flooded')).toBeGreaterThan(
      evaluateStandingWaveAttenuation(6, 'high', 'slack'),
    );
  });

  it('builds threat heatmaps and recommends stealth steps', () => {
    const state = createInitialState(CHAMBERS[0]);
    const map = buildThreatHeatmap(state);
    expect(map.length).toBeGreaterThan(0);
    const plan = planSafestStealthStep(state);
    expect(plan.waypoints.length).toBe(2);
    expect(plan.estimatedTurns).toBeGreaterThanOrEqual(1);
  });

  it('evaluates relay chains, cycle detection, and harmonic lattice nodes', () => {
    const state = createInitialState(CHAMBERS[0]);
    expect(typeof detectRelayCycle(state.relays)).toBe('boolean');
    const lattice = buildHarmonicLattice(state);
    expect(lattice.length).toBe(state.relays.length);
    if (state.relays.length > 0) {
      const r0 = state.relays[0];
      const sim = simulateRelayPropagation(state.relays, r0.id, r0.accepts);
      expect(sim.chainLength).toBeGreaterThanOrEqual(1);
      expect(findOptimalEntryRelay(state.relays, r0.accepts)).toBeTruthy();
    }
  });

  it('computes run efficiency grades and scores', () => {
    const state = createInitialState(CHAMBERS[0]);
    const eff = computeRunEfficiency(state, 20);
    expect(eff.score).toBeGreaterThan(0);
    expect(['S', 'A', 'B', 'C', 'D']).toContain(eff.grade);
  });
});
