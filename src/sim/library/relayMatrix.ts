import type { Band, RelayNode } from '../types.ts';

export interface RelayRouteResult {
  reachableIds: string[];
  chainLength: number;
  finalBand: Band | null;
  hasCycle: boolean;
}

export function detectRelayCycle(relays: RelayNode[]): boolean {
  const adj = new Map<string, string[]>(relays.map((r) => [r.id, r.links]));
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const dfs = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const nextId of adj.get(id) ?? []) {
      if (dfs(nextId)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };

  for (const r of relays) {
    if (!visited.has(r.id) && dfs(r.id)) return true;
  }
  return false;
}

export function simulateRelayPropagation(
  relays: RelayNode[],
  startRelayId: string,
  initialBand: Band,
): RelayRouteResult {
  const byId = new Map<string, RelayNode>(relays.map((r) => [r.id, r]));
  const start = byId.get(startRelayId);
  if (!start || start.accepts !== initialBand) {
    return {
      reachableIds: [],
      chainLength: 0,
      finalBand: null,
      hasCycle: detectRelayCycle(relays),
    };
  }

  const reachableIds: string[] = [];
  const seen = new Set<string>();
  const queue: { node: RelayNode; incomingBand: Band; depth: number }[] = [
    { node: start, incomingBand: initialBand, depth: 1 },
  ];
  let maxDepth = 0;
  let lastBand: Band = start.emits;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (seen.has(current.node.id)) continue;
    if (current.node.accepts !== current.incomingBand) continue;
    seen.add(current.node.id);
    reachableIds.push(current.node.id);
    maxDepth = Math.max(maxDepth, current.depth);
    lastBand = current.node.emits;

    for (const linkId of current.node.links) {
      const next = byId.get(linkId);
      if (next && !seen.has(next.id)) {
        queue.push({ node: next, incomingBand: current.node.emits, depth: current.depth + 1 });
      }
    }
  }

  return {
    reachableIds,
    chainLength: maxDepth,
    finalBand: lastBand,
    hasCycle: detectRelayCycle(relays),
  };
}

export function findOptimalEntryRelay(relays: RelayNode[], band: Band): string | null {
  let bestId: string | null = null;
  let bestChain = 0;
  for (const r of relays) {
    if (r.accepts !== band) continue;
    const sim = simulateRelayPropagation(relays, r.id, band);
    if (sim.chainLength > bestChain) {
      bestChain = sim.chainLength;
      bestId = r.id;
    }
  }
  return bestId;
}
