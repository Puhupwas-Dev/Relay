import type { LevelDefinition } from '../sim/types.ts';

const WIDTH = 64;
const HEIGHT = 48;

function buildManorRows(): string[] {
  const cells: string[][] = Array.from({ length: HEIGHT }, (_, z) =>
    Array.from({ length: WIDTH }, (_, x) =>
      x === 0 || z === 0 || x === WIDTH - 1 || z === HEIGHT - 1 ? '#' : '.',
    ),
  );

  // Four broad galleries form sixteen rooms around a connected cross-hall.
  for (const x of [16, 32, 48]) {
    for (let z = 1; z < HEIGHT - 1; z++) {
      if ([5, 6, 17, 18, 29, 30, 41, 42].includes(z)) continue;
      cells[z][x] = '#';
    }
  }
  for (const z of [12, 24, 36]) {
    for (let x = 1; x < WIDTH - 1; x++) {
      if ([7, 8, 23, 24, 39, 40, 55, 56].includes(x)) continue;
      cells[z][x] = '#';
    }
  }

  // The entry court opens into the north gallery; a broad doorway frames the route.
  cells[0][31] = '.';
  cells[0][32] = '.';
  cells[0][33] = '.';

  const dressings: Array<[number, number, string]> = [
    [7, 7, '~'], [10, 9, '~'], [13, 4, '^'], [25, 4, ','], [27, 8, ','],
    [39, 5, '~'], [43, 8, '^'], [57, 7, ','], [59, 10, ','],
    [5, 19, '~'], [12, 21, '^'], [21, 16, ','], [27, 20, '~'],
    [37, 16, '^'], [44, 20, '~'], [53, 16, ','], [59, 20, '^'],
    [6, 31, ','], [12, 33, ','], [22, 29, '~'], [27, 33, '^'],
    [38, 29, '~'], [45, 33, ','], [53, 30, '^'], [59, 33, '~'],
    [8, 43, '^'], [12, 40, '~'], [24, 43, ','], [28, 39, '~'],
    [39, 43, '^'], [44, 40, ','], [54, 43, '~'], [58, 39, '^'],
  ];
  for (const [x, z, tile] of dressings) cells[z][x] = tile;
  cells[46][62] = 'E';
  return cells.map((row) => row.join(''));
}

