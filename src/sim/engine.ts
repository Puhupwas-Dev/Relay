import {
  hasLineOfSound,
  isWalkable,
  manhattan,
  propagateSound,
  tileAt,
} from './acoustics.ts';
import { nextStepToward } from './pathfinding.ts';
import { tideAtTurn } from './tides.ts';
import type {
  AcousticDoor,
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
  '*': 'crystal',
  ',': 'water',
  '^': 'fragile',
  'E': 'exit',
};

function posKey(p: GridPos): string {
  return `${p.x},${p.z}`;
}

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
  const doors: AcousticDoor[] = (level.doors ?? []).map((d) => ({
    ...d,
    open: false,
  }));

  for (const door of doors) {
    if (door.z >= 0 && door.z < tiles.length && door.x >= 0 && door.x < tiles[0].length) {
      tiles[door.z][door.x] = 'wall';
    }
  }

  const sentinels: Sentinel[] = level.sentinels.map((s) => {
    const start = s.patrol[0];
    const next = s.patrol[1] ?? start;
    const facing = s.facing ?? {
      x: Math.sign(next.x - start.x),
      z: Math.sign(next.z - start.z),
    };
    return {
      id: s.id,
      archetype: s.archetype ?? 'listener',
      x: start.x,
      z: start.z,
      facing: facing.x === 0 && facing.z === 0 ? { x: 1, z: 0 } : facing,
      hearing: s.hearing ?? 'all',
      patrol: s.patrol.map((p) => ({ ...p })),
      patrolIndex: 0,
      mode: 'patrol',
      target: null,
      memory: [],
      suspicion: {},
      waitTurns: 0,
    };
  });

  return {
    levelId: level.id,
    levelName: level.name,
    parTurns: level.parTurns,
    noiseBudget: level.noiseBudget,
    noiseSpent: 0,
    width: level.width,
    height: level.height,
    tiles,
    player: { ...level.playerStart },
    playerCrouched: false,
    selectedBand: 'mid',
    turn: 0,
    status: 'playing',
    relays: level.relays.map((r) => ({
      ...r,
      links: [...r.links],
      rewriteLinksTo: r.rewriteLinksTo ? [...r.rewriteLinksTo] : undefined,
      cooldown: 0,
      overload: 0,
    })),
    doors,
    sentinels,
    lastEvents: [],
    activeRelays: [],
    actions: [],
    relics: (level.relics ?? []).map((point) => ({ ...point })),
    collectedRelics: (level.relics ?? [])
      .filter((point) => point.x === level.playerStart.x && point.z === level.playerStart.z)
      .map(posKey),
    activatedRelayIds: [],
    tideCycle: level.tideCycle ?? null,
    tidePhase: tideAtTurn(level.tideCycle, 0),
  };
}

export function cloneState(state: GameState): GameState {
  return {
    ...state,
    tiles: state.tiles.map((row) => [...row]),
    player: { ...state.player },
    playerCrouched: state.playerCrouched,
    relays: state.relays.map((r) => ({
      ...r,
      links: [...r.links],
      rewriteLinksTo: r.rewriteLinksTo ? [...r.rewriteLinksTo] : undefined,
    })),
    doors: state.doors.map((d) => ({ ...d })),
    sentinels: state.sentinels.map((s) => ({
      ...s,
      facing: { ...s.facing },
      patrol: s.patrol.map((p) => ({ ...p })),
      target: s.target ? { ...s.target } : null,
      memory: s.memory.map((m) => ({ ...m })),
      suspicion: { ...s.suspicion },
    })),
    lastEvents: state.lastEvents.map((e) => ({
      ...e,
      origin: { ...e.origin },
      arrival: { ...e.arrival },
      viaRelayIds: [...e.viaRelayIds],
    })),
    activeRelays: [...state.activeRelays],
    actions: [...state.actions],
    relics: state.relics.map((point) => ({ ...point })),
    collectedRelics: [...state.collectedRelics],
    activatedRelayIds: [...state.activatedRelayIds],
    tideCycle: state.tideCycle,
    tidePhase: state.tidePhase,
  };
}

