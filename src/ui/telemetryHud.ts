import type { Band, GameState, RelayNode } from '../sim/types.ts';

export type GameActionBinding =
  | 'move-up'
  | 'move-down'
  | 'move-left'
  | 'move-right'
  | 'pulse'
  | 'crouch'
  | 'wait'
  | 'undo';

export interface KeybindMap {
  [action: string]: string;
}

export interface OscilloscopeFrameData {
  samples: number[];
  peakAmplitude: number;
  activeBand: Band;
  visualCueText: string;
}

export const DEFAULT_KEYBINDS: Record<GameActionBinding, string> = {
  'move-up': 'KeyW',
  'move-down': 'KeyS',
  'move-left': 'KeyA',
  'move-right': 'KeyD',
  pulse: 'Space',
  crouch: 'KeyC',
  wait: 'Period',
  undo: 'KeyZ',
};

export function remapKeybind(
  current: Record<GameActionBinding, string>,
  action: GameActionBinding,
  code: string,
): Record<GameActionBinding, string> {
  const cleaned = code.trim() || current[action];
  return {
    ...current,
    [action]: cleaned,
  };
}

export function buildOscilloscopeFrame(
  state: GameState,
  visualCaptionsEnabled = true,
): OscilloscopeFrameData {
  const bandFreq = state.selectedBand === 'high' ? 5.2 : state.selectedBand === 'mid' ? 3.1 : 1.7;
  const ampScale = Math.min(1, Math.max(0.15, (state.noiseBudget - state.noiseSpent) / Math.max(1, state.noiseBudget)));
  const samples: number[] = [];
  let peakAmplitude = 0;

  for (let i = 0; i < 32; i++) {
    const phase = (i / 31) * Math.PI * 2 * bandFreq + state.turn * 0.6;
    const val = Number((Math.sin(phase) * ampScale).toFixed(3));
    samples.push(val);
    if (Math.abs(val) > peakAmplitude) peakAmplitude = Number(Math.abs(val).toFixed(3));
  }

  const visualCueText = visualCaptionsEnabled
    ? `[${state.selectedBand.toUpperCase()} BAND] Turn ${state.turn} · Relays ${state.activatedRelayIds.length}/${state.relays.length}`
    : '';

  return {
    samples,
    peakAmplitude,
    activeBand: state.selectedBand,
    visualCueText,
  };
}

export function formatRelayInspectorSummary(relay: RelayNode): string {
  return `${relay.id} (${relay.x},${relay.z}) · ${relay.accepts}->${relay.emits} · links:${relay.links.length} · cd:${relay.cooldown}`;
}
