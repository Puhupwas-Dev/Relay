import {
  hasLineOfSound,
  isWalkable,
  manhattan,
  propagateSound,
  tileAt,
} from './acoustics.ts';
import { nextStepToward } from './pathfinding.ts';
import type {
  AcousticEvent,
  Band,
  GameState,
  GridPos,
  LevelDefinition,
  PlayerAction,
  Sentinel,
  TileKind,
} from './types.ts';

const CHAR_TO_TILE: Record<string, TileKind> = {
  ' ': 'void',
  '.': 'floor',
  '#': 'wall',
  '~': 'moss',
  'E': 'exit',
};

export function parseRows(rows: string[], width: number, height: number): TileKind[][] {
  const grid: TileKind[][] = [];
  for (let z = 0; z < height; z++) {
    const raw = rows[z] ?? '';
    const row: TileKind[] = [];
    for (let x = 0; x < width; x++) {
      row.push(CHAR_TO_TILE[raw[x] ?? ' '] ?? 'void');
    }
    grid.push(row);
  }
  return grid;
}

export function createInitialState(level: LevelDefinition): GameState {
  const tiles = parseRows(level.rows, level.width, level.height);
  const sentinels: Sentinel[] = level.sentinels.map((s) => {
    const start = s.patrol[0];
    const next = s.patrol[1] ?? start;
    const facing = s.facing ?? {
      x: Math.sign(next.x - start.x),
      z: Math.sign(next.z - start.z),
    };
    return {
      id: s.id,
      x: start.x,
      z: start.z,
      facing: facing.x === 0 && facing.z === 0 ? { x: 1, z: 0 } : facing,
      patrol: s.patrol.map((p) => ({ ...p })),
      patrolIndex: 0,
      mode: 'patrol',
      target: null,
      waitTurns: 0,
    };
  });

  return {
    levelId: level.id,
    levelName: level.name,
    parTurns: level.parTurns,
    width: level.width,
    height: level.height,
    tiles,
    player: { ...level.playerStart },
    selectedBand: 'mid',
    turn: 0,
    status: 'playing',
    relays: level.relays.map((r) => ({
      ...r,
      links: [...r.links],
      cooldown: 0,
    })),
    sentinels,
    lastEvents: [],
    activeRelays: [],
    actions: [],
  };
}

export function cloneState(state: GameState): GameState {
  return {
    ...state,
    player: { ...state.player },
    relays: state.relays.map((r) => ({ ...r, links: [...r.links] })),
    sentinels: state.sentinels.map((s) => ({
      ...s,
      facing: { ...s.facing },
      patrol: s.patrol.map((p) => ({ ...p })),
      target: s.target ? { ...s.target } : null,
    })),
    lastEvents: state.lastEvents.map((e) => ({
      ...e,
      origin: { ...e.origin },
      arrival: { ...e.arrival },
      viaRelayIds: [...e.viaRelayIds],
    })),
    activeRelays: [...state.activeRelays],
    actions: [...state.actions],
  };
}

function sentinelSeesPlayer(
  tiles: TileKind[][],
  sentinel: Sentinel,
  player: GridPos,
): boolean {
  const dx = player.x - sentinel.x;
  const dz = player.z - sentinel.z;
  const dist = Math.abs(dx) + Math.abs(dz);
  if (dist === 0) return true;
  if (dist > 3) return false;
  const dot = dx * sentinel.facing.x + dz * sentinel.facing.z;
  if (dot <= 0) return false;
  return hasLineOfSound(tiles, sentinel, player);
}

function pickHeardTarget(
  tiles: TileKind[][],
  sentinel: Sentinel,
  events: AcousticEvent[],
): GridPos | null {
  let bestScore = -1;
  let bestTarget: GridPos | null = null;

  for (const ev of events) {
    const dist = manhattan(sentinel, ev.arrival);
    if (dist > ev.intensity) continue;
    if (!hasLineOfSound(tiles, sentinel, ev.arrival) && ev.viaRelayIds.length === 0) {
      continue;
    }
    const relayBonus = ev.viaRelayIds.length > 0 ? 3 : 0;
    const score = ev.intensity - dist + relayBonus;
    if (score > bestScore) {
      bestScore = score;
      bestTarget = { ...ev.arrival };
    }
  }

  return bestTarget;
}

