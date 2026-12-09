import type { Band, GridPos, RelayNode } from '../sim/types.ts';

export interface SynthesizedTopologyEdge {
  from: string;
  to: string;
  weight: number;
  isRedundantLoop: boolean;
  gatedByBand: Band | null;
}

export interface SynthesizedPuzzleGraph {
  seed: number;
  nodeCount: number;
  nodes: RelayNode[];
  edges: SynthesizedTopologyEdge[];
  entryNodeId: string;
  exitGateNodeId: string;
  guaranteedStealthPath: string[];
}

function createDeterministicRng(seed: number): () => number {
  let s = (seed >>> 0) || 424242;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const BAND_ORDER: Band[] = ['low', 'mid', 'high'];

export function synthesizeSolvableRelayGraph(
  seed: number,
  nodeCount = 6,
  gridBounds: { width: number; height: number } = { width: 14, height: 10 },
): SynthesizedPuzzleGraph {
  const rng = createDeterministicRng(seed);
  const count = Math.max(3, Math.min(16, Math.floor(nodeCount)));
  const nodes: RelayNode[] = [];
  const edges: SynthesizedTopologyEdge[] = [];
  const usedCoords = new Set<string>();

  for (let i = 0; i < count; i++) {
    let x = Math.max(2, Math.min(gridBounds.width - 3, Math.floor(2 + ((i + 0.5) / count) * (gridBounds.width - 4))));
    let z = Math.max(2, Math.min(gridBounds.height - 3, Math.floor(2 + rng() * (gridBounds.height - 4))));
    while (usedCoords.has(`${x},${z}`)) {
      z = ((z + 1) % Math.max(3, gridBounds.height - 3)) + 2;
    }
    usedCoords.add(`${x},${z}`);

    const accepts = BAND_ORDER[i % BAND_ORDER.length];
    const emits = BAND_ORDER[(i + 1) % BAND_ORDER.length];
    nodes.push({
      id: `pg-node-${seed}-${i + 1}`,
      x,
      z,
      accepts,
      emits,
      links: [],
      cooldown: i % 3 === 0 ? 1 : 0,
      overload: 0,
    });
  }

  // Primary backbone spanning chain guaranteed solvable
  const guaranteedStealthPath: string[] = [];
  for (let i = 0; i < nodes.length; i++) {
    guaranteedStealthPath.push(nodes[i].id);
    if (i + 1 < nodes.length) {
      nodes[i].links.push(nodes[i + 1].id);
      const dist = Math.hypot(nodes[i + 1].x - nodes[i].x, nodes[i + 1].z - nodes[i].z);
      edges.push({
        from: nodes[i].id,
        to: nodes[i + 1].id,
        weight: Number(Math.max(1, dist).toFixed(2)),
        isRedundantLoop: false,
        gatedByBand: nodes[i].emits,
      });
    }
  }

  // Add controlled redundant bypass edges without breaking backbone solvability
  for (let i = 0; i + 2 < nodes.length; i += 2) {
    if (rng() < 0.65) {
      const target = nodes[i + 2];
      nodes[i].links.push(target.id);
      const dist = Math.hypot(target.x - nodes[i].x, target.z - nodes[i].z);
      edges.push({
        from: nodes[i].id,
        to: target.id,
        weight: Number(Math.max(1, dist).toFixed(2)),
        isRedundantLoop: true,
        gatedByBand: nodes[i].emits,
      });
    }
  }

  return {
    seed,
    nodeCount: nodes.length,
    nodes,
    edges,
    entryNodeId: nodes[0].id,
    exitGateNodeId: nodes[nodes.length - 1].id,
    guaranteedStealthPath,
  };
}

export function extractGraphAnchorPoints(graph: SynthesizedPuzzleGraph): GridPos[] {
  return graph.nodes.map((n) => ({ x: n.x, z: n.z }));
}
