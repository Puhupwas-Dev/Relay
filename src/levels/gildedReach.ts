import type { Band, LevelDefinition } from '../sim/types.ts';

const WIDTH = 96;
const HEIGHT = 72;
const PARTITION_X = [16, 32, 48, 64, 80];
const PARTITION_Z = [12, 24, 36, 48, 60];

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
  for (const x of [47, 48, 49]) grid[0][x] = '.';
  grid[70][95] = '.';
  grid[70][94] = 'E';

  // Each room receives a different floor motif; clear cross-hall routes stay open.
  const roomTiles: string[] = ['~', '^', ',', '*', '.', '~'];
  for (let roomZ = 0; roomZ < 6; roomZ++) {
    for (let roomX = 0; roomX < 6; roomX++) {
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
    [48, 2], [47, 8], [24, 18], [72, 18], [40, 30], [56, 42],
    [24, 54], [72, 54], [88, 66], [94, 70],
  ]) grid[z][x] = z === 70 && x === 94 ? 'E' : '.';

  return grid.map((row) => row.join(''));
}

const relaySites = [
  { id: 'reach-entry', x: 47, z: 8, accepts: 'mid' as Band, emits: 'low' as Band, links: ['reach-archive'] },
  { id: 'reach-archive', x: 24, z: 18, accepts: 'low' as Band, emits: 'high' as Band, links: ['reach-east'] },
  { id: 'reach-east', x: 72, z: 18, accepts: 'high' as Band, emits: 'mid' as Band, links: ['reach-court'] },
  { id: 'reach-court', x: 40, z: 30, accepts: 'mid' as Band, emits: 'low' as Band, links: ['reach-library'] },
  { id: 'reach-library', x: 56, z: 42, accepts: 'low' as Band, emits: 'high' as Band, links: ['reach-garden'] },
  { id: 'reach-garden', x: 24, z: 54, accepts: 'high' as Band, emits: 'mid' as Band, links: ['reach-tower'] },
  { id: 'reach-tower', x: 72, z: 54, accepts: 'mid' as Band, emits: 'high' as Band, links: ['reach-exit'] },
  { id: 'reach-exit', x: 88, z: 66, accepts: 'high' as Band, emits: 'high' as Band, links: [] },
];

function patrol(
  id: string,
  archetype: 'listener' | 'warden' | 'blind' | 'hunter',
  hearing: 'all' | Band,
  points: Array<[number, number]>,
): LevelDefinition['sentinels'][number] {
  return { id, archetype, hearing, patrol: points.map(([x, z]) => ({ x, z })) };
}

