import type {
  GameState,
  GridPos,
  LevelDefinition,
  WorldCheckpoint,
  WorldLandmark,
  WorldObjective,
  WorldRegion,
} from './types.ts';
import {
  activeChunkKeysAround,
  chunkBoundsFor,
  chunkCoordFor,
  chunkDimensions,
  chunkKey,
  DEFAULT_CHUNK_SIZE,
  type ChunkBounds,
} from './spatial.ts';

export interface WorldRegionProgress {
  region: WorldRegion;
  discovered: boolean;
  current: boolean;
  landmarksTotal: number;
  landmarksInRegion: WorldLandmark[];
  checkpointsInRegion: WorldCheckpoint[];
  objectivesInRegion: WorldObjective[];
}

export interface WorldOverview {
  isWorld: boolean;
  totalTiles: number;
  chunkSize: number;
  chunksX: number;
  chunksZ: number;
  totalChunks: number;
  activeChunksCount: number;
  currentRegion: WorldRegion | null;
  discoveredCount: number;
  totalRegions: number;
  regions: WorldRegionProgress[];
  landmarks: WorldLandmark[];
  checkpoints: WorldCheckpoint[];
  objectives: {
    objective: WorldObjective;
    completed: boolean;
  }[];
  nextWaypoint: {
    label: string;
    regionName: string;
    pos: GridPos;
    distance: number;
  } | null;
}

export function findRegionAt(
  regions: readonly WorldRegion[] | undefined,
  pos: GridPos,
): WorldRegion | null {
  if (!regions || regions.length === 0) return null;
  for (const region of regions) {
    if (
      pos.x >= region.bounds.minX &&
      pos.x <= region.bounds.maxX &&
      pos.z >= region.bounds.minZ &&
      pos.z <= region.bounds.maxZ
    ) {
      return region;
    }
  }
  return null;
}

export function findCheckpointAt(
  checkpoints: readonly WorldCheckpoint[] | undefined,
  pos: GridPos,
): WorldCheckpoint | null {
  if (!checkpoints || checkpoints.length === 0) return null;
  return checkpoints.find((cp) => cp.x === pos.x && cp.z === pos.z) ?? null;
}

export function computeActiveChunks(
  level: Pick<LevelDefinition, 'width' | 'height' | 'isWorld' | 'chunkSize'>,
  playerPos: GridPos,
  radiusChunks: number = 1,
): string[] {
  const chunkSize = level.chunkSize ?? DEFAULT_CHUNK_SIZE;
  if (!level.isWorld) {
    const { chunksX, chunksZ } = chunkDimensions(level.width, level.height, chunkSize);
    const all: string[] = [];
    for (let cz = 0; cz < chunksZ; cz++) {
      for (let cx = 0; cx < chunksX; cx++) {
        all.push(chunkKey(cx, cz));
      }
    }
    return all;
  }
  return [...activeChunkKeysAround(playerPos, level.width, level.height, radiusChunks, chunkSize)];
}

export function activeChunkBoundsList(
  width: number,
  height: number,
  activeKeys: readonly string[],
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): ChunkBounds[] {
  const bounds: ChunkBounds[] = [];
  for (const key of activeKeys) {
    const [cxStr, czStr] = key.split(',');
    const cx = Number(cxStr);
    const cz = Number(czStr);
    if (Number.isInteger(cx) && Number.isInteger(cz)) {
      bounds.push(chunkBoundsFor(cx, cz, width, height, chunkSize));
    }
  }
  return bounds;
}

export function isWithinActiveChunks(
  pos: GridPos,
  activeKeys: readonly string[],
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): boolean {
  if (activeKeys.length === 0) return true;
  const { cx, cz } = chunkCoordFor(pos.x, pos.z, chunkSize);
  return activeKeys.includes(chunkKey(cx, cz));
}

