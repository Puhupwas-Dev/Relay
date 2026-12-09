import type { Band } from '../sim/types.ts';

export type ProcgenBiomeId = 'bioluminescent-grotto' | 'obsidian-resonance' | 'spore-marsh' | 'crystalline-vault';

export interface BiomeThemePalette {
  id: ProcgenBiomeId;
  displayName: string;
  fogHex: number;
  ambientHex: number;
  wallHex: number;
  floorHex: number;
  mossHex: number;
  crystalHex: number;
  dominantBand: Band;
  sporeDensity: number;
}

export const BIOME_THEMES: Record<ProcgenBiomeId, BiomeThemePalette> = {
  'bioluminescent-grotto': {
    id: 'bioluminescent-grotto',
    displayName: 'Bioluminescent Grotto',
    fogHex: 0x09161b,
    ambientHex: 0x2a5c66,
    wallHex: 0x16242b,
    floorHex: 0x1f333a,
    mossHex: 0x2c6e58,
    crystalHex: 0x6dd3ff,
    dominantBand: 'mid',
    sporeDensity: 0.72,
  },
  'obsidian-resonance': {
    id: 'obsidian-resonance',
    displayName: 'Obsidian Resonance',
    fogHex: 0x120d1a,
    ambientHex: 0x4b3566,
    wallHex: 0x1b1526,
    floorHex: 0x261f36,
    mossHex: 0x3b4d59,
    crystalHex: 0xf4b350,
    dominantBand: 'high',
    sporeDensity: 0.45,
  },
  'spore-marsh': {
    id: 'spore-marsh',
    displayName: 'Spore Marsh',
    fogHex: 0x0c1912,
    ambientHex: 0x346144,
    wallHex: 0x18291e,
    floorHex: 0x213829,
    mossHex: 0x3f8f5c,
    crystalHex: 0x3be8d0,
    dominantBand: 'low',
    sporeDensity: 0.92,
  },
  'crystalline-vault': {
    id: 'crystalline-vault',
    displayName: 'Crystalline Vault',
    fogHex: 0x0d1421,
    ambientHex: 0x38547a,
    wallHex: 0x192336,
    floorHex: 0x23314a,
    mossHex: 0x2d5e63,
    crystalHex: 0x8be9fd,
    dominantBand: 'high',
    sporeDensity: 0.54,
  },
};

export function selectBiomeThemeForSeed(seed: number): BiomeThemePalette {
  const keys = Object.keys(BIOME_THEMES) as ProcgenBiomeId[];
  const chosen = keys[Math.abs(seed) % keys.length] ?? 'bioluminescent-grotto';
  return BIOME_THEMES[chosen];
}
