import type { Band, SentinelState } from '../types.ts';
import type { TacticalGadgetId } from '../tactical.ts';

export interface CounterPlayOutcome {
  gadgetId: TacticalGadgetId;
  sentinelId: string;
  stunTurns: number;
  noiseReductionRatio: number;
  bandMatched: boolean;
  effectiveScore: number;
}

export function computeGadgetStaminaCost(gadgetId: TacticalGadgetId, crouched: boolean): number {
  const baseCost: Record<TacticalGadgetId, number> = {
    decoy: 12,
    dampener: 14,
    pulse_snare: 16,
    emp_ping: 18,
    'null-chime': 12,
    'phase-lure': 18,
    'sonic-flare': 24,
  };
  const raw = baseCost[gadgetId] ?? 15;
  return crouched ? Math.max(5, Math.round(raw * 0.8)) : raw;
}

export function computeCounterPlayOutcome(
  gadgetId: TacticalGadgetId,
  sentinel: SentinelState,
  activeBand: Band,
): CounterPlayOutcome {
  const bandMatched =
    (gadgetId === 'null-chime' && sentinel.hearing === 'high') ||
    (gadgetId === 'phase-lure' && sentinel.hearing === 'mid') ||
    (gadgetId === 'sonic-flare' && activeBand === 'high');

  let stunTurns = 1;
  let noiseReductionRatio = 0.25;

  if (gadgetId === 'null-chime') {
    stunTurns = bandMatched ? 2 : 1;
    noiseReductionRatio = bandMatched ? 0.75 : 0.45;
  } else if (gadgetId === 'phase-lure') {
    stunTurns = bandMatched ? 3 : 2;
    noiseReductionRatio = bandMatched ? 0.55 : 0.3;
  } else if (gadgetId === 'sonic-flare') {
    stunTurns = bandMatched ? 4 : 3;
    noiseReductionRatio = bandMatched ? 0.4 : 0.2;
  }

  const effectiveScore = Math.round(stunTurns * 40 + noiseReductionRatio * 100 + (bandMatched ? 35 : 0));

  return {
    gadgetId,
    sentinelId: sentinel.id,
    stunTurns,
    noiseReductionRatio,
    bandMatched,
    effectiveScore,
  };
}

export function simulateTacticalEncounter(
  gadgetId: TacticalGadgetId,
  sentinels: SentinelState[],
  activeBand: Band,
): { outcomes: CounterPlayOutcome[]; totalScore: number; maxStunTurns: number } {
  const outcomes = sentinels.map((s) => computeCounterPlayOutcome(gadgetId, s, activeBand));
  const totalScore = outcomes.reduce((sum, o) => sum + o.effectiveScore, 0);
  const maxStunTurns = outcomes.reduce((max, o) => Math.max(max, o.stunTurns), 0);
  return { outcomes, totalScore, maxStunTurns };
}