export function evaluateWorldObjectives(
  level: LevelDefinition,
  state: Pick<
    GameState,
    | 'player'
    | 'status'
    | 'activatedRelayIds'
    | 'collectedRelics'
    | 'discoveredRegionIds'
    | 'completedObjectiveIds'
  >,
): string[] {
  const objectives = level.objectives ?? [];
  if (objectives.length === 0) return [];
  const completed = new Set<string>(state.completedObjectiveIds);

  for (const obj of objectives) {
    if (completed.has(obj.id)) continue;

    let met = true;
    let hasCondition = false;

    if (obj.requiredRelayIds && obj.requiredRelayIds.length > 0) {
      hasCondition = true;
      if (!obj.requiredRelayIds.every((id) => state.activatedRelayIds.includes(id))) {
        met = false;
      }
    }

    if (obj.requiredRelicCount !== undefined && obj.requiredRelicCount > 0) {
      hasCondition = true;
      if (state.collectedRelics.length < obj.requiredRelicCount) {
        met = false;
      }
    }

    if (obj.targetPos) {
      hasCondition = true;
      const dist = Math.abs(state.player.x - obj.targetPos.x) + Math.abs(state.player.z - obj.targetPos.z);
      if (dist > 1 && state.status !== 'won') {
        met = false;
      }
    }

    if (!hasCondition && obj.regionId) {
      met = state.discoveredRegionIds.includes(obj.regionId);
    }

    if (met) {
      completed.add(obj.id);
    }
  }

  return [...completed];
}

export function buildWorldOverview(level: LevelDefinition, state: GameState): WorldOverview {
  const chunkSize = level.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const { chunksX, chunksZ, totalChunks } = chunkDimensions(level.width, level.height, chunkSize);
  const regions = level.regions ?? [];
  const landmarks = level.landmarks ?? [];
  const checkpoints = level.checkpoints ?? [];
  const objectives = level.objectives ?? [];
  const currentRegion = findRegionAt(regions, state.player);

  const regionProgress: WorldRegionProgress[] = regions.map((region) => ({
    region,
    discovered: state.discoveredRegionIds.includes(region.id),
    current: currentRegion?.id === region.id,
    landmarksTotal: landmarks.filter((lm) => lm.regionId === region.id).length,
    landmarksInRegion: landmarks.filter((lm) => lm.regionId === region.id),
    checkpointsInRegion: checkpoints.filter((cp) => cp.regionId === region.id),
    objectivesInRegion: objectives.filter((ob) => ob.regionId === region.id),
  }));

  const objectiveStates = objectives.map((objective) => ({
    objective,
    completed: state.completedObjectiveIds.includes(objective.id),
  }));

  let nextWaypoint: WorldOverview['nextWaypoint'] = null;
  const nextMain = objectiveStates.find(
    (entry) => entry.objective.kind === 'main' && !entry.completed && entry.objective.targetPos,
  );
  if (nextMain && nextMain.objective.targetPos) {
    const target = nextMain.objective.targetPos;
    const region = regions.find((r) => r.id === nextMain.objective.regionId);
    nextWaypoint = {
      label: nextMain.objective.title,
      regionName: region?.name ?? 'Unknown Sector',
      pos: { ...target },
      distance: Math.abs(target.x - state.player.x) + Math.abs(target.z - state.player.z),
    };
  }

  return {
    isWorld: Boolean(level.isWorld),
    totalTiles: level.width * level.height,
    chunkSize,
    chunksX,
    chunksZ,
    totalChunks,
    activeChunksCount: state.activeChunkKeys.length,
    currentRegion,
    discoveredCount: regionProgress.filter((r) => r.discovered).length,
    totalRegions: regions.length,
    regions: regionProgress,
    landmarks,
    checkpoints,
    objectives: objectiveStates,
    nextWaypoint,
  };
}

/**
 * Restores the player to their last activated Resonance Beacon checkpoint
 * inside a large world while keeping discovered regions, opened acoustic doors,
 * and recovered archive fragments intact.
 */
export function respawnAtCheckpoint(state: GameState): GameState {
  if (!state.activeCheckpointPos) return state;
  return {
    ...state,
    player: { ...state.activeCheckpointPos },
    playerCrouched: true,
    status: 'playing',
    lastEvents: [],
    activeRelays: [],
    sentinels: state.sentinels.map((s) => {
      const home = s.patrol[0] ?? { x: s.x, z: s.z };
      return {
        ...s,
        x: home.x,
        z: home.z,
        patrolIndex: 0,
        mode: 'patrol',
        target: null,
        memory: [],
        waitTurns: 0,
      };
    }),
  };
}