function moveSentinelToward(
  tiles: TileKind[][],
  sentinel: Sentinel,
  goal: GridPos,
): void {
  const step = nextStepToward(tiles, sentinel, goal);
  if (!step) return;
  sentinel.facing = {
    x: Math.sign(step.x - sentinel.x),
    z: Math.sign(step.z - sentinel.z),
  };
  sentinel.x = step.x;
  sentinel.z = step.z;
}

export function canTossTo(state: GameState, target: GridPos): boolean {
  if (!isWalkable(state.tiles, target.x, target.z)) return false;
  const dist = manhattan(state.player, target);
  if (dist < 1 || dist > 4) return false;
  return hasLineOfSound(state.tiles, state.player, target);
}

export function stepGame(state: GameState, action: PlayerAction): GameState {
  if (state.status !== 'playing') return state;

  const next = cloneState(state);
  for (const relay of next.relays) {
    if (relay.cooldown > 0) relay.cooldown -= 1;
  }

  let soundOrigin: GridPos | null = null;
  let soundBand: Band | null = null;

  if (action.type === 'move') {
    const tx = next.player.x + action.dx;
    const tz = next.player.z + action.dz;
    if (!isWalkable(next.tiles, tx, tz)) {
      return state;
    }
    next.player.x = tx;
    next.player.z = tz;
    if (tileAt(next.tiles, tx, tz) !== 'moss') {
      soundOrigin = { x: tx, z: tz };
      soundBand = 'low';
    }
  } else if (action.type === 'pulse') {
    next.selectedBand = action.band;
    soundOrigin = { ...next.player };
    soundBand = action.band;
  } else if (action.type === 'toss') {
    const target = { x: action.x, z: action.z };
    if (!canTossTo(next, target)) {
      return state;
    }
    next.selectedBand = action.band;
    soundOrigin = target;
    soundBand = action.band;
  }

  next.turn += 1;
  next.actions.push(action);

  if (tileAt(next.tiles, next.player.x, next.player.z) === 'exit') {
    next.lastEvents = [];
    next.activeRelays = [];
    next.status = 'won';
    return next;
  }

  if (soundOrigin && soundBand) {
    const { events, triggeredRelayIds } = propagateSound(
      next.tiles,
      next.relays,
      soundOrigin,
      soundBand,
    );
    next.lastEvents = events;
    next.activeRelays = triggeredRelayIds;
    for (const relay of next.relays) {
      if (triggeredRelayIds.includes(relay.id)) {
        relay.cooldown = 1;
      }
    }
  } else {
    next.lastEvents = [];
    next.activeRelays = [];
  }

  for (const sentinel of next.sentinels) {
    const heard = pickHeardTarget(next.tiles, sentinel, next.lastEvents);
    if (heard) {
      sentinel.mode = 'investigate';
      sentinel.target = heard;
      sentinel.waitTurns = 2;
    }

    if (sentinel.mode === 'investigate' && sentinel.target) {
      if (sentinel.x === sentinel.target.x && sentinel.z === sentinel.target.z) {
        sentinel.waitTurns -= 1;
        if (sentinel.waitTurns <= 0) {
          sentinel.mode = 'patrol';
          sentinel.target = null;
        }
      } else {
        moveSentinelToward(next.tiles, sentinel, sentinel.target);
      }
    } else if (sentinel.patrol.length > 1) {
      const waypoint = sentinel.patrol[sentinel.patrolIndex];
      if (sentinel.x === waypoint.x && sentinel.z === waypoint.z) {
        sentinel.patrolIndex = (sentinel.patrolIndex + 1) % sentinel.patrol.length;
      }
      moveSentinelToward(next.tiles, sentinel, sentinel.patrol[sentinel.patrolIndex]);
    }

    if (
      (sentinel.x === next.player.x && sentinel.z === next.player.z) ||
      sentinelSeesPlayer(next.tiles, sentinel, next.player)
    ) {
      sentinel.mode = 'alert';
      next.status = 'caught';
    }
  }

  return next;
}

export function runReplay(level: LevelDefinition, actions: PlayerAction[]): GameState {
  let state = createInitialState(level);
  for (const action of actions) {
    state = stepGame(state, action);
  }
  return state;
}
