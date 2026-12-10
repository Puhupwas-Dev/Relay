import type {
  AcousticDoor,
  GridPos,
  RelayNode,
  Sentinel,
  TileKind,
} from './types.ts';

export const DEFAULT_CHUNK_SIZE = 16;

export interface ChunkCoord {
  cx: number;
  cz: number;
}

export interface ChunkBounds {
  cx: number;
  cz: number;
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

export function posToKey(x: number, z: number): string {
  return `${x},${z}`;
}

export function gridPosToKey(pos: GridPos): string {
  return `${pos.x},${pos.z}`;
}

export function chunkCoordFor(
  x: number,
  z: number,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): ChunkCoord {
  return {
    cx: Math.floor(x / chunkSize),
    cz: Math.floor(z / chunkSize),
  };
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

export function chunkBoundsFor(
  cx: number,
  cz: number,
  width: number,
  height: number,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): ChunkBounds {
  const minX = Math.max(0, cx * chunkSize);
  const minZ = Math.max(0, cz * chunkSize);
  const maxX = Math.min(width - 1, (cx + 1) * chunkSize - 1);
  const maxZ = Math.min(height - 1, (cz + 1) * chunkSize - 1);
  return { cx, cz, minX, minZ, maxX, maxZ };
}

export function chunkDimensions(
  width: number,
  height: number,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): { chunksX: number; chunksZ: number; totalChunks: number } {
  const chunksX = Math.max(1, Math.ceil(width / chunkSize));
  const chunksZ = Math.max(1, Math.ceil(height / chunkSize));
  return { chunksX, chunksZ, totalChunks: chunksX * chunksZ };
}

export function activeChunkKeysAround(
  origin: GridPos,
  width: number,
  height: number,
  radiusChunks: number = 1,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): Set<string> {
  const { chunksX, chunksZ } = chunkDimensions(width, height, chunkSize);
  const center = chunkCoordFor(origin.x, origin.z, chunkSize);
  const keys = new Set<string>();
  for (let dz = -radiusChunks; dz <= radiusChunks; dz++) {
    for (let dx = -radiusChunks; dx <= radiusChunks; dx++) {
      const cx = center.cx + dx;
      const cz = center.cz + dz;
      if (cx >= 0 && cx < chunksX && cz >= 0 && cz < chunksZ) {
        keys.add(chunkKey(cx, cz));
      }
    }
  }
  return keys;
}

/**
 * Deterministic spatial bucket index for large worlds (1,000+ tiles).
 * Accelerates range queries for relays, sentinels, doors, and interactables
 * without scanning the entire world array on every turn or sound pulse.
 */
export class WorldSpatialIndex {
  public readonly width: number;
  public readonly height: number;
  public readonly bucketSize: number;
  private readonly relayBuckets = new Map<string, RelayNode[]>();
  private readonly relayById = new Map<string, RelayNode>();
  private readonly doorByPos = new Map<string, AcousticDoor>();
  private readonly sentinelBuckets = new Map<string, Sentinel[]>();
  private readonly relicSet = new Set<string>();

  constructor(
    width: number,
    height: number,
    relays: readonly RelayNode[],
    doors: readonly AcousticDoor[],
    sentinels: readonly Sentinel[],
    relics: readonly GridPos[],
    bucketSize: number = 8,
  ) {
    this.width = width;
    this.height = height;
    this.bucketSize = Math.max(2, bucketSize);

    for (const relay of relays) {
      this.relayById.set(relay.id, relay);
      const bKey = this.bucketKey(relay.x, relay.z);
      const list = this.relayBuckets.get(bKey);
      if (list) list.push(relay);
      else this.relayBuckets.set(bKey, [relay]);
    }

    for (const door of doors) {
      this.doorByPos.set(posToKey(door.x, door.z), door);
    }

    for (const sentinel of sentinels) {
      const bKey = this.bucketKey(sentinel.x, sentinel.z);
      const list = this.sentinelBuckets.get(bKey);
      if (list) list.push(sentinel);
      else this.sentinelBuckets.set(bKey, [sentinel]);
    }

    for (const relic of relics) {
      this.relicSet.add(posToKey(relic.x, relic.z));
    }
  }

  private bucketKey(x: number, z: number): string {
    return `${Math.floor(x / this.bucketSize)},${Math.floor(z / this.bucketSize)}`;
  }

  public getRelayById(id: string): RelayNode | undefined {
    return this.relayById.get(id);
  }

  public getDoorAt(x: number, z: number): AcousticDoor | undefined {
    return this.doorByPos.get(posToKey(x, z));
  }

  public hasRelicAt(x: number, z: number): boolean {
    return this.relicSet.has(posToKey(x, z));
  }

  public queryRelaysInRadius(origin: GridPos, radius: number): RelayNode[] {
    const minBx = Math.floor((origin.x - radius) / this.bucketSize);
    const maxBx = Math.floor((origin.x + radius) / this.bucketSize);
    const minBz = Math.floor((origin.z - radius) / this.bucketSize);
    const maxBz = Math.floor((origin.z + radius) / this.bucketSize);
    const results: RelayNode[] = [];
    for (let bz = minBz; bz <= maxBz; bz++) {
      for (let bx = minBx; bx <= maxBx; bx++) {
        const bucket = this.relayBuckets.get(`${bx},${bz}`);
        if (!bucket) continue;
        for (const relay of bucket) {
          const dist = Math.abs(relay.x - origin.x) + Math.abs(relay.z - origin.z);
          if (dist <= radius) {
            results.push(relay);
          }
        }
      }
    }
    return results;
  }

  public querySentinelsInRadius(origin: GridPos, radius: number): Sentinel[] {
    const minBx = Math.floor((origin.x - radius) / this.bucketSize);
    const maxBx = Math.floor((origin.x + radius) / this.bucketSize);
    const minBz = Math.floor((origin.z - radius) / this.bucketSize);
    const maxBz = Math.floor((origin.z + radius) / this.bucketSize);
    const results: Sentinel[] = [];
    for (let bz = minBz; bz <= maxBz; bz++) {
      for (let bx = minBx; bx <= maxBx; bx++) {
        const bucket = this.sentinelBuckets.get(`${bx},${bz}`);
        if (!bucket) continue;
        for (const sentinel of bucket) {
          const dist = Math.abs(sentinel.x - origin.x) + Math.abs(sentinel.z - origin.z);
          if (dist <= radius) {
            results.push(sentinel);
          }
        }
      }
    }
    return results;
  }
}

/**
 * Bounded A* pathfinder for large worlds so sentinel pathing and route hints
 * never stall when traversing 1,500+ tile maps.
 */
export function boundedNextStep(
  tiles: TileKind[][],
  start: GridPos,
  goal: GridPos,
  maxVisited: number = 650,
): GridPos | null {
  if (start.x === goal.x && start.z === goal.z) return null;
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const isPassable = (x: number, z: number): boolean => {
    if (z < 0 || z >= height || x < 0 || x >= width) return false;
    const t = tiles[z][x];
    return (
      t === 'floor' ||
      t === 'moss' ||
      t === 'crystal' ||
      t === 'water' ||
      t === 'fragile' ||
      t === 'exit'
    );
  };

  if (!isPassable(goal.x, goal.z)) return null;

  const startKey = posToKey(start.x, start.z);
  const goalKey = posToKey(goal.x, goal.z);
  const open: { x: number; z: number; g: number; f: number }[] = [
    {
      x: start.x,
      z: start.z,
      g: 0,
      f: Math.abs(goal.x - start.x) + Math.abs(goal.z - start.z),
    },
  ];
  const gScore = new Map<string, number>([[startKey, 0]]);
  const cameFrom = new Map<string, GridPos>();
  const closed = new Set<string>();

  const dirs: readonly GridPos[] = [
    { x: 1, z: 0 },
    { x: -1, z: 0 },
    { x: 0, z: 1 },
    { x: 0, z: -1 },
  ];

  while (open.length > 0 && closed.size < maxVisited) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open.splice(bestIdx, 1)[0];
    const cKey = posToKey(current.x, current.z);
    if (cKey === goalKey) {
      let step: GridPos = { x: current.x, z: current.z };
      let prev = cameFrom.get(posToKey(step.x, step.z));
      while (prev && !(prev.x === start.x && prev.z === start.z)) {
        step = prev;
        prev = cameFrom.get(posToKey(step.x, step.z));
      }
      return step;
    }

    closed.add(cKey);
    for (const d of dirs) {
      const nx = current.x + d.x;
      const nz = current.z + d.z;
      const nKey = posToKey(nx, nz);
      if (closed.has(nKey) || !isPassable(nx, nz)) continue;
      const tentativeG = current.g + 1;
      const knownG = gScore.get(nKey);
      if (knownG === undefined || tentativeG < knownG) {
        cameFrom.set(nKey, { x: current.x, z: current.z });
        gScore.set(nKey, tentativeG);
        const h = Math.abs(goal.x - nx) + Math.abs(goal.z - nz);
        open.push({ x: nx, z: nz, g: tentativeG, f: tentativeG + h });
      }
    }
  }

  return null;
}
