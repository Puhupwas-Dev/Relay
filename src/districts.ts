import { DistrictId } from './types.js';
export interface DistrictSpec { id: DistrictId; name: string; ambientNoise: number; biome: string; shelterCapacity: number; }
export const DISTRICTS: Record<DistrictId, DistrictSpec> = {
  foundry: { id: 'foundry', name: 'Cinder Foundry', ambientNoise: 0.35, biome: 'industrial_basalt', shelterCapacity: 4 },
  canopy: { id: 'canopy', name: 'Whisper Canopy', ambientNoise: 0.12, biome: 'mist_timber', shelterCapacity: 6 },
  relay_spire: { id: 'relay_spire', name: 'Relay Spire', ambientNoise: 0.22, biome: 'wind_array', shelterCapacity: 3 },
  mire: { id: 'mire', name: 'Silt Mire', ambientNoise: 0.18, biome: 'marsh_reed', shelterCapacity: 5 },
  vault: { id: 'vault', name: 'Echo Vault', ambientNoise: 0.05, biome: 'subterranean_stone', shelterCapacity: 2 },
};
export function getDistrictSpec(id: DistrictId): DistrictSpec { return DISTRICTS[id]; }