/** A vast, multi-wing estate with 36 chambers, 8 relay trials and 12k-plus world tiles. */
export const GILDED_REACH: LevelDefinition = {
  id: 'world-05-gilded-reach',
  name: 'W05 · The Gilded Reach',
  architecture: 'manor',
  playerScale: 2.1,
  wallHeight: 5.2,
  ceilingHeight: 13.5,
  width: WIDTH,
  height: HEIGHT,
  rows: buildGildedReachRows(),
  isWorld: true,
  chunkSize: 16,
  playerStart: { x: 48, z: 2 },
  parTurns: 286,
  timeLimitSeconds: 2_400,
  noiseBudget: 126,
  decoyCharges: 5,
  tideCycle: 18,
  relays: relaySites,
  doors: [
    { id: 'reach-east-door', x: 80, z: 6, relayId: 'reach-entry', band: 'low' },
    { id: 'reach-court-door', x: 48, z: 29, relayId: 'reach-east', band: 'high' },
    { id: 'reach-library-door', x: 32, z: 41, relayId: 'reach-court', band: 'mid' },
    { id: 'reach-exit-door', x: 80, z: 65, relayId: 'reach-tower', band: 'high' },
  ],
  regions: [
    { id: 'reach-north', name: 'North Entrance Wing', biome: 'nave', bounds: { minX: 1, minZ: 1, maxX: 94, maxZ: 11 }, summary: 'A long portico and six connected reception rooms surround the first relay.', recommendedBand: 'mid' },
    { id: 'reach-archive-wing', name: 'Archive Galleries', biome: 'watchtower', bounds: { minX: 1, minZ: 13, maxX: 94, maxZ: 23 }, summary: 'Two wings of listening galleries lead through the archive and east hall.', recommendedBand: 'low' },
    { id: 'reach-court-wing', name: 'Reflecting Court', biome: 'aqueduct', bounds: { minX: 1, minZ: 25, maxX: 94, maxZ: 35 }, summary: 'Water channels and brittle tiles divide the huge central court.', recommendedBand: 'high' },
    { id: 'reach-library-wing', name: 'Lantern Library', biome: 'nave', bounds: { minX: 1, minZ: 37, maxX: 94, maxZ: 47 }, summary: 'A tall reading hall with patrols threading between the relay rooms.', recommendedBand: 'mid' },
    { id: 'reach-garden-wing', name: 'Gilded Garden', biome: 'sanctum', bounds: { minX: 1, minZ: 49, maxX: 94, maxZ: 59 }, summary: 'A broad indoor garden with mossed routes and a high-band relay puzzle.', recommendedBand: 'high' },
    { id: 'reach-tower-wing', name: 'Far Tower & Exit', biome: 'watchtower', bounds: { minX: 1, minZ: 61, maxX: 94, maxZ: 70 }, summary: 'The last long hall rises toward the sealed observatory gate.', recommendedBand: 'high' },
  ],
  landmarks: [
    { id: 'reach-grand-arch', name: 'Grand North Arch', regionId: 'reach-north', x: 48, z: 3, kind: 'vista', description: 'A monumental entry frames the six-room reception wing.' },
    { id: 'reach-reflecting-pool', name: 'Reflecting Court', regionId: 'reach-court-wing', x: 40, z: 30, kind: 'archive', description: 'The largest open hall connects the east and west gallery wings.' },
    { id: 'reach-garden-beacon', name: 'Sunken Garden Beacon', regionId: 'reach-garden-wing', x: 24, z: 54, kind: 'beacon', description: 'A moss-lined checkpoint divides the garden from the exit route.' },
    { id: 'reach-far-gate', name: 'Far Tower Gate', regionId: 'reach-tower-wing', x: 94, z: 70, kind: 'gate', description: 'The distant east gate seals the final way out.' },
  ],
  checkpoints: [
    { id: 'reach-beacon-entry', name: 'Entry Beacon', regionId: 'reach-north', x: 47, z: 8 },
    { id: 'reach-beacon-archive', name: 'Archive Beacon', regionId: 'reach-archive-wing', x: 24, z: 18 },
    { id: 'reach-beacon-court', name: 'Court Beacon', regionId: 'reach-court-wing', x: 40, z: 30 },
    { id: 'reach-beacon-library', name: 'Library Beacon', regionId: 'reach-library-wing', x: 56, z: 42 },
    { id: 'reach-beacon-garden', name: 'Garden Beacon', regionId: 'reach-garden-wing', x: 24, z: 54 },
    { id: 'reach-beacon-tower', name: 'Tower Beacon', regionId: 'reach-tower-wing', x: 72, z: 54 },
  ],
  objectives: [
    { id: 'reach-task-entry', title: 'Open the East Door', description: 'Wake the entry relay and route its low pulse into the first sealed room.', kind: 'main', regionId: 'reach-north', requiredRelayIds: ['reach-entry'], targetPos: { x: 47, z: 8 } },
    { id: 'reach-task-archive', title: 'Cross the Archive', description: 'Find the archive relay and pass through the northern gallery.', kind: 'main', regionId: 'reach-archive-wing', requiredRelayIds: ['reach-archive'], targetPos: { x: 24, z: 18 } },
    { id: 'reach-task-east', title: 'Unseal the Reflecting Court', description: 'Use a high pulse at the east relay to open the court route.', kind: 'main', regionId: 'reach-archive-wing', requiredRelayIds: ['reach-east'], targetPos: { x: 72, z: 18 } },
    { id: 'reach-task-court', title: 'Cross the Reflecting Court', description: 'Activate the court relay and find the library wing.', kind: 'main', regionId: 'reach-court-wing', requiredRelayIds: ['reach-court'], targetPos: { x: 40, z: 30 } },
    { id: 'reach-task-library', title: 'Route Through the Library', description: 'Tune the library relay to unlock the garden route.', kind: 'main', regionId: 'reach-library-wing', requiredRelayIds: ['reach-library'], targetPos: { x: 56, z: 42 } },
    { id: 'reach-task-garden', title: 'Wake the Garden Relay', description: 'Carry a high-band pulse through the wide garden galleries.', kind: 'main', regionId: 'reach-garden-wing', requiredRelayIds: ['reach-garden'], targetPos: { x: 24, z: 54 } },
    { id: 'reach-task-tower', title: 'Reach the Far Tower', description: 'Open the tower door and find the final relay.', kind: 'main', regionId: 'reach-tower-wing', requiredRelayIds: ['reach-tower'], targetPos: { x: 72, z: 54 } },
    { id: 'reach-task-exit', title: 'Escape the Gilded Reach', description: 'Activate the final relay and travel to the far east exit.', kind: 'main', regionId: 'reach-tower-wing', requiredRelayIds: ['reach-exit'], targetPos: { x: 88, z: 66 } },
    { id: 'reach-task-relics', title: 'Survey the Estate', description: 'Collect twelve fragments from the manor rooms.', kind: 'optional', regionId: 'reach-library-wing', requiredRelicCount: 12 },
  ],
  relics: [
    { x: 8, z: 6 }, { x: 24, z: 6 }, { x: 40, z: 6 }, { x: 56, z: 6 }, { x: 72, z: 6 }, { x: 88, z: 6 },
    { x: 8, z: 18 }, { x: 40, z: 18 }, { x: 56, z: 18 }, { x: 88, z: 18 },
    { x: 8, z: 30 }, { x: 24, z: 30 }, { x: 56, z: 30 }, { x: 72, z: 30 }, { x: 88, z: 30 },
    { x: 8, z: 42 }, { x: 24, z: 42 }, { x: 40, z: 42 }, { x: 72, z: 42 }, { x: 88, z: 42 },
    { x: 8, z: 54 }, { x: 40, z: 54 }, { x: 56, z: 54 }, { x: 88, z: 54 },
    { x: 8, z: 66 }, { x: 24, z: 66 }, { x: 40, z: 66 }, { x: 56, z: 66 }, { x: 72, z: 66 },
  ],
  sentinels: [
    patrol('reach-warden-north', 'warden', 'all', [[8, 5], [13, 8], [8, 10]]),
    patrol('reach-listener-archive-west', 'listener', 'low', [[24, 15], [28, 19], [22, 21]]),
    patrol('reach-hunter-archive-east', 'hunter', 'high', [[72, 15], [76, 19], [71, 21]]),
    patrol('reach-blind-court-west', 'blind', 'all', [[24, 27], [28, 31], [22, 33]]),
    patrol('reach-warden-court-east', 'warden', 'high', [[72, 27], [76, 31], [71, 33]]),
    patrol('reach-listener-library', 'listener', 'mid', [[56, 39], [60, 43], [54, 45]]),
    patrol('reach-hunter-garden', 'hunter', 'high', [[72, 51], [76, 55], [71, 57]]),
    patrol('reach-blind-tower', 'blind', 'all', [[88, 63], [91, 67], [86, 69]]),
  ],
};
