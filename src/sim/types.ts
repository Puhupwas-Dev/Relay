export type Band = 'low' | 'mid' | 'high';
import type { TidePhase } from './tides.ts';
import type { DifficultyPreset } from './survival.ts';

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

export interface WorldRegion {
  id: string;
  name: string;
  biome: 'cistern' | 'nave' | 'aqueduct' | 'watchtower' | 'sanctum';
  bounds: {
    minX: number;
    minZ: number;
    maxX: number;
    maxZ: number;
  };
  summary: string;
  recommendedBand: Band;
}

export interface WorldLandmark {
  id: string;
  name: string;
  regionId: string;
  x: number;
  z: number;
  kind: 'beacon' | 'shortcut' | 'vista' | 'archive' | 'gate';
  description: string;
}

export interface WorldCheckpoint {
  id: string;
  name: string;
  regionId: string;
  x: number;
  z: number;
}

export interface WorldObjective {
  id: string;
  title: string;
  description: string;
  kind: 'main' | 'optional';
  regionId: string;
  targetPos?: GridPos;
  requiredRelayIds?: string[];
  requiredRelicCount?: number;
}

export interface LevelDefinition {
  id: string;
  name: string;
  parTurns: number;
  /** Optional per-level real-time budget; otherwise derived from level size and par. */
  timeLimitSeconds?: number;
  /** Presentation settings for specially scaled architectural stages. */
  architecture?: 'cavern' | 'manor';
  playerScale?: number;
  wallHeight?: number;
  ceilingHeight?: number;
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
  decoyCharges?: number;
  tideCycle?: number;
  isWorld?: boolean;
  chunkSize?: number;
  regions?: WorldRegion[];
  landmarks?: WorldLandmark[];
  checkpoints?: WorldCheckpoint[];
  objectives?: WorldObjective[];
}

export type PlayStatus = 'playing' | 'won' | 'caught';

export type PlayerAction =
  | { type: 'move'; dx: number; dz: number; sprint?: boolean }
  | { type: 'use-patch' }
  | { type: 'crouch' }
  | { type: 'pulse'; band: Band }
  | { type: 'toss'; x: number; z: number; band: Band }
  | { type: 'decoy'; x: number; z: number; band: Band }
  | { type: 'wait' };

export interface ReplayRecord {
  levelId: string;
  actions: PlayerAction[];
}

export interface GameState {
  levelId: string;
  levelName: string;
  architecture: 'cavern' | 'manor';
  playerScale: number;
  wallHeight: number;
  ceilingHeight: number;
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
  isWorld: boolean;
  chunkSize: number;
  activeChunkKeys: string[];
  discoveredRegionIds: string[];
  currentRegionId: string | null;
  activatedCheckpointIds: string[];
  activeCheckpointPos: GridPos | null;
  completedObjectiveIds: string[];
  decoyCharges: number;
  maxDecoyCharges: number;
  activeDecoy: { x: number; z: number; band: Band; remainingTurns: number } | null;
  longestRelayChain: number;
  difficulty: DifficultyPreset;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  lives: number;
  maxLives: number;
  lastDamageTurn: number;
  softSolesEquipped: boolean;
  beaconTunerEquipped: boolean;
}

export type { SentinelState, TurnAction } from '../types.ts';
