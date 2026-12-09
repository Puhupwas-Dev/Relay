export interface ExpeditionState {
  active: boolean;
  districtId: string;
  turn: number;
  discoveredNodes: string[];
  supplies: number;
}

export interface ExpeditionSeedOptions {
  seed?: number;
  floorDepth?: number;
  biome?: string;
  width?: number;
  height?: number;
}

export interface SeededExpeditionLevel {
  id: string;
  seed: number;
  floorDepth: number;
  biome: string;
  width: number;
  height: number;
  parTurns: number;
  sentinels: Array<{ id: string; x: number; z: number }>;
  start: { x: number; z: number };
  exit: { x: number; z: number };
  tiles: string[][];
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

export function generateSeededExpeditionLevel(
  input: number | ExpeditionSeedOptions = 1,
  width = 8,
  height = 8,
): SeededExpeditionLevel {
  const opts: ExpeditionSeedOptions = typeof input === 'number' ? { seed: input } : (input ?? {});
  const seed = opts.seed ?? 1;
  const floorDepth = opts.floorDepth ?? 1;
  const biome = opts.biome ?? 'nave';
  const w = opts.width ?? width;
  const h = opts.height ?? height;

  const tiles = Array.from({ length: h }, (_, z) =>
    Array.from({ length: w }, (_, x) => (x === 0 || z === 0 || x === w - 1 || z === h - 1 ? 'wall' : 'floor'))
  );

  const sentinelCount = Math.max(1, floorDepth);
  const sentinels = Array.from({ length: sentinelCount }, (_, idx) => ({
    id: `exp-sentinel-${seed}-${floorDepth}-${idx}`,
    x: Math.min(w - 2, 2 + idx),
    z: Math.min(h - 2, 2 + ((idx + floorDepth) % Math.max(1, h - 3))),
  }));

  return {
    id: `expedition-${seed}-d${floorDepth}-${biome}`,
    seed,
    floorDepth,
    biome,
    width: w,
    height: h,
    parTurns: 10 + floorDepth * 4,
    sentinels,
    start: { x: 1, z: 1 },
    exit: { x: Math.max(1, w - 2), z: Math.max(1, h - 2) },
    tiles,
  };
}
