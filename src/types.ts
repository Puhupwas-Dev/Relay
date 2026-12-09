export type Band = 'low' | 'mid' | 'high' | 'sub' | 'pulse';

export type DistrictId =
  | 'foundry'
  | 'nave'
  | 'sanctum'
  | 'causeway'
  | 'crystal'
  | 'abyssal'
  | string;

export type HearingLevel = 'low' | 'mid' | 'high' | 'all' | 'none' | string;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface GridPoint {
  x: number;
  z: number;
}

export interface AcousticPulse {
  id?: string;
  origin?: GridPoint | Vec3;
  source?: Vec3;
  band?: Band;
  amplitude?: number;
  radius?: number;
  strength?: number;
  district?: DistrictId;
  timestamp?: number;
  viaRelayIds?: string[];
}

export interface SentinelState {
  id: string;
  x: number;
  z: number;
  alertLevel: number;
  facing?: GridPoint;
  mode?: string;
  target?: GridPoint | null;
  waitTurns?: number;
  patrol?: GridPoint[];
  patrolIndex?: number;
  hearing?: HearingLevel;
  archetype?: string;
}

export interface RelayNode {
  id: string;
  x: number;
  z: number;
  accepts: Band;
  emits: Band;
  links: string[];
  active: boolean;
  cooldown?: number;
  overload?: number;
}

export interface TurnAction {
  type: string;
  band?: Band;
  target?: GridPoint;
  dx?: number;
  dz?: number;
  sprint?: boolean;
  x?: number;
  z?: number;
}

export interface SaveSnapshot {
  version: number | string;
  timestamp?: number;
  records?: Record<string, string>;
  district?: DistrictId;
  playerPos?: Vec3;
  health?: number;
  hp?: number;
  stamina?: number;
  credits?: number;
  sentinelAlert?: number;
}