function sentinelSeesPlayer(
  tiles: TileKind[][],
  sentinel: Sentinel,
  player: GridPos,
  playerCrouched: boolean,
): boolean {
  if (sentinel.archetype === 'blind') return false;
  const dx = player.x - sentinel.x;
  const dz = player.z - sentinel.z;
  const dist = Math.abs(dx) + Math.abs(dz);
  if (dist === 0) return true;
  const visionRange = sentinel.archetype === 'hunter' ? (playerCrouched ? 2 : 5) : (playerCrouched ? 1 : 3);
  if (dist > visionRange) return false;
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
    if (sentinel.archetype === 'warden' && ev.viaRelayIds.length === 0) continue;
    if (sentinel.hearing !== 'all' && sentinel.hearing !== ev.band) continue;
    const dist = manhattan(sentinel, ev.arrival);
    const hearingBonus = sentinel.archetype === 'hunter' ? 2 : 0;
    if (dist > ev.intensity + hearingBonus) continue;
    if (!hasLineOfSound(tiles, sentinel, ev.arrival) && ev.viaRelayIds.length === 0) {
      continue;
    }
    const repeats = sentinel.suspicion[posKey(ev.arrival)] ?? 0;
    if (repeats >= 3) continue;

    const relayBonus = ev.viaRelayIds.length > 0 ? 3 : 0;
    const score = ev.intensity + hearingBonus - dist + relayBonus - repeats;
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
  const previous = { x: sentinel.x, z: sentinel.z };
  sentinel.facing = {
    x: Math.sign(step.x - sentinel.x),
    z: Math.sign(step.z - sentinel.z),
  };
  sentinel.x = step.x;
  sentinel.z = step.z;
  if (tileAt(tiles, previous.x, previous.z) === 'fragile') {
    tiles[previous.z][previous.x] = 'void';
  }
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
    if (relay.cooldown > 0) {
      relay.cooldown -= 1;
      if (relay.cooldown === 0 && relay.overload >= 2) {
        relay.overload = 0;
      }
    } else if (relay.overload > 0) {
      relay.overload -= 1;
    }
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
    const relicKey = posKey(next.player);
    if (next.relics.some((point) => posKey(point) === relicKey) && !next.collectedRelics.includes(relicKey)) {
      next.collectedRelics.push(relicKey);
    }
    if (tileAt(next.tiles, state.player.x, state.player.z) === 'fragile') {
      next.tiles[state.player.z][state.player.x] = 'void';
    }
    if (tileAt(next.tiles, tx, tz) !== 'moss' && !next.playerCrouched) {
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
  } else if (action.type === 'crouch') {
    next.playerCrouched = !next.playerCrouched;
  }

  next.turn += 1;
  next.tidePhase = tideAtTurn(next.tideCycle, next.turn);
  next.actions.push(action);

  if (tileAt(next.tiles, next.player.x, next.player.z) === 'exit') {
    next.lastEvents = [];
    next.activeRelays = [];
    next.status = 'won';
    return next;
  }

  if (soundOrigin && soundBand) {
    next.noiseSpent += 1;
    const { events, triggeredRelayIds } = propagateSound(
      next.tiles,
      next.relays,
      soundOrigin,
      soundBand,
      next.tidePhase,
    );
    next.lastEvents = events;
    next.activeRelays = triggeredRelayIds;

    for (const relay of next.relays) {
      if (!triggeredRelayIds.includes(relay.id)) continue;
      if (!next.activatedRelayIds.includes(relay.id)) next.activatedRelayIds.push(relay.id);
      relay.overload += 1;
      relay.cooldown = relay.overload >= 2 ? 3 : 1;
      if (relay.rewriteLinksTo) {
        const prev = relay.links;
        relay.links = relay.rewriteLinksTo;
        relay.rewriteLinksTo = prev;
      }
    }

    for (const door of next.doors) {
      if (door.open) continue;
      const matched = events.some(
        (ev) => ev.viaRelayIds.includes(door.relayId) && ev.band === door.band,
      );
      if (matched) {
        door.open = true;
        next.tiles[door.z][door.x] = 'floor';
      }
    }
  } else {
    next.lastEvents = [];
    next.activeRelays = [];
  }

  const alertedPositions: GridPos[] = [];

  for (const sentinel of next.sentinels) {
    const heard = pickHeardTarget(next.tiles, sentinel, next.lastEvents);
    if (heard) {
      const k = posKey(heard);
      sentinel.suspicion[k] = (sentinel.suspicion[k] ?? 0) + 1;
      if (sentinel.target) {
        sentinel.memory = [sentinel.target, ...sentinel.memory].slice(0, 2);
      }
      sentinel.mode = 'investigate';
      sentinel.target = heard;
      sentinel.waitTurns = 2;
    }

    if (sentinel.mode === 'investigate' && sentinel.target) {
      if (sentinel.x === sentinel.target.x && sentinel.z === sentinel.target.z) {
        sentinel.waitTurns -= 1;
        if (sentinel.waitTurns <= 0) {
          const recalled = sentinel.memory.shift() ?? null;
          sentinel.target = recalled;
          if (!recalled) sentinel.mode = 'patrol';
          else sentinel.waitTurns = 1;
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
      sentinelSeesPlayer(next.tiles, sentinel, next.player, next.playerCrouched)
    ) {
      sentinel.mode = 'alert';
      next.status = 'caught';
      alertedPositions.push({ x: sentinel.x, z: sentinel.z });
    }
  }

  if (alertedPositions.length > 0) {
    for (const sentinel of next.sentinels) {
      if (sentinel.mode === 'alert') continue;
      const nearby = alertedPositions.find((p) => manhattan(sentinel, p) <= 4);
      if (nearby) {
        sentinel.mode = 'investigate';
        sentinel.target = { ...nearby };
        sentinel.waitTurns = 2;
      }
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
