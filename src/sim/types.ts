export type Band = 'low' | 'mid' | 'high';
import type { TidePhase } from './tides.ts';

export type TileKind = 'void' | 'floor' | 'wall' | 'moss' | 'crystal' | 'water' | 'fragile' | 'exit';

export type HearingProfile = 'all' | Band;

export interface GridPos {
  x: number;
  z: number;
}

export interface RelayNode {
  id: string;
  x: number;
  z: number;
  accepts: Band;
  emits: Band;
  links: string[];
  cooldown: number;
  overload: number;
  rewriteLinksTo?: string[];
}

export interface AcousticDoor {
  id: string;
  x: number;
  z: number;
  relayId: string;
  band: Band;
  open: boolean;
}

export type SentinelMode = 'patrol' | 'investigate' | 'alert';
export type SentinelArchetype = 'listener' | 'warden' | 'blind' | 'hunter';

export interface Sentinel {
  id: string;
  archetype: SentinelArchetype;
  x: number;
  z: number;
  facing: GridPos;
  hearing: HearingProfile;
  patrol: GridPos[];
  patrolIndex: number;
  mode: SentinelMode;
  target: GridPos | null;
  memory: GridPos[];
  suspicion: Record<string, number>;
  waitTurns: number;
}

export interface AcousticEvent {
  origin: GridPos;
  arrival: GridPos;
  band: Band;
  intensity: number;
  viaRelayIds: string[];
  reflected: boolean;
}

export interface EchoRing {
  id: number;
  x: number;
  z: number;
  band: Band;
  radius: number;
  maxRadius: number;
  age: number;
  duration: number;
}

export interface LevelDefinition {
  id: string;
  name: string;
  parTurns: number;
  noiseBudget: number;
  width: number;
  height: number;
  rows: string[];
  playerStart: GridPos;
  relays: Omit<RelayNode, 'cooldown' | 'overload'>[];
  doors?: Omit<AcousticDoor, 'open'>[];
  sentinels: {
    id: string;
    archetype?: SentinelArchetype;
    hearing?: HearingProfile;
    patrol: GridPos[];
    facing?: GridPos;
  }[];
  relics?: GridPos[];
  tideCycle?: number;
}

export type PlayStatus = 'playing' | 'won' | 'caught';

export type PlayerAction =
  | { type: 'move'; dx: number; dz: number }
  | { type: 'crouch' }
  | { type: 'pulse'; band: Band }
  | { type: 'toss'; x: number; z: number; band: Band }
  | { type: 'wait' };

export interface ReplayRecord {
  levelId: string;
  actions: PlayerAction[];
}

export interface GameState {
  levelId: string;
  levelName: string;
  parTurns: number;
  noiseBudget: number;
  noiseSpent: number;
  width: number;
  height: number;
  tiles: TileKind[][];
  player: GridPos;
  playerCrouched: boolean;
  selectedBand: Band;
  turn: number;
  status: PlayStatus;
  relays: RelayNode[];
  doors: AcousticDoor[];
  sentinels: Sentinel[];
  lastEvents: AcousticEvent[];
  activeRelays: string[];
  actions: PlayerAction[];
  relics: GridPos[];
  collectedRelics: string[];
  activatedRelayIds: string[];
  tideCycle: number | null;
  tidePhase: TidePhase;
}
