import { describe, expect, it } from './vitest-shim.ts';
import { synthesizeSolvableRelayGraph } from '../src/procgen/graph-synthesizer.ts';
import { carveIsometricCavern } from '../src/procgen/cavern-carver.ts';
import { generateAndEvaluateProceduralLevel } from '../src/procgen/difficulty-evaluator.ts';
import {
  buildAudioWorkletProcessorSource,
  computeRaytracedAudioOcclusion,
  evaluateHarmonicInterval,
  synthesizeGranularSporeBuffer,
} from '../src/audio/nodeDspEngine.ts';
import {
  computeSporeSoundAttenuation,
  createSporeAdvectionGrid,
  stepEcologicalNodes,
  stepSporeAdvectionGrid,
} from '../src/sim/fungalEcology.ts';
import {
  buildGhostPlaybackFrames,
  decodeReplayFromBase64Hash,
  encodeReplayToBase64Hash,
  evaluateRegressionTelemetry,
  runHeadlessPuzzleSolver,
  scrubGhostFrame,
} from '../src/sim/ghostReplaySuite.ts';

describe('Procgen, Node DSP, Fungal Ecology & Ghost Replay Suite', () => {
  it('synthesizes solvable relay graphs, carves caverns, and scores procedural levels', () => {
    const graph = synthesizeSolvableRelayGraph(77, 5, { width: 14, height: 10 });
    expect(graph.nodes).toHaveLength(5);
    expect(graph.guaranteedStealthPath).toHaveLength(5);

    const cavern = carveIsometricCavern(77, 14, 10, graph.nodes.map((n) => ({ x: n.x, z: n.z })));
    expect(cavern.rows).toHaveLength(10);

    const evalRes = generateAndEvaluateProceduralLevel(77, 5, 14, 10);
    expect(evalRes.solvable).toBe(true);
    expect(evalRes.parTurns).toBeGreaterThan(0);
  });

  it('evaluates harmonic intervals, raytraced audio occlusion, and granular buffers', () => {
    const fifth = evaluateHarmonicInterval(220, 330, 0);
    expect(fifth.interval).toBe('fifth');
    expect(fifth.unlocksCrystalDoor).toBe(true);

    const cancel = evaluateHarmonicInterval(220, 220, Math.PI);
    expect(cancel.interval).toBe('phase-cancel');
    expect(cancel.stunsSentinelTurns).toBe(3);

    const tiles = [
      ['floor', 'wall', 'floor'],
      ['floor', 'moss', 'floor'],
    ] as const;
    const occ = computeRaytracedAudioOcclusion(
      { x: 0, z: 0 },
      { x: 2, z: 0 },
      tiles.map((r) => [...r]),
      'high',
    );
    expect(occ.cutoffHz).toBeLessThan(4600);

    const buf = synthesizeGranularSporeBuffer(64, 0.3, 12);
    expect(buf.length).toBe(64);
    expect(buildAudioWorkletProcessorSource()).toContain('fungal-resonator-processor');
  });

  it('simulates spore advection grids and symbiotic/parasitic/dormant node mutations', () => {
    const grid = createSporeAdvectionGrid(6, 6, 0.5);
    const nextGrid = stepSporeAdvectionGrid(grid, { x: 2, z: 2 }, 2);
    expect(nextGrid[2][2].density).toBeLessThan(0.5);
    expect(computeSporeSoundAttenuation(nextGrid[0][0])).toBeLessThan(1.0);

    const eco = stepEcologicalNodes(
      [
        { relayId: 'r1', mutation: 'parasitic', nutrientStore: 20, bloomed: false, ruptured: false, drainedById: null },
        { relayId: 'r2', mutation: 'dormant-bulb', nutrientStore: 30, bloomed: false, ruptured: false, drainedById: null },
      ],
      [
        { id: 'r1', x: 1, z: 1, accepts: 'low', emits: 'mid', links: ['r2'], cooldown: 0, overload: 0 },
        { id: 'r2', x: 2, z: 1, accepts: 'mid', emits: 'high', links: [], cooldown: 0, overload: 0 },
      ],
      new Map([['r2', { band: 'low', decibels: 70 }]]),
    );
    expect(eco[1].bloomed).toBe(true);
    expect(eco[0].nutrientStore).toBeGreaterThan(20);
  });

  it('encodes binary/base64url replays, scrubs ghost frames, and runs headless puzzle solver', () => {
    const evalRes = generateAndEvaluateProceduralLevel(19, 4, 10, 8);
    const solver = runHeadlessPuzzleSolver(evalRes.level, 35);
    expect(solver.visitedStates).toBeGreaterThan(1);

    const encoded = encodeReplayToBase64Hash(evalRes.level.id, solver.actions);
    const decoded = decodeReplayFromBase64Hash(encoded);
    expect(decoded?.levelId).toBe(evalRes.level.id);

    const frames = buildGhostPlaybackFrames(evalRes.level, solver.actions);
    const midFrame = scrubGhostFrame(frames, 0.5);
    expect(midFrame).toBeDefined();

    const telemetry = evaluateRegressionTelemetry(evalRes.level, solver.actions);
    expect(telemetry.levelId).toBe(evalRes.level.id);
  });
});
