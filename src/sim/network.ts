import type { Band, GameState, RelayNode } from './types.ts';

export interface RelayEdgeView {
  from: string;
  to: string;
  compatible: boolean;
  active: boolean;
}

export interface RelayNodeView {
  id: string;
  accepts: Band;
  emits: Band;
  cooldown: number;
  overloaded: boolean;
  active: boolean;
  selectedInput: boolean;
  depth: number;
  row: number;
}

export interface RelayNetworkView {
  nodes: RelayNodeView[];
  edges: RelayEdgeView[];
  width: number;
  height: number;
  cycles: string[];
  disconnected: string[];
}

function findCycles(relays: RelayNode[]): Set<string> {
  const relayById = new Map(relays.map((relay) => [relay.id, relay]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycles = new Set<string>();

  const visit = (id: string, path: string[]): void => {
    if (visiting.has(id)) {
      const start = path.indexOf(id);
      path.slice(start).forEach((cycleId) => cycles.add(cycleId));
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const next = relayById.get(id);
    next?.links.forEach((targetId) => {
      if (relayById.has(targetId)) visit(targetId, [...path, id]);
    });
    visiting.delete(id);
    visited.add(id);
  };

  relays.forEach((relay) => visit(relay.id, []));
  return cycles;
}

export function inspectRelayNetwork(
  state: Pick<GameState, 'relays' | 'activeRelays' | 'selectedBand'>,
): RelayNetworkView {
  const relays = state.relays;
  const incoming = new Map(relays.map((relay) => [relay.id, 0]));
  const edges: RelayEdgeView[] = [];

  for (const relay of relays) {
    for (const targetId of relay.links) {
      const target = relays.find((item) => item.id === targetId);
      if (!target) continue;
      incoming.set(target.id, (incoming.get(target.id) ?? 0) + 1);
      edges.push({
        from: relay.id,
        to: target.id,
        compatible: relay.emits === target.accepts,
        active: state.activeRelays.includes(relay.id) && state.activeRelays.includes(target.id),
      });
    }
  }

  const roots = relays.filter((relay) => incoming.get(relay.id) === 0);
  const depthById = new Map<string, number>();
  const queue = roots.map((relay) => ({ id: relay.id, depth: 0 }));
  while (queue.length) {
    const current = queue.shift()!;
    const previousDepth = depthById.get(current.id);
    if (previousDepth !== undefined && previousDepth <= current.depth) continue;
    depthById.set(current.id, current.depth);
    for (const edge of edges) {
      if (edge.from === current.id) queue.push({ id: edge.to, depth: current.depth + 1 });
    }
  }
  for (const relay of relays) if (!depthById.has(relay.id)) depthById.set(relay.id, 0);

  const rowById = new Map<string, number>();
  const layers = new Map<number, string[]>();
  for (const relay of relays) {
    const depth = depthById.get(relay.id) ?? 0;
    layers.set(depth, [...(layers.get(depth) ?? []), relay.id]);
  }
  for (const layer of layers.values()) layer.forEach((id, row) => rowById.set(id, row));

  const maxDepth = Math.max(0, ...depthById.values());
  const maxRows = Math.max(1, ...[...layers.values()].map((layer) => layer.length));
  const cycles = findCycles(relays);
  const disconnected = relays.filter((relay) => !roots.some((root) => root.id === relay.id || reaches(relays, root.id, relay.id))).map((relay) => relay.id);
  const nodes = relays.map((relay) => ({
    id: relay.id,
    accepts: relay.accepts,
    emits: relay.emits,
    cooldown: relay.cooldown,
    overloaded: relay.overload >= 2,
    active: state.activeRelays.includes(relay.id),
    selectedInput: relay.accepts === state.selectedBand,
    depth: depthById.get(relay.id) ?? 0,
    row: rowById.get(relay.id) ?? 0,
  }));

  return { nodes, edges, width: Math.max(520, 140 + maxDepth * 170), height: Math.max(180, 80 + maxRows * 100), cycles: [...cycles], disconnected };
}

function reaches(relays: RelayNode[], start: string, target: string): boolean {
  const byId = new Map(relays.map((relay) => [relay.id, relay]));
  const pending = [start];
  const seen = new Set<string>();
  while (pending.length) {
    const current = pending.pop()!;
    if (current === target) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    pending.push(...(byId.get(current)?.links ?? []));
  }
  return false;
}
