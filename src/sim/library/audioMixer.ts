import type { Band } from '../types.ts';

export interface ChannelGainConfig {
  masterGain: number;
  sfxGain: number;
  ambientGain: number;
  voiceCueGain: number;
  bandTrimDb: Record<Band, number>;
}

export const DEFAULT_MIXER_CONFIG: ChannelGainConfig = {
  masterGain: 0.8,
  sfxGain: 0.85,
  ambientGain: 0.55,
  voiceCueGain: 0.9,
  bandTrimDb: {
    low: 1.5,
    mid: 0.0,
    high: -1.5,
  },
};

export function clampGain(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Number(Math.max(0, Math.min(1, val)).toFixed(3));
}

export function sanitizeMixerConfig(input: Partial<ChannelGainConfig> | null | undefined): ChannelGainConfig {
  const src = input ?? {};
  const trim = src.bandTrimDb ?? DEFAULT_MIXER_CONFIG.bandTrimDb;
  const clampDb = (db: unknown, fallback: number): number => {
    if (typeof db !== 'number' || !Number.isFinite(db)) return fallback;
    return Number(Math.max(-12, Math.min(12, db)).toFixed(2));
  };
  return {
    masterGain: clampGain(src.masterGain ?? DEFAULT_MIXER_CONFIG.masterGain),
    sfxGain: clampGain(src.sfxGain ?? DEFAULT_MIXER_CONFIG.sfxGain),
    ambientGain: clampGain(src.ambientGain ?? DEFAULT_MIXER_CONFIG.ambientGain),
    voiceCueGain: clampGain(src.voiceCueGain ?? DEFAULT_MIXER_CONFIG.voiceCueGain),
    bandTrimDb: {
      low: clampDb(trim.low, DEFAULT_MIXER_CONFIG.bandTrimDb.low),
      mid: clampDb(trim.mid, DEFAULT_MIXER_CONFIG.bandTrimDb.mid),
      high: clampDb(trim.high, DEFAULT_MIXER_CONFIG.bandTrimDb.high),
    },
  };
}

export function computeEffectiveBandGain(
  config: ChannelGainConfig,
  channel: 'sfx' | 'ambient' | 'voice',
  band: Band,
  muted = false,
): number {
  if (muted) return 0;
  const chGain =
    channel === 'sfx' ? config.sfxGain : channel === 'ambient' ? config.ambientGain : config.voiceCueGain;
  const db = config.bandTrimDb[band] ?? 0;
  const linearDb = 10 ** (db / 20);
  return Number(Math.max(0, Math.min(1.5, config.masterGain * chGain * linearDb)).toFixed(4));
}
