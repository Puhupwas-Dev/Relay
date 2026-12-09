import {
  hasLineOfSound,
  isWalkable,
  manhattan,
  propagateSound,
  tileAt,
} from './acoustics.ts';
import { nextStepToward } from './pathfinding.ts';
import {
  boundedNextStep,
  DEFAULT_CHUNK_SIZE,
  WorldSpatialIndex,
} from './spatial.ts';
import { tideAtTurn } from './tides.ts';
import { getDifficultyConfig, type DifficultyPreset } from './survival.ts';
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
import {
  computeActiveChunks,
  evaluateWorldObjectives,
  findCheckpointAt,
  findRegionAt,
  isWithinActiveChunks,
} from './world.ts';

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

export interface InitialStateOptions {
  difficulty?: DifficultyPreset;
  bonusHealth?: number;
  bonusStamina?: number;
  bonusLives?: number;
  bonusDecoys?: number;
  softSolesEquipped?: boolean;
  beaconTunerEquipped?: boolean;
}

export function createInitialState(level: LevelDefinition, options: InitialStateOptions = {}): GameState {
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

  const isWorld = Boolean(level.isWorld);
  const diffCfg = getDifficultyConfig(options.difficulty);
  const maxHealth = diffCfg.maxHealth + (options.bonusHealth ?? 0);
  const maxStamina = diffCfg.maxStamina + (options.bonusStamina ?? 0);
  const maxLives = diffCfg.maxLives + (options.bonusLives ?? 0);
  const baseDecoys = (level.decoyCharges ?? (isWorld ? 3 : 2)) + (options.bonusDecoys ?? 0);
  const chunkSize = level.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const startRegion = findRegionAt(level.regions, level.playerStart);
  const startCheckpoint = findCheckpointAt(level.checkpoints, level.playerStart);

  const initial: GameState = {
    levelId: level.id,
    levelName: level.name,
    architecture: level.architecture ?? 'cavern',
    playerScale: level.playerScale ?? 1,
    wallHeight: level.wallHeight ?? 0.62,
    ceilingHeight: level.ceilingHeight ?? 4.65,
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
    isWorld,
    chunkSize,
    activeChunkKeys: computeActiveChunks(level, level.playerStart, 1),
    discoveredRegionIds: startRegion ? [startRegion.id] : [],
    currentRegionId: startRegion ? startRegion.id : null,
    activatedCheckpointIds: startCheckpoint ? [startCheckpoint.id] : [],
    activeCheckpointPos: startCheckpoint ? { x: startCheckpoint.x, z: startCheckpoint.z } : { ...level.playerStart },
    completedObjectiveIds: [],
    decoyCharges: baseDecoys,
    maxDecoyCharges: baseDecoys,
    activeDecoy: null,
    longestRelayChain: 0,
    difficulty: diffCfg.id,
    health: maxHealth,
    maxHealth,
    stamina: maxStamina,
    maxStamina,
    lives: maxLives,
    maxLives,
    lastDamageTurn: -99,
    softSolesEquipped: Boolean(options.softSolesEquipped),
    beaconTunerEquipped: Boolean(options.beaconTunerEquipped),
  };

  initial.completedObjectiveIds = evaluateWorldObjectives(level, initial);
  return initial;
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
    activeChunkKeys: [...state.activeChunkKeys],
    discoveredRegionIds: [...state.discoveredRegionIds],
    activatedCheckpointIds: [...state.activatedCheckpointIds],
    activeCheckpointPos: state.activeCheckpointPos ? { ...state.activeCheckpointPos } : null,
    completedObjectiveIds: [...state.completedObjectiveIds],
    decoyCharges: state.decoyCharges,
    maxDecoyCharges: state.maxDecoyCharges,
    activeDecoy: state.activeDecoy ? { ...state.activeDecoy } : null,
    longestRelayChain: state.longestRelayChain,
    difficulty: state.difficulty,
    health: state.health,
    maxHealth: state.maxHealth,
    stamina: state.stamina,
    maxStamina: state.maxStamina,
    lives: state.lives,
    maxLives: state.maxLives,
    lastDamageTurn: state.lastDamageTurn,
    softSolesEquipped: state.softSolesEquipped,
    beaconTunerEquipped: state.beaconTunerEquipped,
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
  useBoundedSearch: boolean,
): void {
  const step = useBoundedSearch
    ? boundedNextStep(tiles, sentinel, goal, 700)
    : nextStepToward(tiles, sentinel, goal);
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

export function stepGame(
  state: GameState,
  action: PlayerAction,
  levelMeta?: LevelDefinition,
): GameState {
  if (state.status !== 'playing') return state;

  const next = cloneState(state);
  const spatial = new WorldSpatialIndex(
    next.width,
    next.height,
    next.relays,
    next.doors,
    next.sentinels,
    next.relics,
  );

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

  const diffCfg = getDifficultyConfig(next.difficulty);
  if (action.type === 'move') {
    const wantsSprint = Boolean(action.sprint) && next.stamina >= diffCfg.staminaCostSprint;
    const stepCount = wantsSprint ? 2 : 1;
    let curX = next.player.x;
    let curZ = next.player.z;
    let movedSteps = 0;
    for (let s = 0; s < stepCount; s++) {
      const tx = curX + action.dx;
      const tz = curZ + action.dz;
      if (!isWalkable(next.tiles, tx, tz)) break;
      if (tileAt(next.tiles, curX, curZ) === 'fragile') {
        next.tiles[curZ][curX] = 'void';
      }
      curX = tx;
      curZ = tz;
      movedSteps += 1;
      const relicKey = posKey({ x: curX, z: curZ });
      if (spatial.hasRelicAt(curX, curZ) && !next.collectedRelics.includes(relicKey)) {
        next.collectedRelics.push(relicKey);
      }
      if (tileAt(next.tiles, curX, curZ) === 'exit') break;
    }
    if (movedSteps === 0) {
      return state;
    }
    next.player.x = curX;
    next.player.z = curZ;
    if (movedSteps === 2) {
      next.playerCrouched = false;
      next.stamina = Math.max(0, next.stamina - diffCfg.staminaCostSprint);
      if (tileAt(next.tiles, curX, curZ) !== 'moss') {
        soundOrigin = { x: curX, z: curZ };
        soundBand = next.softSolesEquipped ? 'low' : 'mid';
      }
    } else {
      next.stamina = Math.min(next.maxStamina, next.stamina + diffCfg.staminaRecoveryStep);
      if (tileAt(next.tiles, curX, curZ) !== 'moss' && !next.playerCrouched) {
        soundOrigin = { x: curX, z: curZ };
        soundBand = 'low';
      }
    }
  } else if (action.type === 'use-patch') {
    if (next.health >= next.maxHealth && next.stamina >= next.maxStamina) {
      return state;
    }
    next.health = Math.min(next.maxHealth, next.health + 1);
    next.stamina = Math.min(next.maxStamina, next.stamina + 2);
  } else if (action.type === 'wait') {
    next.stamina = Math.min(next.maxStamina, next.stamina + diffCfg.staminaRecoveryWait);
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
  } else if (action.type === 'decoy') {
    const target = { x: action.x, z: action.z };
    if (next.decoyCharges <= 0 || !canTossTo(next, target)) {
      return state;
    }
    next.decoyCharges -= 1;
    next.selectedBand = action.band;
    next.activeDecoy = { x: target.x, z: target.z, band: action.band, remainingTurns: 2 };
    soundOrigin = target;
    soundBand = action.band;
  } else if (action.type === 'crouch') {
    next.playerCrouched = !next.playerCrouched;
    next.stamina = Math.min(next.maxStamina, next.stamina + diffCfg.staminaRecoveryStep);
  }

  next.turn += 1;
  next.tidePhase = tideAtTurn(next.tideCycle, next.turn);
  next.actions.push(action);

  if (next.isWorld) {
    next.activeChunkKeys = computeActiveChunks(
      { width: next.width, height: next.height, isWorld: true, chunkSize: next.chunkSize },
      next.player,
      1,
    );
    if (levelMeta) {
      const region = findRegionAt(levelMeta.regions, next.player);
      if (region) {
        next.currentRegionId = region.id;
        if (!next.discoveredRegionIds.includes(region.id)) {
          next.discoveredRegionIds.push(region.id);
        }
      }
      const checkpoint = findCheckpointAt(levelMeta.checkpoints, next.player);
      if (checkpoint) {
        next.activeCheckpointPos = { x: checkpoint.x, z: checkpoint.z };
        next.health = next.maxHealth;
        next.stamina = next.maxStamina;
        if (!next.activatedCheckpointIds.includes(checkpoint.id)) {
          next.activatedCheckpointIds.push(checkpoint.id);
          if (next.beaconTunerEquipped) {
            next.decoyCharges = Math.min(next.maxDecoyCharges + 1, next.decoyCharges + 1);
          }
        }
      }
    }
  }

  if (tileAt(next.tiles, next.player.x, next.player.z) === 'exit') {
    next.lastEvents = [];
    next.activeRelays = [];
    next.status = 'won';
    if (levelMeta) {
      next.completedObjectiveIds = evaluateWorldObjectives(levelMeta, next);
    }
    return next;
  }

  if (!soundOrigin && next.activeDecoy && next.activeDecoy.remainingTurns > 0) {
    soundOrigin = { x: next.activeDecoy.x, z: next.activeDecoy.z };
    soundBand = next.activeDecoy.band;
    next.activeDecoy.remainingTurns -= 1;
    if (next.activeDecoy.remainingTurns <= 0) {
      next.activeDecoy = null;
    }
  } else if (next.activeDecoy && next.activeDecoy.remainingTurns > 0 && action.type !== 'decoy') {
    next.activeDecoy.remainingTurns -= 1;
    if (next.activeDecoy.remainingTurns <= 0) {
      next.activeDecoy = null;
    }
  }

  if (soundOrigin && soundBand) {
    next.noiseSpent += 1;
    const { events, triggeredRelayIds } = propagateSound(
      next.tiles,
      next.relays,
      soundOrigin,
      soundBand,
      next.tidePhase,
      spatial,
    );
    next.lastEvents = events;
    next.activeRelays = triggeredRelayIds;
    const maxHop = events.reduce((m, ev) => Math.max(m, ev.viaRelayIds.length), 0);
    if (maxHop > next.longestRelayChain) next.longestRelayChain = maxHop;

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
  const candidateSentinels = next.isWorld
    ? next.sentinels.filter(
        (s) =>
          s.mode !== 'patrol' ||
          isWithinActiveChunks({ x: s.x, z: s.z }, next.activeChunkKeys, next.chunkSize),
      )
    : next.sentinels;

  for (const sentinel of candidateSentinels) {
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
        moveSentinelToward(next.tiles, sentinel, sentinel.target, next.isWorld);
      }
    } else if (sentinel.patrol.length > 1) {
      const waypoint = sentinel.patrol[sentinel.patrolIndex];
      if (sentinel.x === waypoint.x && sentinel.z === waypoint.z) {
        sentinel.patrolIndex = (sentinel.patrolIndex + 1) % sentinel.patrol.length;
      }
      moveSentinelToward(next.tiles, sentinel, sentinel.patrol[sentinel.patrolIndex], next.isWorld);
    }

    if (
      (sentinel.x === next.player.x && sentinel.z === next.player.z) ||
      sentinelSeesPlayer(next.tiles, sentinel, next.player, next.playerCrouched)
    ) {
      sentinel.mode = 'alert';
      alertedPositions.push({ x: sentinel.x, z: sentinel.z });
      if (next.lastDamageTurn !== next.turn) {
        next.lastDamageTurn = next.turn;
        next.health = Math.max(0, next.health - 1);
        next.playerCrouched = true;
        if (next.health <= 0) {
          next.lives = Math.max(0, next.lives - 1);
          next.status = 'caught';
        } else {
          sentinel.mode = 'investigate';
          sentinel.target = { x: next.player.x, z: next.player.z };
          sentinel.waitTurns = 2;
        }
      }
    }
  }

  if (alertedPositions.length > 0) {
    for (const sentinel of candidateSentinels) {
      if (sentinel.mode === 'alert') continue;
      const nearby = alertedPositions.find((p) => manhattan(sentinel, p) <= 4);
      if (nearby) {
        sentinel.mode = 'investigate';
        sentinel.target = { ...nearby };
        sentinel.waitTurns = 2;
      }
    }
  }

  if (levelMeta && next.isWorld) {
    next.completedObjectiveIds = evaluateWorldObjectives(levelMeta, next);
  }

  return next;
}

export function runReplay(level: LevelDefinition, actions: PlayerAction[]): GameState {
  let state = createInitialState(level);
  for (const action of actions) {
    state = stepGame(state, action, level);
  }
  return state;
}
