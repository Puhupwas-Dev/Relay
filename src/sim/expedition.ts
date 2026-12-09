export interface ExpeditionState {
  active: boolean;
  districtId: string;
  turn: number;
  discoveredNodes: string[];
  supplies: number;
}

export function createExpeditionState(districtId = 'foundry', supplies = 3): ExpeditionState {
  return { active: true, districtId, turn: 0, discoveredNodes: [], supplies };
}

export function stepExpedition(state: ExpeditionState, nodeId?: string): ExpeditionState {
  const discoveredNodes = nodeId && !state.discoveredNodes.includes(nodeId)
    ? [...state.discoveredNodes, nodeId]
    : [...state.discoveredNodes];
  return {
    ...state,
    turn: state.turn + 1,
    discoveredNodes,
    supplies: Math.max(0, state.supplies - (nodeId ? 1 : 0)),
  };
}

export interface SeededExpeditionLevel {
  id: string;
  seed: number;
  width: number;
  height: number;
  start: { x: number; z: number };
  exit: { x: number; z: number };
  tiles: string[][];
}

export function generateSeededExpeditionLevel(seed = 1, width = 8, height = 8): SeededExpeditionLevel {
  const tiles = Array.from({ length: height }, (_, z) =>
    Array.from({ length: width }, (_, x) => (x === 0 || z === 0 || x === width - 1 || z === height - 1 ? 'wall' : 'floor'))
  );
  return {
    id: `expedition-${seed}`,
    seed,
    width,
    height,
    start: { x: 1, z: 1 },
    exit: { x: Math.max(1, width - 2), z: Math.max(1, height - 2) },
    tiles,
  };
}
