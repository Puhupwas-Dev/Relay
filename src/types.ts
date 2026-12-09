export type DistrictId = 'foundry' | 'canopy' | 'relay_spire' | 'mire' | 'vault';
export interface Vec3 { x: number; y: number; z: number; }
export interface AcousticPulse { id: string; source: Vec3; amplitude: number; radius: number; district: DistrictId; timestamp: number; }
export interface SaveSnapshot { version: string; district: DistrictId; playerPos: Vec3; health: number; stamina: number; credits: number; sentinelAlert: number; }

export interface SentinelState {
  id: string;
  x: number;
  z: number;
  alertLevel: number;
  patrol?: Array<{ x: number; z: number }>;
}

export interface TurnAction {
  type: string;
  band?: Band;
  target?: { x: number; z: number };
}
