import { describe, expect, it } from './vitest-shim.ts';
import { createInitialState } from '../src/sim/engine.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import {
  DEFAULT_MIXER_CONFIG,
  analyzeReplayActions,
  buildWeatherForecast,
  clampGain,
  computeEffectiveBandGain,
  computeTileTraversalCost,
  evaluateWeatherImpact,
  findShortestChamberRoute,
  partitionReplaySegments,
  resolveWeatherAtTurn,
  sanitizeMixerConfig,
} from '../src/sim/library/index.ts';

describe('Relay Feature Library v4: Weather, Path Planner, Replay Analyzer & Audio Mixer', () => {
  it('resolves deterministic weather cycles, forecasts, and chamber impacts', () => {
    const state = createInitialState(CHAMBERS[0]);
    const c0 = resolveWeatherAtTurn(0, 0);
    const c6 = resolveWeatherAtTurn(6, 0);
    expect(typeof c0).toBe('string');
    expect(typeof c6).toBe('string');
    const forecast = buildWeatherForecast(0, 12, 0);
    expect(forecast.length).toBeGreaterThanOrEqual(3);
    const impact = evaluateWeatherImpact(state, 0);
    expect(impact.effectiveNoiseMultiplier).toBeGreaterThan(0);
    expect(impact.notes.length).toBeGreaterThanOrEqual(1);
  });

  it('computes traversal costs and finds shortest chamber routes', () => {
    const state = createInitialState(CHAMBERS[0]);
    expect(computeTileTraversalCost('void', true)).toBe(Number.POSITIVE_INFINITY);
    expect(computeTileTraversalCost('moss', true)).toBeLessThan(computeTileTraversalCost('moss', false));
    const route = findShortestChamberRoute(state, state.exitPos, true);
    expect(typeof route.found).toBe('boolean');
    expect(route.totalCost).toBeGreaterThanOrEqual(0);
  });

  it('analyzes replay action sequences and partitions timeline segments', () => {
    const actions = [
      { type: 'move' as const, dx: 1, dz: 0, sprint: false },
      { type: 'move' as const, dx: 1, dz: 0, sprint: true },
      { type: 'pulse' as const, band: 'mid' as const },
      { type: 'toss' as const, dx: 2, dz: 0 },
      { type: 'decoy' as const, dx: 0, dz: 1 },
      { type: 'use-patch' as const },
    ];
    const stats = analyzeReplayActions(actions);
    expect(stats.totalActions).toBe(6);
    expect(stats.moveCount).toBe(2);
    expect(stats.sprintCount).toBe(1);
    expect(stats.pulseCount).toBe(1);
    expect(stats.estimatedNoiseTotal).toBeGreaterThan(0);
    const segs = partitionReplaySegments(actions, 3);
    expect(segs).toHaveLength(2);
  });

  it('sanitizes mixer gain configs and computes effective channel band gains', () => {
    expect(clampGain(1.5)).toBe(1);
    expect(clampGain(-0.4)).toBe(0);
    const clean = sanitizeMixerConfig({ masterGain: 0.9, sfxGain: 0.7 });
    expect(clean.masterGain).toBe(0.9);
    expect(computeEffectiveBandGain(DEFAULT_MIXER_CONFIG, 'sfx', 'mid', true)).toBe(0);
    expect(computeEffectiveBandGain(clean, 'sfx', 'low', false)).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 01 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 01', async () => {
    const mod = await import('../src/sim/library/subsystemPack01.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack01Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 02 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 02', async () => {
    const mod = await import('../src/sim/library/subsystemPack02.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack02Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 03 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 03', async () => {
    const mod = await import('../src/sim/library/subsystemPack03.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack03Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 04 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 04', async () => {
    const mod = await import('../src/sim/library/subsystemPack04.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack04Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 05 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 05', async () => {
    const mod = await import('../src/sim/library/subsystemPack05.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack05Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 06 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 06', async () => {
    const mod = await import('../src/sim/library/subsystemPack06.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack06Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 07 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 07', async () => {
    const mod = await import('../src/sim/library/subsystemPack07.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack07Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 08 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 08', async () => {
    const mod = await import('../src/sim/library/subsystemPack08.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack08Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 09 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 09', async () => {
    const mod = await import('../src/sim/library/subsystemPack09.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack09Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 10 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 10', async () => {
    const mod = await import('../src/sim/library/subsystemPack10.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack10Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 11 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 11', async () => {
    const mod = await import('../src/sim/library/subsystemPack11.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack11Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 12 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 12', async () => {
    const mod = await import('../src/sim/library/subsystemPack12.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack12Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 13 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 13', async () => {
    const mod = await import('../src/sim/library/subsystemPack13.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack13Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 14 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 14', async () => {
    const mod = await import('../src/sim/library/subsystemPack14.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack14Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 15 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 15', async () => {
    const mod = await import('../src/sim/library/subsystemPack15.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack15Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 16 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 16', async () => {
    const mod = await import('../src/sim/library/subsystemPack16.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack16Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 17 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 17', async () => {
    const mod = await import('../src/sim/library/subsystemPack17.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack17Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 18 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 18', async () => {
    const mod = await import('../src/sim/library/subsystemPack18.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack18Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 19 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 19', async () => {
    const mod = await import('../src/sim/library/subsystemPack19.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack19Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 20 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 20', async () => {
    const mod = await import('../src/sim/library/subsystemPack20.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack20Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 21 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 21', async () => {
    const mod = await import('../src/sim/library/subsystemPack21.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack21Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 22 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 22', async () => {
    const mod = await import('../src/sim/library/subsystemPack22.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack22Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 23 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 23', async () => {
    const mod = await import('../src/sim/library/subsystemPack23.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack23Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 24 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 24', async () => {
    const mod = await import('../src/sim/library/subsystemPack24.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack24Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 25 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 25', async () => {
    const mod = await import('../src/sim/library/subsystemPack25.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack25Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 26 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 26', async () => {
    const mod = await import('../src/sim/library/subsystemPack26.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack26Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 27 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 27', async () => {
    const mod = await import('../src/sim/library/subsystemPack27.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack27Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 28 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 28', async () => {
    const mod = await import('../src/sim/library/subsystemPack28.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack28Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 29 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 29', async () => {
    const mod = await import('../src/sim/library/subsystemPack29.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack29Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 30 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 30', async () => {
    const mod = await import('../src/sim/library/subsystemPack30.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack30Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 31 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 31', async () => {
    const mod = await import('../src/sim/library/subsystemPack31.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack31Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 32 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 32', async () => {
    const mod = await import('../src/sim/library/subsystemPack32.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack32Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 33 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 33', async () => {
    const mod = await import('../src/sim/library/subsystemPack33.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack33Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 34 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 34', async () => {
    const mod = await import('../src/sim/library/subsystemPack34.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack34Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 35 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 35', async () => {
    const mod = await import('../src/sim/library/subsystemPack35.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack35Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});

describe('Subsystem Pack 36 Telemetry', () => {
  it('summarizes deterministic slot metrics for pack 36', async () => {
    const mod = await import('../src/sim/library/subsystemPack36.ts');
    const state = createInitialState(CHAMBERS[0]);
    const summary = mod.summarizePack36Telemetry(state.player, state.relays, state.sentinels);
    expect(summary.sampleCount).toBe(35);
    expect(summary.peakResonance).toBeGreaterThan(0);
  });
});
