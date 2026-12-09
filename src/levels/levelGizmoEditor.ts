import type { Band, GridPos, LevelDefinition, TileKind } from '../sim/types.ts';

export type GizmoToolMode = 'inspect' | 'paint-tile' | 'place-relay' | 'place-sentinel' | 'erase';

export interface GizmoEditorSnapshot {
  level: LevelDefinition;
  selectedTool: GizmoToolMode;
  brushTile: TileKind;
  relayBand: Band;
}

export interface SolvabilityReport {
  solvable: boolean;
  reachableFromStart: number;
  hasExitTile: boolean;
  relayCount: number;
  issues: string[];
}

export function validateLevelSolvability(level: LevelDefinition): SolvabilityReport {
  const issues: string[] = [];
  const height = level.rows.length;
  const width = level.width;

  let exitPos: GridPos | null = null;
  for (let z = 0; z < height; z++) {
    const row = level.rows[z] ?? '';
    for (let x = 0; x < Math.min(width, row.length); x++) {
      if (row[x] === 'E') exitPos = { x, z };
    }
  }

  if (!exitPos) {
    issues.push('Missing exit tile (E)');
  }

  const visited = new Set<string>();
  const queue: GridPos[] = [{ x: level.playerStart.x, z: level.playerStart.z }];
  visited.add(`${level.playerStart.x},${level.playerStart.z}`);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const d of [
      { dx: 1, dz: 0 },
      { dx: -1, dz: 0 },
      { dx: 0, dz: 1 },
      { dx: 0, dz: -1 },
    ]) {
      const nx = cur.x + d.dx;
      const nz = cur.z + d.dz;
      if (nz < 0 || nz >= height || nx < 0 || nx >= width) continue;
      const ch = level.rows[nz]?.[nx] ?? '#';
      if (ch === '#' || ch === ' ') continue;
      const k = `${nx},${nz}`;
      if (!visited.has(k)) {
        visited.add(k);
        queue.push({ x: nx, z: nz });
      }
    }
  }

  const exitReachable = exitPos ? visited.has(`${exitPos.x},${exitPos.z}`) : false;
  if (exitPos && !exitReachable) {
    issues.push('Exit tile is not reachable from playerStart');
  }

  return {
    solvable: issues.length === 0,
    reachableFromStart: visited.size,
    hasExitTile: Boolean(exitPos),
    relayCount: level.relays.length,
    issues,
  };
}

export class GizmoLevelHistory {
  private undoStack: GizmoEditorSnapshot[] = [];
  private redoStack: GizmoEditorSnapshot[] = [];

  public push(snap: GizmoEditorSnapshot): void {
    this.undoStack.push(JSON.parse(JSON.stringify(snap)) as GizmoEditorSnapshot);
    this.redoStack = [];
  }

  public undo(current: GizmoEditorSnapshot): GizmoEditorSnapshot | null {
    const prev = this.undoStack.pop();
    if (!prev) return null;
    this.redoStack.push(JSON.parse(JSON.stringify(current)) as GizmoEditorSnapshot);
    return prev;
  }

  public redo(current: GizmoEditorSnapshot): GizmoEditorSnapshot | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(JSON.parse(JSON.stringify(current)) as GizmoEditorSnapshot);
    return next;
  }
}
