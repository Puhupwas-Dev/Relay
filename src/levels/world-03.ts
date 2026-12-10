import type { LevelDefinition } from '../sim/types.ts';

/**
 * World 03: The Abyssal Root-Spire (48 x 36 = 1,728 tiles)
 * Deepest fungal sanctuary combining tidal basins, moss-muffled catacombs,
 * rewriting relay networks, and coordinated sentinel patrols.
 */
const RAW_ROWS: string[] = [
  '################################################', // 0
  '#..~....,,......#......~.......#......,,.......#', // 1
  '#..###.....###..#..##.....##...#..##......##...#', // 2
  '#..#.........#.....#.......#......#........#...#', // 3
  '#..#...,,....#..#..#...*...#...#..#...~....#...#', // 4
  '#..###.....###..#..##.....##...#..##......##...#', // 5
  '#.......~.......#..............#......*........#', // 6
  '#######...#############...############...#######', // 7
  '#......^^.......#......~.......#......,,.......#', // 8
  '#..##......##...#..###...###...#..##......##...#', // 9
  '#..#........#......#.......#......#........#...#', // 10
  '#..#..~~~~..#...#..#...*...#...#..#..,,,,..#...#', // 11
  '#..##......##...#..###...###...#..##......##...#', // 12
  '#......^^.......#......~.......#......,,.......#', // 13
  '#######...#############...############...#######', // 14
  '#...............#......*.......#...............#', // 15
  '#..###.....###..#..##.....##...#..###.....###..#', // 16
  '#..#...,,....#.....#.......#......#...^^....#..#', // 17
  '#..#.........#..#..#..^^^..#...#..#.........#..#', // 18
  '#..###.....###..#..##.....##...#..###.....###..#', // 19
  '#...............#......*.......#...............#', // 20
  '#######...#############...############...#######', // 21
  '#.......*.......#......~.......#......,,.......#', // 22
  '#..##......##...#..##.....##...#..##.......##..#', // 23
  '#..#........#......#.......#......#.........#..#', // 24
  '#..#..,,,,..#...#..#...*...#...#..#...~~....#..#', // 25
  '#..##......##...#..##.....##...#..##.......##..#', // 26
  '#.......*.......#......~.......#......,,.......#', // 27
  '#######...#############...############...#######', // 28
  '#......~........#..............#......*........#', // 29
  '#..###.....###..#..###...###...#..###.....###..#', // 30
  '#..#....*....#.....#.......#......#....~....#..#', // 31
  '#..#.........#..#..#...*...#...#..#.........#..E', // 32
  '#..###.....###..#..###...###...#..###.....###..#', // 33
  '#......~........#..............#......*........#', // 34
  '################################################', // 35
];

