import type { Band } from '../sim/types.ts';

export type MusicalScaleMode = 'dorian' | 'lydian' | 'phrygian' | 'pentatonic-minor';

const SCALE_SEMITONES: Record<MusicalScaleMode, number[]> = {
  dorian: [0, 2, 3, 5, 7, 9, 10, 12],
  lydian: [0, 2, 4, 6, 7, 9, 11, 12],
  phrygian: [0, 1, 3, 5, 7, 8, 10, 12],
  'pentatonic-minor': [0, 3, 5, 7, 10, 12, 15, 17],
};

export function noteFrequencyForRelay(
  rootHz: number,
  nodeIndex: number,
  scale: MusicalScaleMode = 'dorian',
): number {
  const steps = SCALE_SEMITONES[scale] ?? SCALE_SEMITONES.dorian;
  const semitone = steps[Math.abs(nodeIndex) % steps.length] ?? 0;
  return Number((rootHz * Math.pow(2, semitone / 12)).toFixed(2));
}

export function tensionDroneGainForAlert(alertLevel: number, baseGain = 0.08): number {
  const clamped = Math.max(0, Math.min(1, alertLevel));
  return Number((baseGain * (1 + clamped * 1.85)).toFixed(4));
}

export function bandCarrierFrequency(band: Band): number {
  if (band === 'low') return 146.83; // D3
  if (band === 'mid') return 293.66; // D4
  return 587.33; // D5
}
