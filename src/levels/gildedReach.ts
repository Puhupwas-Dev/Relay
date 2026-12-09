import type { Band, LevelDefinition } from '../sim/types.ts';

const WIDTH = 128;
const HEIGHT = 96;
const PARTITION_X = [16, 32, 48, 64, 80, 96, 112];
const PARTITION_Z = [12, 24, 36, 48, 60, 72, 84];

function buildGildedReachRows(): string[] {
  const grid: string[][] = Array.from({ length: HEIGHT }, (_, z) =>
    Array.from({ length: WIDTH }, (_, x) =>
      x === 0 || z === 0 || x === WIDTH - 1 || z === HEIGHT - 1 ? '#' : '.',
    ),
  );

  for (const x of PARTITION_X) {
    for (let z = 1; z < HEIGHT - 1; z++) {
      const doorRow = ((z - 5) % 12 + 12) % 12;
      if (doorRow === 0 || doorRow === 1 || doorRow === 2) continue;
      grid[z][x] = '#';
    }
  }

  for (const z of PARTITION_Z) {
    for (let x = 1; x < WIDTH - 1; x++) {
      const doorColumn = ((x - 7) % 16 + 16) % 16;
      if (doorColumn === 0 || doorColumn === 1 || doorColumn === 2) continue;
      grid[z][x] = '#';
    }
  }

  // Broad entrance arch and a far east exit cross the manor's outer walls.
  for (const x of [63, 64, 65]) grid[0][x] = '.';
  grid[94][127] = '.';
  grid[94][126] = 'E';

  // Each room receives a different floor motif; clear cross-hall routes stay open.
  const roomTiles: string[] = ['~', '^', ',', '*', '.', '~'];
  for (let roomZ = 0; roomZ < 8; roomZ++) {
    for (let roomX = 0; roomX < 8; roomX++) {
      const centerX = 8 + roomX * 16;
      const centerZ = 6 + roomZ * 12;
      const motif = roomTiles[(roomX + roomZ * 2) % roomTiles.length];
      const accents: Array<[number, number]> = [
        [-3, -2], [-2, -2], [-3, -1], [2, -2], [3, -2], [3, -1],
        [-3, 2], [-2, 3], [2, 3], [3, 2],
      ];
      for (const [dx, dz] of accents) grid[centerZ + dz][centerX + dx] = motif;
      if ((roomX + roomZ) % 3 === 0) {
        for (let step = -2; step <= 2; step++) {
          grid[centerZ + step][centerX + 5] = '~';
        }
      }
    }
  }

  // Keep the spawn, relay plinths, beacon pads and exit approach traversable.
  for (const [x, z] of [
    [64, 2], [63, 8], [24, 18], [104, 18], [40, 42], [88, 42],
    [24, 66], [104, 66], [120, 90], [126, 94],
  ]) grid[z][x] = z === 94 && x === 126 ? 'E' : '.';

  return grid.map((row) => row.join(''));
}

const relaySites = [
  { id: 'reach-entry', x: 63, z: 8, accepts: 'mid' as Band, emits: 'low' as Band, links: ['reach-archive'] },
  { id: 'reach-archive', x: 24, z: 18, accepts: 'low' as Band, emits: 'high' as Band, links: ['reach-east'] },
  { id: 'reach-east', x: 104, z: 18, accepts: 'high' as Band, emits: 'mid' as Band, links: ['reach-court'] },
  { id: 'reach-court', x: 40, z: 42, accepts: 'mid' as Band, emits: 'low' as Band, links: ['reach-library'] },
  { id: 'reach-library', x: 88, z: 42, accepts: 'low' as Band, emits: 'high' as Band, links: ['reach-garden'] },
  { id: 'reach-garden', x: 24, z: 66, accepts: 'high' as Band, emits: 'mid' as Band, links: ['reach-tower'] },
  { id: 'reach-tower', x: 104, z: 66, accepts: 'mid' as Band, emits: 'high' as Band, links: ['reach-exit'] },
  { id: 'reach-exit', x: 120, z: 90, accepts: 'high' as Band, emits: 'high' as Band, links: [] },
];

function patrol(
  id: string,
  archetype: 'listener' | 'warden' | 'blind' | 'hunter',
  hearing: 'all' | Band,
  points: Array<[number, number]>,
): LevelDefinition['sentinels'][number] {
  return { id, archetype, hearing, patrol: points.map(([x, z]) => ({ x, z })) };
}

