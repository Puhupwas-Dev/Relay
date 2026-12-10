import type { Band } from './types.ts';

export type HarmonicTone = 'low' | 'mid' | 'high';

export interface ResonanceLockSpec {
  id: string;
  label: string;
  requiredSequence: HarmonicTone[];
  unlockedByRelayId?: string;
  bonusShards: number;
}

export interface ResonanceLockProgress {
  lockId: string;
  enteredSequence: HarmonicTone[];
  solved: boolean;
  attempts: number;
}

export const RESONANCE_LOCKS: ResonanceLockSpec[] = [
  {
    id: 'lock-cistern-chord',
    label: 'Cistern Harmonic Seal',
    requiredSequence: ['low', 'mid', 'high'],
    unlockedByRelayId: 'r1',
    bonusShards: 20,
  },
  {
    id: 'lock-spire-overtone',
    label: 'Spire Overtone Gate',
    requiredSequence: ['high', 'mid', 'low', 'high'],
    unlockedByRelayId: 'r3',
    bonusShards: 35,
  },
  {
    id: 'lock-canopy-cadence',
    label: 'Canopy Resonance Cadence',
    requiredSequence: ['mid', 'high', 'mid', 'low'],
    unlockedByRelayId: 'r2',
    bonusShards: 40,
  },
];

export function evaluateHarmonicInput(
  spec: ResonanceLockSpec,
  progress: ResonanceLockProgress,
  tone: Band,
): ResonanceLockProgress {
  if (progress.solved) return progress;
  const nextSeq = [...progress.enteredSequence, tone];
  const expectedIndex = nextSeq.length - 1;

  if (spec.requiredSequence[expectedIndex] !== tone) {
    return {
      ...progress,
      enteredSequence: [],
      attempts: progress.attempts + 1,
      solved: false,
    };
  }

  const solved = nextSeq.length === spec.requiredSequence.length;
  return {
    ...progress,
    enteredSequence: solved ? nextSeq : nextSeq,
    solved,
  };
}

export function computeHarmonicIntervalRatio(from: Band, to: Band): number {
  const pitchIndex: Record<Band, number> = { low: 0, mid: 1, high: 2 };
  const semitones = Math.abs(pitchIndex[to] - pitchIndex[from]) * 7;
  return Number((2 ** (semitones / 12)).toFixed(3));
}
