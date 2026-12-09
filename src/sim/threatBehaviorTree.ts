import type { Band, GridPos, Sentinel, TileKind } from './types.ts';

export type ThreatBehaviorNode =
  | 'root-selector'
  | 'pack-alert-check'
  | 'acoustic-cone-detect'
  | 'suspicion-escalation'
  | 'investigate-astar'
  | 'patrol-advance';

export interface ThreatDecision {
  sentinelId: string;
  activeNode: ThreatBehaviorNode;
  nextMode: Sentinel['mode'];
  targetPos: GridPos | null;
  suspicionScore: number;
  propagatedAlertIds: string[];
}

export function isWithinHearingCone(
  sentinel: Sentinel,
  source: GridPos,
  band: Band,
  tileUnderSource: TileKind,
  crouched: boolean,
): boolean {
  const dx = source.x - sentinel.x;
  const dz = source.z - sentinel.z;
  const dist = Math.hypot(dx, dz);

  const baseRange =
    sentinel.hearing === 'all' ? 7.5 : sentinel.hearing === band ? 6.2 : 3.4;
  const surfaceMod =
    tileUnderSource === 'crystal' ? 1.35 : tileUnderSource === 'moss' ? 0.65 : 1.0;
  const crouchMod = crouched ? 0.72 : 1.0;
  const effectiveRange = baseRange * surfaceMod * crouchMod;

  if (dist > effectiveRange) return false;
  if (dist <= 1.2) return true;

  const fx = sentinel.facing.x;
  const fz = sentinel.facing.z;
  const fLen = Math.hypot(fx, fz) || 1;
  const dot = (dx * fx + dz * fz) / (dist * fLen);
  return dot >= -0.25;
}

export function planGridInvestigationPath(
  start: GridPos,
  goal: GridPos,
  tiles: TileKind[][],
  maxSteps = 12,
): GridPos[] {
  if (start.x === goal.x && start.z === goal.z) return [{ ...start }];
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;

  const key = (x: number, z: number) => `${x},${z}`;
  const visited = new Set<string>([key(start.x, start.z)]);
  const parent = new Map<string, GridPos>();
  const queue: GridPos[] = [{ ...start }];

  const dirs = [
    { dx: 1, dz: 0 },
    { dx: -1, dz: 0 },
    { dx: 0, dz: 1 },
    { dx: 0, dz: -1 },
  ];

  let found: GridPos | null = null;
  while (queue.length > 0 && visited.size <= maxSteps * 10) {
    const cur = queue.shift()!;
    if (cur.x === goal.x && cur.z === goal.z) {
      found = cur;
      break;
    }
    for (const d of dirs) {
      const nx = cur.x + d.dx;
      const nz = cur.z + d.dz;
      if (nz < 0 || nz >= height || nx < 0 || nx >= width) continue;
      const k = key(nx, nz);
      if (visited.has(k)) continue;
      const t = tiles[nz][nx];
      if (t === 'wall' || t === 'void') continue;
      visited.add(k);
      parent.set(k, cur);
      queue.push({ x: nx, z: nz });
    }
  }

  if (!found) return [{ ...start }];
  const path: GridPos[] = [];
  let cursor: GridPos | undefined = found;
  while (cursor) {
    path.push({ x: cursor.x, z: cursor.z });
    if (cursor.x === start.x && cursor.z === start.z) break;
    cursor = parent.get(key(cursor.x, cursor.z));
  }
  path.reverse();
  return path.slice(0, maxSteps + 1);
}

export function evaluateThreatBehaviorTree(
  sentinel: Sentinel,
  allSentinels: Sentinel[],
  acousticOrigin: GridPos,
  band: Band,
  intensity: number,
  tiles: TileKind[][],
  crouched: boolean,
): ThreatDecision {
  const tile = tiles[acousticOrigin.z]?.[acousticOrigin.x] ?? 'floor';
  const heard = isWithinHearingCone(sentinel, acousticOrigin, band, tile, crouched);
  const existingSuspicion = Object.values(sentinel.suspicion ?? {}).reduce((a, b) => Math.max(a, b), 0);
  const suspicionScore = Number(
    Math.min(100, existingSuspicion * 0.75 + (heard ? intensity * 48 : 4)).toFixed(1),
  );

  const propagatedAlertIds: string[] = [];
  let nextMode: Sentinel['mode'] = sentinel.mode;
  let activeNode: ThreatBehaviorNode = 'patrol-advance';
  let targetPos: GridPos | null = sentinel.target;

  if (suspicionScore >= 75 || (heard && intensity >= 0.85)) {
    activeNode = 'pack-alert-check';
    nextMode = 'alert';
    targetPos = { ...acousticOrigin };
    for (const peer of allSentinels) {
      if (peer.id === sentinel.id) continue;
      const d = Math.hypot(peer.x - sentinel.x, peer.z - sentinel.z);
      if (d <= 6.5) propagatedAlertIds.push(peer.id);
    }
  } else if (heard) {
    activeNode = 'acoustic-cone-detect';
    nextMode = 'investigate';
    targetPos = { ...acousticOrigin };
  } else if (suspicionScore >= 30) {
    activeNode = 'suspicion-escalation';
    nextMode = 'investigate';
    if (targetPos) {
      const route = planGridInvestigationPath({ x: sentinel.x, z: sentinel.z }, targetPos, tiles, 4);
      targetPos = route[route.length - 1] ?? targetPos;
    }
  } else {
    activeNode = 'patrol-advance';
    nextMode = 'patrol';
    targetPos = sentinel.patrol[sentinel.patrolIndex % Math.max(1, sentinel.patrol.length)] ?? null;
  }

  return {
    sentinelId: sentinel.id,
    activeNode,
    nextMode,
    targetPos,
    suspicionScore,
    propagatedAlertIds,
  };
}
