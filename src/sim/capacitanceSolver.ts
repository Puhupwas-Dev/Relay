import type { Band, RelayNode } from './types.ts';

export type PhaseShiftMode = 'identity' | 'advance-1' | 'delay-1' | 'invert';

export interface CapacitorNodeState {
  relayId: string;
  charge: number;
  maxCapacity: number;
  chargeRate: number;
  dischargeRate: number;
  cooldownRemaining: number;
  overloadAccumulated: number;
  phaseMode: PhaseShiftMode;
  lastPulseTurn: number;
}

export interface CapacitanceStepResult {
  relayId: string;
  accepted: boolean;
  outputBand: Band | null;
  attenuatedStrength: number;
  feedbackLoopDetected: boolean;
  overloaded: boolean;
  state: CapacitorNodeState;
}

const BAND_CYCLE: Band[] = ['low', 'mid', 'high'];

export function shiftBandPhase(band: Band, mode: PhaseShiftMode): Band {
  const idx = BAND_CYCLE.indexOf(band);
  if (idx < 0) return band;
  if (mode === 'identity') return band;
  if (mode === 'advance-1') return BAND_CYCLE[(idx + 1) % BAND_CYCLE.length];
  if (mode === 'delay-1') return BAND_CYCLE[(idx + BAND_CYCLE.length - 1) % BAND_CYCLE.length];
  return BAND_CYCLE[(idx + 2) % BAND_CYCLE.length];
}

export function createCapacitorState(
  relay: RelayNode,
  maxCapacity = 100,
  phaseMode: PhaseShiftMode = 'identity',
): CapacitorNodeState {
  return {
    relayId: relay.id,
    charge: relay.overload ? Math.min(maxCapacity, relay.overload * 15) : 20,
    maxCapacity: Math.max(20, maxCapacity),
    chargeRate: 28,
    dischargeRate: 16,
    cooldownRemaining: relay.cooldown ?? 0,
    overloadAccumulated: relay.overload ?? 0,
    phaseMode,
    lastPulseTurn: -1,
  };
}

export function detectDirectedFeedbackCycles(relays: RelayNode[]): string[][] {
  const adj = new Map<string, string[]>();
  for (const r of relays) {
    adj.set(r.id, [...(r.links ?? []), ...(r.rewriteLinksTo ?? [])]);
  }

  const cycles: string[][] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const stack: string[] = [];

  const dfs = (nodeId: string): void => {
    visiting.add(nodeId);
    stack.push(nodeId);

    for (const nextId of adj.get(nodeId) ?? []) {
      if (visiting.has(nextId)) {
        const startIdx = stack.indexOf(nextId);
        if (startIdx >= 0) {
          cycles.push([...stack.slice(startIdx), nextId]);
        }
      } else if (!visited.has(nextId)) {
        dfs(nextId);
      }
    }

    stack.pop();
    visiting.delete(nodeId);
    visited.add(nodeId);
  };

  for (const r of relays) {
    if (!visited.has(r.id)) {
      dfs(r.id);
    }
  }

  return cycles;
}

export function stepCapacitorRelay(
  prev: CapacitorNodeState,
  relay: RelayNode,
  incomingBand: Band | null,
  signalStrength: number,
  hopDistance: number,
  turn: number,
  feedbackCycles: string[][],
): CapacitanceStepResult {
  const inFeedback = feedbackCycles.some((cycle) => cycle.includes(relay.id));
  const cooldownNext = Math.max(0, prev.cooldownRemaining - 1);
  let charge = Math.max(0, prev.charge - prev.dischargeRate * 0.5);
  let overload = prev.overloadAccumulated;

  const bandMatches = incomingBand !== null && incomingBand === relay.accepts;
  const canAccept = bandMatches && cooldownNext === 0 && signalStrength > 0.05;

  if (canAccept) {
    const added = signalStrength * prev.chargeRate * (inFeedback ? 1.45 : 1.0);
    charge = Math.min(prev.maxCapacity * 1.25, charge + added);
    if (charge > prev.maxCapacity) {
      overload += Number((charge - prev.maxCapacity).toFixed(2));
    }
  } else {
    charge = Math.max(0, charge - prev.dischargeRate);
  }

  const overloaded = overload >= prev.maxCapacity * 0.65 || charge > prev.maxCapacity * 1.1;
  const attenuation = Math.max(0.05, 1 / (1 + Math.max(0, hopDistance) * 0.22));
  const outputBand = canAccept ? shiftBandPhase(relay.emits, prev.phaseMode) : null;
  const attenuatedStrength = canAccept
    ? Number((signalStrength * attenuation * (overloaded ? 0.72 : 1.0)).toFixed(4))
    : 0;

  const nextState: CapacitorNodeState = {
    ...prev,
    charge: Number(charge.toFixed(2)),
    cooldownRemaining: canAccept ? Math.max(cooldownNext, relay.cooldown ?? 1) : cooldownNext,
    overloadAccumulated: Number(overload.toFixed(2)),
    lastPulseTurn: canAccept ? turn : prev.lastPulseTurn,
  };

  return {
    relayId: relay.id,
    accepted: canAccept,
    outputBand,
    attenuatedStrength,
    feedbackLoopDetected: inFeedback,
    overloaded,
    state: nextState,
  };
}
