import type { Band, GridPos, TileKind } from '../sim/types.ts';

export type HarmonicInterval = 'unison' | 'fifth' | 'octave' | 'phase-cancel';

export interface HarmonicComboResult {
  interval: HarmonicInterval;
  frequencyRatio: number;
  unlocksCrystalDoor: boolean;
  stunsSentinelTurns: number;
  resultantAmplitude: number;
}

export interface RaytracedAudioOcclusion {
  cutoffHz: number;
  reverbWet: number;
  stereoPan: number;
  attenuationDb: number;
}

export function evaluateHarmonicInterval(
  freqAHz: number,
  freqBHz: number,
  phaseDeltaRad = 0,
): HarmonicComboResult {
  const safeA = Math.max(20, freqAHz);
  const safeB = Math.max(20, freqBHz);
  const ratio = safeA >= safeB ? safeA / safeB : safeB / safeA;
  const normalizedPhase = Math.abs(((phaseDeltaRad + Math.PI) % (Math.PI * 2)) - Math.PI);

  if (Math.abs(ratio - 1.0) < 0.06 && Math.abs(normalizedPhase - Math.PI) < 0.35) {
    return {
      interval: 'phase-cancel',
      frequencyRatio: Number(ratio.toFixed(3)),
      unlocksCrystalDoor: false,
      stunsSentinelTurns: 3,
      resultantAmplitude: 0.05,
    };
  }

  if (Math.abs(ratio - 1.5) < 0.08) {
    return {
      interval: 'fifth',
      frequencyRatio: Number(ratio.toFixed(3)),
      unlocksCrystalDoor: true,
      stunsSentinelTurns: 1,
      resultantAmplitude: 1.35,
    };
  }

  if (Math.abs(ratio - 2.0) < 0.1) {
    return {
      interval: 'octave',
      frequencyRatio: Number(ratio.toFixed(3)),
      unlocksCrystalDoor: true,
      stunsSentinelTurns: 2,
      resultantAmplitude: 1.5,
    };
  }

  return {
    interval: 'unison',
    frequencyRatio: Number(ratio.toFixed(3)),
    unlocksCrystalDoor: false,
    stunsSentinelTurns: 0,
    resultantAmplitude: 1.0,
  };
}

export function computeRaytracedAudioOcclusion(
  listener: GridPos,
  emitter: GridPos,
  tiles: TileKind[][],
  band: Band,
): RaytracedAudioOcclusion {
  const dx = emitter.x - listener.x;
  const dz = emitter.z - listener.z;
  const steps = Math.max(1, Math.max(Math.abs(dx), Math.abs(dz)));
  let wallHits = 0;
  let mossHits = 0;

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.round(listener.x + dx * t);
    const z = Math.round(listener.z + dz * t);
    const tile = tiles[z]?.[x];
    if (tile === 'wall' || tile === 'void') wallHits += 1;
    if (tile === 'moss') mossHits += 1;
  }

  const baseCutoff = band === 'high' ? 4600 : band === 'mid' ? 2400 : 1100;
  const cutoffHz = Math.max(240, Math.round(baseCutoff * Math.pow(0.55, wallHits) * Math.pow(0.75, mossHits)));
  const reverbWet = Number(Math.min(0.85, 0.15 + steps * 0.05 + wallHits * 0.08).toFixed(3));
  const stereoPan = Number(Math.max(-1, Math.min(1, dx / 8)).toFixed(3));
  const attenuationDb = Number((-steps * 1.4 - wallHits * 6.5 - mossHits * 3.0).toFixed(2));

  return {
    cutoffHz,
    reverbWet,
    stereoPan,
    attenuationDb,
  };
}

export function synthesizeGranularSporeBuffer(
  sampleCount: number,
  density = 0.25,
  seed = 101,
): Float32Array {
  const len = Math.max(16, Math.floor(sampleCount));
  const out = new Float32Array(len);
  let s = (seed >>> 0) || 101;
  for (let i = 0; i < len; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const r = s / 4294967296;
    out[i] = r < density ? Number(((r / Math.max(0.01, density)) * 2 - 1).toFixed(4)) : 0;
  }
  return out;
}

export function buildAudioWorkletProcessorSource(): string {
  return `
class FungalResonatorProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [
      { name: 'pitchRatio', defaultValue: 1.0, minValue: 0.25, maxValue: 4.0 },
      { name: 'combFeedback', defaultValue: 0.45, minValue: 0.0, maxValue: 0.92 },
      { name: 'sporeGain', defaultValue: 0.12, minValue: 0.0, maxValue: 1.0 }
    ];
  }
  process(inputs, outputs, parameters) {
    const input = inputs[0]?.[0];
    const output = outputs[0]?.[0];
    if (!output) return true;
    const gain = parameters.sporeGain?.[0] ?? 0.12;
    for (let i = 0; i < output.length; i++) {
      const dry = input ? input[i] : 0;
      output[i] = dry * (1.0 - gain * 0.25);
    }
    return true;
  }
}
registerProcessor('fungal-resonator-processor', FungalResonatorProcessor);
`;
}