/** A vast, multi-wing estate with 64 chambers, 8 relay trials and 12,288 world tiles. */
export const GILDED_REACH: LevelDefinition = {
  id: 'world-05-gilded-reach',
  name: 'W05 · The Gilded Reach',
  architecture: 'manor',
  playerScale: 2.4,
  wallHeight: 6.5,
  ceilingHeight: 17.5,
  width: WIDTH,
  height: HEIGHT,
  rows: buildGildedReachRows(),
  isWorld: true,
  chunkSize: 16,
  playerStart: { x: 64, z: 2 },
  parTurns: 420,
  timeLimitSeconds: 3_000,
  noiseBudget: 126,
  decoyCharges: 5,
  tideCycle: 22,
  relays: relaySites,
  doors: [
    { id: 'reach-east-door', x: 112, z: 6, relayId: 'reach-entry', band: 'low' },
    { id: 'reach-court-door', x: 64, z: 41, relayId: 'reach-east', band: 'high' },
    { id: 'reach-library-door', x: 48, z: 53, relayId: 'reach-court', band: 'mid' },
    { id: 'reach-exit-door', x: 112, z: 89, relayId: 'reach-tower', band: 'high' },
  ],
  regions: [
    { id: 'reach-north', name: 'North Entrance Wing', biome: 'nave', bounds: { minX: 1, minZ: 1, maxX: 126, maxZ: 11 }, summary: 'A vast portico and eight reception rooms surround the first relay.', recommendedBand: 'mid' },
    { id: 'reach-archive-wing', name: 'Archive Galleries', biome: 'watchtower', bounds: { minX: 1, minZ: 13, maxX: 126, maxZ: 23 }, summary: 'A double-length gallery runs through the archive and east hall.', recommendedBand: 'low' },
    { id: 'reach-east-wing', name: 'East Listening Hall', biome: 'nave', bounds: { minX: 1, minZ: 25, maxX: 126, maxZ: 35 }, summary: 'Long corridors and resonant listening rooms shelter two patrol routes.', recommendedBand: 'mid' },
    { id: 'reach-court-wing', name: 'Reflecting Court', biome: 'aqueduct', bounds: { minX: 1, minZ: 37, maxX: 126, maxZ: 47 }, summary: 'Water channels and brittle tiles divide the immense central court.', recommendedBand: 'high' },
    { id: 'reach-library-wing', name: 'Lantern Library', biome: 'nave', bounds: { minX: 1, minZ: 49, maxX: 126, maxZ: 59 }, summary: 'A tall reading hall with patrols threading between the relay rooms.', recommendedBand: 'mid' },
    { id: 'reach-garden-wing', name: 'Gilded Garden', biome: 'sanctum', bounds: { minX: 1, minZ: 61, maxX: 126, maxZ: 71 }, summary: 'An enormous indoor garden with mossed routes and a high-band puzzle.', recommendedBand: 'high' },
    { id: 'reach-tower-wing', name: 'Far Tower', biome: 'watchtower', bounds: { minX: 1, minZ: 73, maxX: 126, maxZ: 83 }, summary: 'A sentinel-guarded upper gallery leads to the east tower.', recommendedBand: 'high' },
    { id: 'reach-vault-wing', name: 'Observatory Vault & Exit', biome: 'sanctum', bounds: { minX: 1, minZ: 85, maxX: 126, maxZ: 94 }, summary: 'The final relay and exit lie at the far end of a long sealed vault.', recommendedBand: 'high' },
  ],
  landmarks: [
    { id: 'reach-grand-arch', name: 'Grand North Arch', regionId: 'reach-north', x: 64, z: 3, kind: 'vista', description: 'A monumental entry frames eight reception rooms beneath the high roof.' },
    { id: 'reach-reflecting-pool', name: 'Reflecting Court', regionId: 'reach-court-wing', x: 40, z: 42, kind: 'archive', description: 'The central hall links the estate wings through multiple resonant doorways.' },
    { id: 'reach-garden-beacon', name: 'Sunken Garden Beacon', regionId: 'reach-garden-wing', x: 24, z: 66, kind: 'beacon', description: 'A moss-lined checkpoint divides the garden from the upper galleries.' },
    { id: 'reach-far-gate', name: 'Far Tower Gate', regionId: 'reach-vault-wing', x: 126, z: 94, kind: 'gate', description: 'The distant east gate seals the final way out.' },
  ],
  checkpoints: [
    { id: 'reach-beacon-entry', name: 'Entry Beacon', regionId: 'reach-north', x: 63, z: 8 },
    { id: 'reach-beacon-archive', name: 'Archive Beacon', regionId: 'reach-archive-wing', x: 24, z: 18 },
    { id: 'reach-beacon-east', name: 'East Hall Beacon', regionId: 'reach-east-wing', x: 104, z: 18 },
    { id: 'reach-beacon-court', name: 'Court Beacon', regionId: 'reach-court-wing', x: 40, z: 42 },
    { id: 'reach-beacon-library', name: 'Library Beacon', regionId: 'reach-library-wing', x: 88, z: 42 },
    { id: 'reach-beacon-garden', name: 'Garden Beacon', regionId: 'reach-garden-wing', x: 24, z: 66 },
    { id: 'reach-beacon-tower', name: 'Tower Beacon', regionId: 'reach-tower-wing', x: 104, z: 66 },
    { id: 'reach-beacon-vault', name: 'Vault Beacon', regionId: 'reach-vault-wing', x: 120, z: 90 },
  ],
  objectives: [
    { id: 'reach-task-entry', title: 'Open the East Door', description: 'Wake the entry relay and route its low pulse into the first sealed room.', kind: 'main', regionId: 'reach-north', requiredRelayIds: ['reach-entry'], targetPos: { x: 63, z: 8 } },
    { id: 'reach-task-archive', title: 'Cross the Archive', description: 'Find the archive relay and pass through the northern gallery.', kind: 'main', regionId: 'reach-archive-wing', requiredRelayIds: ['reach-archive'], targetPos: { x: 24, z: 18 } },
    { id: 'reach-task-east', title: 'Unseal the Reflecting Court', description: 'Use a high pulse at the east relay to open the court route.', kind: 'main', regionId: 'reach-east-wing', requiredRelayIds: ['reach-east'], targetPos: { x: 104, z: 18 } },
    { id: 'reach-task-court', title: 'Cross the Reflecting Court', description: 'Activate the court relay and find the library wing.', kind: 'main', regionId: 'reach-court-wing', requiredRelayIds: ['reach-court'], targetPos: { x: 40, z: 42 } },
    { id: 'reach-task-library', title: 'Route Through the Library', description: 'Tune the library relay to unlock the garden route.', kind: 'main', regionId: 'reach-library-wing', requiredRelayIds: ['reach-library'], targetPos: { x: 88, z: 42 } },
    { id: 'reach-task-garden', title: 'Wake the Garden Relay', description: 'Carry a high-band pulse through the wide garden galleries.', kind: 'main', regionId: 'reach-garden-wing', requiredRelayIds: ['reach-garden'], targetPos: { x: 24, z: 66 } },
    { id: 'reach-task-tower', title: 'Reach the Far Tower', description: 'Open the tower door and find the final relay.', kind: 'main', regionId: 'reach-tower-wing', requiredRelayIds: ['reach-tower'], targetPos: { x: 104, z: 66 } },
    { id: 'reach-task-exit', title: 'Escape the Gilded Reach', description: 'Activate the final relay and travel to the far east exit.', kind: 'main', regionId: 'reach-vault-wing', requiredRelayIds: ['reach-exit'], targetPos: { x: 120, z: 90 } },
    { id: 'reach-task-relics', title: 'Survey the Estate', description: 'Collect twenty fragments from across the eight manor wings.', kind: 'optional', regionId: 'reach-library-wing', requiredRelicCount: 20 },
  ],
  relics: Array.from({ length: 64 }, (_, index) => ({
    x: 12 + (index % 8) * 16,
    z: 9 + Math.floor(index / 8) * 12,
  })),
  sentinels: [
    patrol('reach-warden-north', 'warden', 'all', [[8, 5], [13, 8], [8, 10]]),
    patrol('reach-listener-archive-west', 'listener', 'low', [[24, 15], [28, 19], [22, 21]]),
    patrol('reach-hunter-east-hall', 'hunter', 'high', [[104, 27], [108, 31], [103, 33]]),
    patrol('reach-blind-court-west', 'blind', 'all', [[40, 39], [44, 43], [38, 45]]),
    patrol('reach-warden-library', 'warden', 'high', [[88, 51], [92, 55], [86, 57]]),
    patrol('reach-hunter-garden', 'hunter', 'high', [[24, 63], [28, 67], [22, 69]]),
    patrol('reach-listener-tower', 'listener', 'mid', [[104, 75], [108, 79], [102, 81]]),
    patrol('reach-blind-vault', 'blind', 'all', [[120, 87], [123, 91], [118, 93]]),
  ],
};
