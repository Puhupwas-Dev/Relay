import { describe, expect, it } from './vitest-shim.ts';
import { createInitialState } from '../src/sim/engine.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import {
  createCapacitorState,
  detectDirectedFeedbackCycles,
  shiftBandPhase,
  stepCapacitorRelay,
} from '../src/sim/capacitanceSolver.ts';
import {
  computeCornerDiffraction,
  computeWaveInterferenceField,
  propagateAcousticWaveGrid,
  tileAbsorptionCoefficient,
} from '../src/sim/acousticSolver3D.ts';
import {
  evaluateThreatBehaviorTree,
  isWithinHearingCone,
  planGridInvestigationPath,
} from '../src/sim/threatBehaviorTree.ts';
import { DeterministicTimelineStack } from '../src/sim/deterministicTimeline.ts';
import { noteFrequencyForRelay, tensionDroneGainForAlert } from '../src/audio/scaleSoundscape.ts';
import { computeEchoBusParams } from '../src/audio/spatialEchoGraph.ts';
import { GizmoLevelHistory, validateLevelSolvability } from '../src/levels/levelGizmoEditor.ts';
import { deserializeCampaignState, serializeCampaignState } from '../src/sim/indexedDbStorage.ts';
import { HANDCRAFTED_CAMPAIGN_24 } from '../src/levels/campaignPack24.ts';
import { buildOscilloscopeFrame, DEFAULT_KEYBINDS, remapKeybind } from '../src/ui/telemetryHud.ts';
import {
  advanceVirtualCursor,
  createInitialPointerState,
  releasePointerCaptureState,
  selectMenuOption,
  shouldAllowDomControlClick,
  updatePointerMove,
} from '../src/sim/library/pointerAndMenuGuard.ts';

describe('Relay Full Architecture Suite (5 Pillars)', () => {
  it('solves relay capacitance, phase shift, and directed feedback cycles deterministically', () => {
    expect(shiftBandPhase('low', 'advance-1')).toBe('mid');
    expect(shiftBandPhase('high', 'advance-1')).toBe('low');

    const relays = [
      { id: 'n1', x: 1, z: 1, accepts: 'low' as const, emits: 'mid' as const, links: ['n2'], active: true, cooldown: 0, overload: 0 },
      { id: 'n2', x: 3, z: 1, accepts: 'mid' as const, emits: 'low' as const, links: ['n1'], active: false, cooldown: 0, overload: 0 },
    ];
    const cycles = detectDirectedFeedbackCycles(relays);
    expect(cycles.length).toBeGreaterThanOrEqual(1);

    const cap = createCapacitorState(relays[0], 100, 'advance-1');
    const res = stepCapacitorRelay(cap, relays[0], 'low', 0.9, 1, 2, cycles);
    expect(res.accepted).toBe(true);
    expect(res.outputBand).toBe('high');
    expect(res.feedbackLoopDetected).toBe(true);
  });

  it('computes 3D acoustic propagation, corner diffraction, absorption, and wave interference', () => {
    const state = createInitialState(CHAMBERS[0]);
    expect(tileAbsorptionCoefficient('moss', 'high')).toBeGreaterThan(tileAbsorptionCoefficient('crystal', 'low'));
    const diff = computeCornerDiffraction({ x: 1, z: 1 }, { x: 5, z: 5 }, state.tiles, 'mid');
    expect(diff).toBeGreaterThan(0);

    const grid = propagateAcousticWaveGrid({ x: 2, z: 2 }, 'mid', state.tiles, 4, 1.0);
    expect(grid.length).toBeGreaterThan(0);

    const interference = computeWaveInterferenceField(
      [
        { origin: { x: 2, z: 2 }, band: 'mid', amplitude: 0.9 },
        { origin: { x: 4, z: 2 }, band: 'mid', amplitude: 0.8 },
      ],
      state.tiles,
      4,
    );
    expect(interference.length).toBeGreaterThan(0);
  });

  it('evaluates threat behavior tree cones, investigation paths, and deterministic undo/redo stack', () => {
    const state = createInitialState(CHAMBERS[0]);
    const sentinel = state.sentinels[0];
    if (sentinel) {
      const heard = isWithinHearingCone(sentinel, { x: sentinel.x + 1, z: sentinel.z }, 'high', 'floor', false);
      expect(typeof heard).toBe('boolean');
      const path = planGridInvestigationPath({ x: sentinel.x, z: sentinel.z }, { x: 2, z: 2 }, state.tiles, 6);
      expect(path.length).toBeGreaterThanOrEqual(1);
      const decision = evaluateThreatBehaviorTree(sentinel, state.sentinels, { x: 2, z: 2 }, 'high', 0.95, state.tiles, false);
      expect(decision.sentinelId).toBe(sentinel.id);
    }

    const stack = new DeterministicTimelineStack();
    stack.record(state, null);
    const s2 = { ...state, turn: state.turn + 1, noiseSpent: state.noiseSpent + 2 };
    stack.record(s2, { type: 'pulse', band: 'mid' });
    expect(stack.canUndo()).toBe(true);
    const undone = stack.undo();
    expect(undone?.turn).toBe(state.turn);
    expect(stack.canRedo()).toBe(true);
  });

  it('synthesizes scale frequencies, spatial echo buses, 24-level campaign, and save serialization', () => {
    expect(noteFrequencyForRelay(220, 3, 'dorian')).toBeGreaterThan(220);
    expect(tensionDroneGainForAlert(1.0, 0.08)).toBeGreaterThan(tensionDroneGainForAlert(0.0, 0.08));
    const echo = computeEchoBusParams(4, 'crystal', 'high');
    expect(echo.delaySeconds).toBeGreaterThan(0);

    expect(HANDCRAFTED_CAMPAIGN_24).toHaveLength(24);
    const solvability = validateLevelSolvability(HANDCRAFTED_CAMPAIGN_24[0]);
    expect(solvability.hasExitTile).toBe(true);

    const encoded = serializeCampaignState(['chamber-01'], [HANDCRAFTED_CAMPAIGN_24[0]]);
    const decoded = deserializeCampaignState(encoded);
    expect(decoded?.clearedLevelIds).toEqual(['chamber-01']);
    expect(decoded?.customLevels).toHaveLength(1);
  });

  it('supports HUD telemetry, keybind remapping, and pointer/menu selection guards', () => {
    const state = createInitialState(CHAMBERS[0]);
    const osc = buildOscilloscopeFrame(state, true);
    expect(osc.samples).toHaveLength(32);
    expect(osc.visualCueText).toContain('TURN'.toUpperCase());

    const remapped = remapKeybind(DEFAULT_KEYBINDS, 'pulse', 'KeyE');
    expect(remapped.pulse).toBe('KeyE');

    const p0 = createInitialPointerState(1024, 768);
    const p1 = updatePointerMove(p0, 500, 400, 200, 400);
    const p2 = advanceVirtualCursor(p1.cursorX, p1.cursorY, 15, -10, 1024, 768);
    expect(p2.x).toBe(515);
    const p3 = releasePointerCaptureState(p2);
    expect(p3.cursorVisible).toBe(true);

    const menuRes = selectMenuOption(
      [
        { id: 'lvl-0', label: 'Chamber 1', enabled: true, selected: true },
        { id: 'lvl-1', label: 'Chamber 2', enabled: true, selected: false },
      ],
      'lvl-1',
    );
    expect(menuRes.selectedOption?.id).toBe('lvl-1');
    expect(shouldAllowDomControlClick('BUTTON', true)).toBe(true);
  });
});
