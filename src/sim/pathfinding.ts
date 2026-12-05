import { isWalkable } from './acoustics.ts';
import type { GridPos, TileKind } from './types.ts';

const DIRS: GridPos[] = [
  { x: 1, z: 0 },
  { x: -1, z: 0 },
  { x: 0, z: 1 },
  { x: 0, z: -1 },
];

export function nextStepToward(
  tiles: TileKind[][],
  start: GridPos,
  goal: GridPos,
): GridPos | null {
  if (start.x === goal.x && start.z === goal.z) return null;

  const key = (p: GridPos) => `${p.x},${p.z}`;
  const queue: GridPos[] = [start];
  const parent = new Map<string, GridPos | null>();
  parent.set(key(start), null);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === goal.x && cur.z === goal.z) break;

    for (const d of DIRS) {
      const nxt = { x: cur.x + d.x, z: cur.z + d.z };
      const k = key(nxt);
      if (parent.has(k) || !isWalkable(tiles, nxt.x, nxt.z)) continue;
      parent.set(k, cur);
      queue.push(nxt);
    }
  }

  const goalKey = key(goal);
  if (!parent.has(goalKey)) return null;

  let step: GridPos = goal;
  while (true) {
    const prev = parent.get(key(step));
    if (!prev) return null;
    if (prev.x === start.x && prev.z === start.z) return step;
    step = prev;
  }
}
