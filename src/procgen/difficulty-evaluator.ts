import type { LevelDefinition } from '../sim/types.ts';
import { carveIsometricCavern } from './cavern-carver.ts';
import { extractGraphAnchorPoints, synthesizeSolvableRelayGraph } from './graph-synthesizer.ts';
import { selectBiomeThemeForSeed } from './biome-themes.ts';

export interface ProceduralLevelEvaluation {
  solvable: boolean;
  shortestPathSteps: number;
  parTurns: number;
  parPulseRating: number;
  difficultyRating: 'scout' | 'adept' | 'virtuoso';
  level: LevelDefinition;
}

export function generateAndEvaluateProceduralLevel(
  seed: number,
  nodeCount = 5,
  width = 14,
  height = 10,
): ProceduralLevelEvaluation {
  const theme = selectBiomeThemeForSeed(seed);
  const graph = synthesizeSolvableRelayGraph(seed, nodeCount, { width, height });
  const anchors = extractGraphAnchorPoints(graph);
  const cavern = carveIsometricCavern(seed, width, height, anchors);

  // BFS check for shortest walkable path between startPos and exitPos
  const visited = new Map<string, number>();
  const queue: { x: number; z: number; dist: number }[] = [{ x: cavern.startPos.x, z: cavern.startPos.z, dist: 0 }];
  visited.set(`${cavern.startPos.x},${cavern.startPos.z}`, 0);

  let exitDist = -1;
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.x === cavern.exitPos.x && cur.z === cavern.exitPos.z) {
      exitDist = cur.dist;
      break;
    }
    for (const d of [
      { dx: 1, dz: 0 },
      { dx: -1, dz: 0 },
      { dx: 0, dz: 1 },
      { dx: 0, dz: -1 },
    ]) {
      const nx = cur.x + d.dx;
      const nz = cur.z + d.dz;
      if (nz < 0 || nz >= cavern.height || nx < 0 || nx >= cavern.width) continue;
      const tile = cavern.tiles[nz][nx];
      if (tile === 'wall' || tile === 'void') continue;
      const k = `${nx},${nz}`;
      if (!visited.has(k)) {
        visited.set(k, cur.dist + 1);
        queue.push({ x: nx, z: nz, dist: cur.dist + 1 });
      }
    }
  }

  const solvable = exitDist > 0;
  const shortestPathSteps = solvable ? exitDist : cavern.width + cavern.height;
  const parTurns = shortestPathSteps + graph.nodes.length * 2;
  const parPulseRating = Math.max(2, graph.nodes.length + 1);
  const difficultyRating: ProceduralLevelEvaluation['difficultyRating'] =
    graph.nodes.length >= 7 ? 'virtuoso' : graph.nodes.length >= 5 ? 'adept' : 'scout';

  const sentinelX = Math.max(2, Math.min(cavern.width - 3, cavern.exitPos.x - 1));
  const sentinelZ = Math.max(2, Math.min(cavern.height - 3, cavern.startPos.z + 2));

  const level: LevelDefinition = {
    id: `procgen-${theme.id}-${seed}`,
    name: `${theme.displayName} #${seed}`,
    parTurns,
    noiseBudget: parPulseRating * 2 + 4,
    width: cavern.width,
    height: cavern.height,
    rows: cavern.rows,
    playerStart: cavern.startPos,
    relays: graph.nodes.map(({ id, x, z, accepts, emits, links }) => ({
      id,
      x,
      z,
      accepts,
      emits,
      links,
    })),
    relics: anchors.slice(0, 2),
    sentinels: [
      {
        id: `pg-sentinel-${seed}-1`,
        archetype: 'listener',
        hearing: theme.dominantBand,
        patrol: [
          { x: sentinelX, z: sentinelZ },
          { x: cavern.startPos.x + 1, z: cavern.startPos.z },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  };

  return {
    solvable,
    shortestPathSteps,
    parTurns,
    parPulseRating,
    difficultyRating,
    level,
  };
}
