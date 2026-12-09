import type { GameState, GridPos, TileKind } from '../types.ts';

export interface PathNodeRecord {
  x: number;
  z: number;
  cost: number;
  heuristic: number;
  parentKey: string | null;
}

export interface PlannedRoute {
  found: boolean;
  steps: GridPos[];
  totalCost: number;
  hazardsCrossed: number;
}

function posKey(x: number, z: number): string {
  return `${x},${z}`;
}

export function computeTileTraversalCost(tile: TileKind, preferStealth: boolean): number {
  if (tile === 'void') return Number.POSITIVE_INFINITY;
  if (tile === 'moss') return preferStealth ? 0.75 : 1.05;
  if (tile === 'water') return 1.45;
  if (tile === 'fragile') return 1.65;
  if (tile === 'crystal') return preferStealth ? 1.85 : 1.3;
  return 1.0;
}

export function findShortestChamberRoute(
  state: GameState,
  goal: GridPos,
  preferStealth = true,
): PlannedRoute {
  const start = (state as { player?: { x: number; z: number }; start?: { x: number; z: number } }).player ?? (state as { start?: { x: number; z: number } }).start ?? { x: 0, z: 0 };
  if (!goal || typeof goal.x !== "number" || typeof goal.z !== "number") return { found: false, steps: [], totalCost: 0, hazardsCrossed: 0 };
  if (start.x === goal.x && start.z === goal.z) {
    return { found: true, steps: [{ ...start }], totalCost: 0, hazardsCrossed: 0 };
  }

  const goalTile = (state.tiles ?? [])[goal.z]?.[goal.x];
  if (!goalTile || goalTile === 'void') {
    return { found: false, steps: [], totalCost: 0, hazardsCrossed: 0 };
  }

  const open = new Map<string, PathNodeRecord>();
  const closed = new Set<string>();
  const allNodes = new Map<string, PathNodeRecord>();

  const startKey = posKey(start.x, start.z);
  const startNode: PathNodeRecord = {
    x: start.x,
    z: start.z,
    cost: 0,
    heuristic: Math.abs(goal.x - start.x) + Math.abs(goal.z - start.z),
    parentKey: null,
  };
  open.set(startKey, startNode);
  allNodes.set(startKey, startNode);

  const dirs = [
    { dx: 1, dz: 0 },
    { dx: -1, dz: 0 },
    { dx: 0, dz: 1 },
    { dx: 0, dz: -1 },
  ];

  while (open.size > 0) {
    let currentKey = '';
    let bestF = Number.POSITIVE_INFINITY;
    for (const [k, node] of open.entries()) {
      const f = node.cost + node.heuristic;
      if (f < bestF) {
        bestF = f;
        currentKey = k;
      }
    }
    if (!currentKey) break;
    const current = open.get(currentKey)!;
    open.delete(currentKey);
    closed.add(currentKey);

    if (current.x === goal.x && current.z === goal.z) {
      const revSteps: GridPos[] = [];
      let cursor: PathNodeRecord | undefined = current;
      let hazardsCrossed = 0;
      while (cursor) {
        revSteps.push({ x: cursor.x, z: cursor.z });
        const t = state.tiles[cursor.z]?.[cursor.x];
        if (t === 'fragile' || t === 'crystal' || t === 'water') hazardsCrossed += 1;
        cursor = cursor.parentKey ? allNodes.get(cursor.parentKey) : undefined;
      }
      revSteps.reverse();
      return {
        found: true,
        steps: revSteps,
        totalCost: Number(current.cost.toFixed(2)),
        hazardsCrossed,
      };
    }

    for (const d of dirs) {
      const nx = current.x + d.dx;
      const nz = current.z + d.dz;
      if (nz < 0 || nz >= state.height || nx < 0 || nx >= state.width) continue;
      const nKey = posKey(nx, nz);
      if (closed.has(nKey)) continue;
      const tile = state.tiles[nz][nx];
      const stepCost = computeTileTraversalCost(tile, preferStealth);
      if (!Number.isFinite(stepCost)) continue;

      let sentinelPenalty = 0;
      for (const s of state.sentinels) {
        const dist = Math.hypot(nx - s.x, nz - s.z);
        if (dist <= 2.5) sentinelPenalty += (3 - dist) * 1.2;
      }

      const tentativeCost = current.cost + stepCost + sentinelPenalty;
      const existing = open.get(nKey);
      if (!existing || tentativeCost < existing.cost) {
        const nextNode: PathNodeRecord = {
          x: nx,
          z: nz,
          cost: tentativeCost,
          heuristic: Math.abs(goal.x - nx) + Math.abs(goal.z - nz),
          parentKey: currentKey,
        };
        open.set(nKey, nextNode);
        allNodes.set(nKey, nextNode);
      }
    }
  }

  return { found: false, steps: [], totalCost: 0, hazardsCrossed: 0 };
}