export const WORLD_ABYSSAL: LevelDefinition = {
  id: 'world-03',
  name: 'W03 · The Abyssal Root-Spire',
  parTurns: 88,
  noiseBudget: 56,
  width: 48,
  height: 36,
  rows: RAW_ROWS,
  isWorld: true,
  chunkSize: 16,
  tideCycle: 12,
  playerStart: { x: 2, z: 3 },
  regions: [
    {
      id: 'w3-spore-delta',
      name: 'Spore Delta',
      biome: 'cistern',
      bounds: { minX: 0, minZ: 0, maxX: 16, maxZ: 14 },
      summary: 'Tidal marshes where shifting water levels alter acoustic reach every three turns.',
      recommendedBand: 'mid',
    },
    {
      id: 'w3-mycelial-heart',
      name: 'Mycelial Heart',
      biome: 'nave',
      bounds: { minX: 17, minZ: 0, maxX: 31, maxZ: 14 },
      summary: 'Living fungal core containing self-rewriting relay nodes.',
      recommendedBand: 'high',
    },
    {
      id: 'w3-sunken-weir',
      name: 'Sunken Weir',
      biome: 'aqueduct',
      bounds: { minX: 32, minZ: 0, maxX: 47, maxZ: 21 },
      summary: 'Deep floodgates linking upper tidal canals to the lower abyss.',
      recommendedBand: 'low',
    },
    {
      id: 'w3-abyssal-catacomb',
      name: 'Abyssal Catacomb',
      biome: 'watchtower',
      bounds: { minX: 0, minZ: 15, maxX: 31, maxZ: 28 },
      summary: 'Fragile catwalks patrolled by synchronized echo hunters and wardens.',
      recommendedBand: 'low',
    },
    {
      id: 'w3-root-crown',
      name: 'Root Crown Sanctum',
      biome: 'sanctum',
      bounds: { minX: 0, minZ: 29, maxX: 47, maxZ: 35 },
      summary: 'The ancient crown where the fungal network meets the surface.',
      recommendedBand: 'high',
    },
  ],
  landmarks: [
    {
      id: 'w3-lm-delta',
      name: 'Delta Beacon',
      regionId: 'w3-spore-delta',
      x: 8,
      z: 6,
      kind: 'beacon',
      description: 'First beacon anchored in the tidal delta.',
    },
    {
      id: 'w3-lm-heart',
      name: 'Rewriting Core',
      regionId: 'w3-mycelial-heart',
      x: 20,
      z: 3,
      kind: 'vista',
      description: 'Adaptive relay capable of redirecting its outgoing links.',
    },
    {
      id: 'w3-lm-weir',
      name: 'Tidal Bulkhead',
      regionId: 'w3-sunken-weir',
      x: 39,
      z: 14,
      kind: 'shortcut',
      description: 'Acoustic sluice controlled by the eastern weir relay.',
    },
    {
      id: 'w3-lm-crown',
      name: 'Crown Threshold',
      regionId: 'w3-root-crown',
      x: 41,
      z: 32,
      kind: 'gate',
      description: 'Final bulkhead guarding the Root-Spire exit.',
    },
  ],
  checkpoints: [
    { id: 'w3-cp-1', name: 'Delta Beacon', regionId: 'w3-spore-delta', x: 8, z: 6 },
    { id: 'w3-cp-2', name: 'Heart Beacon', regionId: 'w3-mycelial-heart', x: 23, z: 10 },
    { id: 'w3-cp-3', name: 'Weir Beacon', regionId: 'w3-sunken-weir', x: 39, z: 15 },
    { id: 'w3-cp-4', name: 'Crown Beacon', regionId: 'w3-root-crown', x: 23, z: 31 },
  ],
  objectives: [
    {
      id: 'w3-obj-heart',
      title: 'Enter the Mycelial Heart',
      description: 'Cross the Spore Delta and reach the central fungal core.',
      kind: 'main',
      regionId: 'w3-mycelial-heart',
      targetPos: { x: 20, z: 3 },
    },
    {
      id: 'w3-obj-weir',
      title: 'Synchronize the Sunken Weir',
      description: 'Route signals through r2 and r3 to unseal the weir bulkhead.',
      kind: 'main',
      regionId: 'w3-sunken-weir',
      requiredRelayIds: ['r2', 'r3'],
      targetPos: { x: 39, z: 14 },
    },
    {
      id: 'w3-obj-fragments',
      title: 'Recover 4 Abyssal Archive Fragments',
      description: 'Collect deep survey fragments hidden across the root spire.',
      kind: 'optional',
      regionId: 'w3-abyssal-catacomb',
      requiredRelicCount: 4,
    },
    {
      id: 'w3-obj-crown',
      title: 'Unseal the Root Crown Exit',
      description: 'Activate relay r5 to open the final sanctuary door.',
      kind: 'main',
      regionId: 'w3-root-crown',
      requiredRelayIds: ['r5'],
      targetPos: { x: 47, z: 32 },
    },
  ],
  relays: [
    { id: 'r1', x: 12, z: 3, accepts: 'mid', emits: 'high', links: ['r2'] },
    { id: 'r2', x: 20, z: 3, accepts: 'high', emits: 'low', links: ['r3'], rewriteLinksTo: ['r3', 'r4'] },
    { id: 'r3', x: 35, z: 6, accepts: 'low', emits: 'mid', links: ['r4'] },
    { id: 'r4', x: 39, z: 20, accepts: 'mid', emits: 'high', links: ['r5'] },
    { id: 'r5', x: 35, z: 31, accepts: 'high', emits: 'low', links: [] },
  ],
  doors: [
    { id: 'w3-d1', x: 39, z: 14, relayId: 'r3', band: 'mid' },
    { id: 'w3-d2', x: 41, z: 32, relayId: 'r5', band: 'low' },
  ],
  relics: [
    { x: 7, z: 4 },
    { x: 23, z: 11 },
    { x: 39, z: 11 },
    { x: 23, z: 25 },
    { x: 7, z: 31 },
    { x: 39, z: 31 },
  ],
  sentinels: [
    {
      id: 'w3-s1',
      archetype: 'warden',
      hearing: 'mid',
      patrol: [
        { x: 10, z: 3 },
        { x: 10, z: 10 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 'w3-s2',
      archetype: 'hunter',
      hearing: 'high',
      patrol: [
        { x: 26, z: 3 },
        { x: 26, z: 11 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 'w3-s3',
      archetype: 'blind',
      hearing: 'low',
      patrol: [
        { x: 42, z: 8 },
        { x: 42, z: 16 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 'w3-s4',
      archetype: 'listener',
      hearing: 'all',
      patrol: [
        { x: 14, z: 20 },
        { x: 26, z: 20 },
      ],
      facing: { x: 1, z: 0 },
    },
    {
      id: 'w3-s5',
      archetype: 'hunter',
      hearing: 'low',
      patrol: [
        { x: 43, z: 30 },
        { x: 43, z: 34 },
      ],
      facing: { x: -1, z: 0 },
    },
  ],
};
