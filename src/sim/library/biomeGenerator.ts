import type { Band, GridPos, RelayNode, SentinelState, TileKind } from '../types.ts';

export type ChamberBiome = 'cistern' | 'nave' | 'sanctum' | 'canopy' | 'foundry';

export interface BiomePalette {
  biome: ChamberBiome;
  primaryFloor: TileKind;
  hazardTile: TileKind;
  stealthTile: TileKind;
  ambientTintHex: string;
  fogDensity: number;
}

export interface GeneratedChamberSpec {
  id: string;
  title: string;
  biome: ChamberBiome;
  width: number;
  height: number;
  tiles: TileKind[][];
  startPos: GridPos;
  exitPos: GridPos;
  relays: RelayNode[];
  sentinels: SentinelState[];
  parTurns: number;
}

const BIOME_PALETTES: Record<ChamberBiome, BiomePalette> = {
  cistern: {
    biome: 'cistern',
    primaryFloor: 'floor',
    hazardTile: 'water',
    stealthTile: 'moss',
    ambientTintHex: '#2b5866',
    fogDensity: 0.032,
  },
  nave: {
    biome: 'nave',
    primaryFloor: 'floor',
    hazardTile: 'fragile',
    stealthTile: 'moss',
    ambientTintHex: '#3f4c6b',
    fogDensity: 0.025,
  },
  sanctum: {
    biome: 'sanctum',
    primaryFloor: 'floor',
    hazardTile: 'crystal',
    stealthTile: 'moss',
    ambientTintHex: '#5b3a69',
    fogDensity: 0.028,
  },
  canopy: {
    biome: 'canopy',
    primaryFloor: 'moss',
    hazardTile: 'fragile',
    stealthTile: 'moss',
    ambientTintHex: '#2b593f',
    fogDensity: 0.036,
  },
  foundry: {
    biome: 'foundry',
    primaryFloor: 'floor',
    hazardTile: 'crystal',
    stealthTile: 'water',
    ambientTintHex: '#663f2b',
    fogDensity: 0.03,
  },
};

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 1337;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getBiomePalette(biome: ChamberBiome): BiomePalette {
  return BIOME_PALETTES[biome];
}

export function synthesizeProceduralChamber(
  seed: number,
  biome: ChamberBiome,
  size = 10,
): GeneratedChamberSpec {
  const rng = createRng(seed + biome.length * 97);
  const width = Math.max(7, Math.min(16, size));
  const height = Math.max(7, Math.min(16, size));
  const palette = BIOME_PALETTES[biome];
  const bands: Band[] = ['low', 'mid', 'high'];

  const tiles: TileKind[][] = Array.from({ length: height }, (_, z) =>
    Array.from({ length: width }, (__, x) => {
      if (x === 0 || z === 0 || x === width - 1 || z === height - 1) {
        return rng() < 0.35 ? 'void' : palette.primaryFloor;
      }
      const roll = rng();
      if (roll < 0.12) return palette.stealthTile;
      if (roll < 0.22) return palette.hazardTile;
      if (roll < 0.27) return 'void';
      return palette.primaryFloor;
    }),
  );

  const startPos: GridPos = { x: 1, z: 1 };
  const exitPos: GridPos = { x: width - 2, z: height - 2 };
  tiles[startPos.z][startPos.x] = 'floor';
  tiles[exitPos.z][exitPos.x] = 'exit';

  // Carve safe corridor
  let cx = startPos.x;
  let cz = startPos.z;
  while (cx < exitPos.x || cz < exitPos.z) {
    tiles[cz][cx] = 'floor';
    if (cx < exitPos.x && (cz === exitPos.z || rng() < 0.55)) cx += 1;
    else if (cz < exitPos.z) cz += 1;
  }

  const relayCount = Math.min(4, Math.max(2, Math.floor(width / 3)));
  const relays: RelayNode[] = Array.from({ length: relayCount }, (_, idx) => {
    const rx = Math.min(width - 2, Math.max(2, Math.floor(((idx + 1) * width) / (relayCount + 1))));
    const rz = Math.min(height - 2, Math.max(2, Math.floor(((idx + 1.5) * height) / (relayCount + 1))));
    tiles[rz][rx] = 'floor';
    const accepts = bands[idx % bands.length];
    const emits = bands[(idx + 1) % bands.length];
    const nextId = idx + 1 < relayCount ? `proc-r-${idx + 2}` : undefined;
    return {
      id: `proc-r-${idx + 1}`,
      x: rx,
      z: rz,
      accepts,
      emits,
      links: nextId ? [nextId] : [],
      active: false,
      cooldown: 0,
      overload: 0,
    };
  });

  const sentinelCount = Math.min(4, Math.max(1, Math.floor(width / 4)));
  const sentinels: SentinelState[] = Array.from({ length: sentinelCount }, (_, idx) => {
    const sx = Math.min(width - 2, Math.max(2, width - 3 - idx * 2));
    const sz = Math.min(height - 2, Math.max(2, 2 + idx * 2));
    tiles[sz][sx] = 'floor';
    return {
      id: `proc-s-${idx + 1}`,
      x: sx,
      z: sz,
      facing: { x: -1, z: 0 },
      mode: 'patrol',
      target: null,
      waitTurns: 0,
      patrol: [
        { x: sx, z: sz },
        { x: Math.max(1, sx - 2), z: sz },
      ],
      patrolIndex: 0,
      hearing: idx % 2 === 0 ? 'high' : 'mid',
      archetype: idx === 0 ? 'warden' : 'stalker',
      alertLevel: 0,
    };
  });

  return {
    id: `proc-${biome}-${seed}`,
    title: `${biome.toUpperCase()} Chamber #${seed}`,
    biome,
    width,
    height,
    tiles,
    startPos,
    exitPos,
    relays,
    sentinels,
    parTurns: width + height + relayCount * 3,
  };
}
