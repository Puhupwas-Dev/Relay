export type Band = 'low' | 'mid' | 'high';

export type TileKind = 'void' | 'floor' | 'wall' | 'moss' | 'exit';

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
}

export type SentinelMode = 'patrol' | 'investigate' | 'alert';

export interface Sentinel {
  id: string;
  x: number;
  z: number;
  facing: GridPos;
  patrol: GridPos[];
  patrolIndex: number;
  mode: SentinelMode;
  target: GridPos | null;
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
  width: number;
  height: number;
  rows: string[];
  playerStart: GridPos;
  relays: Omit<RelayNode, 'cooldown'>[];
  sentinels: {
    id: string;
    patrol: GridPos[];
    facing?: GridPos;
  }[];
}

export type PlayStatus = 'playing' | 'won' | 'caught';

export type PlayerAction =
  | { type: 'move'; dx: number; dz: number }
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
  width: number;
  height: number;
  tiles: TileKind[][];
  player: GridPos;
  selectedBand: Band;
  turn: number;
  status: PlayStatus;
  relays: RelayNode[];
  sentinels: Sentinel[];
  lastEvents: AcousticEvent[];
  activeRelays: string[];
  actions: PlayerAction[];
}