/** A sprawling manor level with tall open-top walls, long galleries and a scaled-up surveyor. */
export const ECHO_MANOR: LevelDefinition = {
  id: 'world-04-echo-manor',
  name: 'W04 · The House of Echoes',
  architecture: 'manor',
  playerScale: 1.85,
  wallHeight: 3.25,
  ceilingHeight: 8.5,
  width: WIDTH,
  height: HEIGHT,
  rows: buildManorRows(),
  isWorld: true,
  chunkSize: 16,
  playerStart: { x: 32, z: 2 },
  parTurns: 142,
  timeLimitSeconds: 1_080,
  noiseBudget: 72,
  decoyCharges: 4,
  regions: [
    { id: 'manor-north-wing', name: 'North Wing', biome: 'nave', bounds: { minX: 1, minZ: 1, maxX: 62, maxZ: 11 }, summary: 'A long gallery of sealed parlors, listening wards, and the manor entry.', recommendedBand: 'mid' },
    { id: 'manor-east-gallery', name: 'East Gallery', biome: 'watchtower', bounds: { minX: 1, minZ: 13, maxX: 62, maxZ: 23 }, summary: 'A broad run of connected rooms watched by the housekeeper sentinel.', recommendedBand: 'low' },
    { id: 'manor-winter-court', name: 'Winter Court', biome: 'aqueduct', bounds: { minX: 1, minZ: 25, maxX: 62, maxZ: 35 }, summary: 'A flooded conservatory where fragile tiles and high-band echoes shape the route.', recommendedBand: 'high' },
    { id: 'manor-observatory', name: 'Observatory Wing', biome: 'sanctum', bounds: { minX: 1, minZ: 37, maxX: 62, maxZ: 46 }, summary: 'The last gallery and exit hall, protected by a blind sentinel.', recommendedBand: 'mid' },
  ],
  landmarks: [
    { id: 'manor-entry-landmark', name: 'Grand Entry', regionId: 'manor-north-wing', x: 32, z: 3, kind: 'vista', description: 'The enormous front arch opens into the manor galleries.' },
    { id: 'manor-court-landmark', name: 'Winter Court', regionId: 'manor-winter-court', x: 41, z: 30, kind: 'archive', description: 'A flooded glasshouse with a relay concealed among the rooms.' },
    { id: 'manor-exit-landmark', name: 'Echo Gate', regionId: 'manor-observatory', x: 62, z: 46, kind: 'gate', description: 'The far exit waits beyond the observatory relay.' },
  ],
  checkpoints: [
    { id: 'manor-cp-entry', name: 'Entry Beacon', regionId: 'manor-north-wing', x: 31, z: 8 },
    { id: 'manor-cp-gallery', name: 'Gallery Beacon', regionId: 'manor-east-gallery', x: 24, z: 18 },
    { id: 'manor-cp-court', name: 'Court Beacon', regionId: 'manor-winter-court', x: 40, z: 30 },
    { id: 'manor-cp-observatory', name: 'Observatory Beacon', regionId: 'manor-observatory', x: 32, z: 42 },
  ],
  objectives: [
    { id: 'manor-objective-entry', title: 'Wake the Entry Relay', description: 'Route a mid-band pulse through the grand entrance relay.', kind: 'main', regionId: 'manor-north-wing', requiredRelayIds: ['manor-entry'], targetPos: { x: 31, z: 8 } },
    { id: 'manor-objective-gallery', title: 'Cross the Long Gallery', description: 'Reach the eastern rooms and activate their relay link.', kind: 'main', regionId: 'manor-east-gallery', requiredRelayIds: ['manor-gallery'], targetPos: { x: 24, z: 18 } },
    { id: 'manor-objective-court', title: 'Silence the Winter Court', description: 'Use a high-band pulse to carry the relay signal across the court.', kind: 'main', regionId: 'manor-winter-court', requiredRelayIds: ['manor-winter'], targetPos: { x: 40, z: 30 } },
    { id: 'manor-objective-exit', title: 'Find the Observatory Exit', description: 'Reach the final beacon and find the far side exit.', kind: 'main', regionId: 'manor-observatory', requiredRelayIds: ['manor-observatory'], targetPos: { x: 32, z: 42 } },
    { id: 'manor-objective-relics', title: 'Search the House', description: 'Collect eight fragments hidden throughout the manor rooms.', kind: 'optional', regionId: 'manor-observatory', requiredRelicCount: 8 },
  ],
  relics: [
    { x: 9, z: 8 }, { x: 26, z: 7 }, { x: 40, z: 8 }, { x: 56, z: 8 },
    { x: 8, z: 20 }, { x: 25, z: 20 }, { x: 41, z: 20 }, { x: 56, z: 20 },
    { x: 8, z: 32 }, { x: 25, z: 32 }, { x: 41, z: 32 }, { x: 56, z: 32 },
    { x: 8, z: 42 }, { x: 25, z: 42 }, { x: 41, z: 42 }, { x: 56, z: 42 },
  ],
  relays: [
    { id: 'manor-entry', x: 31, z: 8, accepts: 'mid', emits: 'low', links: ['manor-gallery'] },
    { id: 'manor-gallery', x: 24, z: 18, accepts: 'low', emits: 'high', links: ['manor-winter'] },
    { id: 'manor-winter', x: 40, z: 30, accepts: 'high', emits: 'mid', links: ['manor-observatory'] },
    { id: 'manor-observatory', x: 32, z: 42, accepts: 'mid', emits: 'high', links: [] },
  ],
  sentinels: [
    { id: 'manor-housekeeper', archetype: 'warden', hearing: 'all', patrol: [{ x: 8, z: 6 }, { x: 13, z: 9 }, { x: 8, z: 10 }] },
    { id: 'manor-listener', archetype: 'listener', hearing: 'low', patrol: [{ x: 25, z: 16 }, { x: 28, z: 20 }, { x: 23, z: 21 }] },
    { id: 'manor-hunter', archetype: 'hunter', hearing: 'high', patrol: [{ x: 42, z: 29 }, { x: 45, z: 32 }, { x: 40, z: 34 }] },
    { id: 'manor-blind', archetype: 'blind', hearing: 'all', patrol: [{ x: 54, z: 40 }, { x: 58, z: 43 }, { x: 53, z: 44 }] },
  ],
};
