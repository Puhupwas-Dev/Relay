import type { GameState, GridPos, TileKind } from './types.ts';

export interface RoutePlan {
  path: GridPos[];
  turns: number;
  risk: number;
  fragileTiles: number;
  blocked: boolean;
}

const DIRECTIONS: GridPos[] = [{ x: 1, z: 0 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 0, z: -1 }];
const key = ({ x, z }: GridPos) => `${x},${z}`;

function walkable(tile: TileKind | undefined): boolean {
  return tile !== undefined && tile !== 'wall' && tile !== 'void';
}

export function planRoute(state: Pick<GameState, 'tiles' | 'player' | 'sentinels'>): RoutePlan {
  const height = state.tiles.length;
  const width = Math.max(0, ...state.tiles.map((row) => row.length));
  const exit = state.tiles.flatMap((row, z) => row.flatMap((tile, x) => tile === 'exit' ? [{ x, z }] : []))[0];
  if (!exit || !walkable(state.tiles[state.player.z]?.[state.player.x])) {
    return { path: [], turns: 0, risk: 0, fragileTiles: 0, blocked: true };
  }

  const startKey = key(state.player);
  const goalKey = key(exit);
  const costs = new Map([[startKey, 0]]);
  const previous = new Map<string, string>();
  const points = new Map([[startKey, state.player]]);
  const pending = new Set([startKey]);
  const occupied = new Set(state.sentinels.map(({ x, z }) => key({ x, z })));
  while (pending.size) {
    let currentKey: string | undefined;
    let currentCost = Infinity;
    for (const candidate of pending) {
      const cost = costs.get(candidate) ?? Infinity;
      if (cost < currentCost) { currentKey = candidate; currentCost = cost; }
    }
    if (!currentKey) break;
    pending.delete(currentKey);
    if (currentKey === goalKey) break;
    const current = points.get(currentKey)!;
    for (const direction of DIRECTIONS) {
      const next = { x: current.x + direction.x, z: current.z + direction.z };
      if (next.x < 0 || next.z < 0 || next.x >= width || next.z >= height || !walkable(state.tiles[next.z]?.[next.x])) continue;
      const nextKey = key(next);
      if (occupied.has(nextKey)) continue;
      const nearSentinel = state.sentinels.some((sentinel) => Math.abs(sentinel.x - next.x) + Math.abs(sentinel.z - next.z) <= 2);
      const stepCost = 1 + (nearSentinel ? 5 : 0) + (state.tiles[next.z][next.x] === 'fragile' ? 2 : 0);
      const nextCost = currentCost + stepCost;
      if (nextCost >= (costs.get(nextKey) ?? Infinity)) continue;
      costs.set(nextKey, nextCost);
      previous.set(nextKey, currentKey);
      points.set(nextKey, next);
      pending.add(nextKey);
    }
  }

  if (!costs.has(goalKey)) return { path: [], turns: 0, risk: 0, fragileTiles: 0, blocked: true };
  const path: GridPos[] = [];
  for (let cursor = goalKey; cursor !== startKey;) {
    path.unshift(points.get(cursor)!);
    const parent = previous.get(cursor);
    if (!parent) return { path: [], turns: 0, risk: 0, fragileTiles: 0, blocked: true };
    cursor = parent;
  }
  const fragileTiles = path.filter(({ x, z }) => state.tiles[z][x] === 'fragile').length;
  const risk = path.filter(({ x, z }) => state.sentinels.some((sentinel) => Math.abs(sentinel.x - x) + Math.abs(sentinel.z - z) <= 2)).length;
  return { path, turns: path.length, risk, fragileTiles, blocked: false };
}
