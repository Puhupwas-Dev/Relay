import type {
  AcousticEvent,
  Band,
  GridPos,
  RelayNode,
  TileKind,
} from './types.ts';
import type { WorldSpatialIndex } from './spatial.ts';
import { tideEchoBonus, type TidePhase } from './tides.ts';

export const BAND_RANGE: Record<Band, number> = {
  low: 3,
  mid: 5,
  high: 7,
};

export function manhattan(a: GridPos, b: GridPos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
}

export function tileAt(tiles: TileKind[][], x: number, z: number): TileKind {
  if (z < 0 || z >= tiles.length) return 'void';
  const row = tiles[z];
  if (x < 0 || x >= row.length) return 'void';
  return row[x];
}

export function isWalkable(tiles: TileKind[][], x: number, z: number): boolean {
  const t = tileAt(tiles, x, z);
  return t === 'floor' || t === 'moss' || t === 'crystal' || t === 'water' || t === 'fragile' || t === 'exit';
}

export function hasLineOfSound(tiles: TileKind[][], a: GridPos, b: GridPos): boolean {
  let x0 = a.x;
  let z0 = a.z;
  const x1 = b.x;
  const z1 = b.z;
  const dx = Math.abs(x1 - x0);
  const dz = Math.abs(z1 - z0);
  const sx = x0 < x1 ? 1 : -1;
  const sz = z0 < z1 ? 1 : -1;
  let err = dx - dz;

  while (!(x0 === x1 && z0 === z1)) {
    const e2 = err * 2;
    if (e2 > -dz) {
      err -= dz;
      x0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      z0 += sz;
    }
    if (x0 === x1 && z0 === z1) break;
    if (tileAt(tiles, x0, z0) === 'wall') return false;
  }
  return true;
}

function findWallBounce(
  tiles: TileKind[][],
  origin: GridPos,
  band: Band,
): GridPos | null {
  if (band === 'low') return null;
  const dirs: GridPos[] = [
    { x: 1, z: 0 },
    { x: -1, z: 0 },
    { x: 0, z: 1 },
    { x: 0, z: -1 },
  ];
  const maxStep = band === 'high' ? 4 : 3;
  for (const d of dirs) {
    for (let step = 1; step <= maxStep; step++) {
      const wx = origin.x + d.x * step;
      const wz = origin.z + d.z * step;
      if (tileAt(tiles, wx, wz) === 'wall') {
        const bounceX = wx - d.x;
        const bounceZ = wz - d.z;
        if (
          (bounceX !== origin.x || bounceZ !== origin.z) &&
          isWalkable(tiles, bounceX, bounceZ)
        ) {
          return { x: bounceX, z: bounceZ };
        }
        break;
      }
      if (!isWalkable(tiles, wx, wz)) break;
    }
  }
  return null;
}

export function effectiveRange(
  tiles: TileKind[][],
  origin: GridPos,
  band: Band,
  tide: TidePhase = 'still',
): number {
  const standing = tileAt(tiles, origin.x, origin.z);
  const terrainDelta = standing === 'moss' ? -1 : standing === 'crystal' ? 1 : standing === 'water' ? 2 + tideEchoBonus(tide) : standing === 'fragile' ? 1 : 0;
  return Math.max(1, BAND_RANGE[band] + terrainDelta);
}

export function propagateSound(
  tiles: TileKind[][],
  relays: RelayNode[],
  origin: GridPos,
  band: Band,
  tide: TidePhase = 'still',
  spatial?: WorldSpatialIndex,
): { events: AcousticEvent[]; triggeredRelayIds: string[] } {
  const range = effectiveRange(tiles, origin, band, tide);

  const events: AcousticEvent[] = [
    {
      origin,
      arrival: origin,
      band,
      intensity: range,
      viaRelayIds: [],
      reflected: false,
    },
  ];

  // Connected pools carry echoes around corners and can deliver a quiet pulse
  // to a distant listener even when the direct path is blocked by stone.
  const poolQueue: { x: number; z: number; distance: number }[] = [];
  const poolVisited = new Set<string>();
  for (const dir of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }]) {
    const x = origin.x + dir.x;
    const z = origin.z + dir.z;
    if (tileAt(tiles, x, z) === 'water') poolQueue.push({ x, z, distance: 1 });
  }
  while (poolQueue.length) {
    const current = poolQueue.shift()!;
    const key = `${current.x},${current.z}`;
    if (poolVisited.has(key)) continue;
    poolVisited.add(key);
    const intensity = Math.max(1, range - Math.floor(current.distance / 2));
    events.push({ origin, arrival: { x: current.x, z: current.z }, band, intensity, viaRelayIds: [], reflected: false });
    for (const dir of [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }]) {
      const x = current.x + dir.x;
      const z = current.z + dir.z;
      const neighbor = tileAt(tiles, x, z);
      if (neighbor === 'water' && !poolVisited.has(`${x},${z}`)) {
        poolQueue.push({ x, z, distance: current.distance + 1 });
      } else if (neighbor !== 'wall' && neighbor !== 'void' && neighbor !== 'water') {
        events.push({
          origin,
          arrival: { x, z },
          band,
          intensity: Math.max(1, intensity - 1),
          viaRelayIds: [],
          reflected: false,
        });
      }
    }
  }

  const bounce = findWallBounce(tiles, origin, band);
  if (bounce) {
    events.push({
      origin,
      arrival: bounce,
      band,
      intensity: Math.max(1, range - 1),
      viaRelayIds: [],
      reflected: true,
    });
  }

  const relayMap = new Map<string, RelayNode>();
  for (const r of relays) relayMap.set(r.id, r);

  const visited = new Set<string>();
  const triggeredRelayIds: string[] = [];
  const queue: { relay: RelayNode; path: string[]; energy: number }[] = [];

  const candidateRelays = spatial
    ? spatial.queryRelaysInRadius(origin, range)
    : relays;

  for (const relay of candidateRelays) {
    if (relay.cooldown > 0 || relay.overload >= 2 || relay.accepts !== band) {
      continue;
    }
    const dist = manhattan(origin, relay);
    if (dist <= range && hasLineOfSound(tiles, origin, relay)) {
      visited.add(relay.id);
      triggeredRelayIds.push(relay.id);
      queue.push({
        relay,
        path: [relay.id],
        energy: effectiveRange(tiles, relay, relay.emits, tide),
      });
    }
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    events.push({
      origin,
      arrival: { x: current.relay.x, z: current.relay.z },
      band: current.relay.emits,
      intensity: current.energy,
      viaRelayIds: current.path,
      reflected: false,
    });

    for (const nextId of current.relay.links) {
      if (visited.has(nextId)) continue;
      const next = relayMap.get(nextId);
      if (!next || next.cooldown > 0 || next.overload >= 2) continue;
      if (next.accepts !== current.relay.emits) continue;
      visited.add(next.id);
      triggeredRelayIds.push(next.id);
      queue.push({
        relay: next,
        path: [...current.path, next.id],
        energy: effectiveRange(tiles, next, next.emits, tide),
      });
    }
  }

  return { events, triggeredRelayIds };
}
