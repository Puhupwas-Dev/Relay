import type { LevelDefinition } from '../sim/types.ts';

/**
 * World 02: The Crystal Resonator (48 x 36 = 1,728 tiles)
 * Five vertical acoustic galleries carved into quartz strata where crystal conduits
 * amplify pulses across chasm bridges and harmonic gates.
 */
const RAW_ROWS: string[] = [
  '################################################', // 0
  '#..*....~.......#......*.......#......*........#', // 1
  '#..###.....###..#..##.....##...#..##......##...#', // 2
  '#..#.........#.....#.......#......#........#...#', // 3
  '#..#...~.....#..#..#...*...#...#..#...^^...#...#', // 4
  '#..###.....###..#..##.....##...#..##......##...#', // 5
  '#.......*.......#..............#......*........#', // 6
  '#######...#############...############...#######', // 7
  '#......,,.......#......*.......#......~........#', // 8
  '#..##......##...#..###...###...#..##......##...#', // 9
  '#..#........#......#.......#......#........#...#', // 10
  '#..#..,,,,..#...#..#...~...#...#..#...**...#...#', // 11
  '#..##......##...#..###...###...#..##......##...#', // 12
  '#......,,.......#......*.......#......~........#', // 13
  '#######...#############...############...#######', // 14
  '#...............#......*.......#...............#', // 15
  '#..###.....###..#..##.....##...#..###.....###..#', // 16
  '#..#...^^....#.....#.......#......#....*....#..#', // 17
  '#..#.........#..#..#..***..#...#..#.........#..#', // 18
  '#..###.....###..#..##.....##...#..###.....###..#', // 19
  '#...............#......*.......#...............#', // 20
  '#######...#############...############...#######', // 21
  '#.......~.......#......,,......#......*........#', // 22
  '#..##......##...#..##.....##...#..##.......##..#', // 23
  '#..#........#......#.......#......#.........#..#', // 24
  '#..#...**...#...#..#..,,,..#...#..#...^^^...#..#', // 25
  '#..##......##...#..##.....##...#..##.......##..#', // 26
  '#.......~.......#......,,......#......*........#', // 27
  '#######...#############...############...#######', // 28
  '#...............#......*.......#...............#', // 29
  '#..###.....###..#..###...###...#..###.....###..#', // 30
  '#..#....*....#.....#.......#......#....~....#..#', // 31
  '#..#.........#..#..#...*...#...#..#.........#..E', // 32
  '#..###.....###..#..###...###...#..###.....###..#', // 33
  '#...............#......*.......#...............#', // 34
  '################################################', // 35
];

export const WORLD_CRYSTAL: LevelDefinition = {
  id: 'world-02',
  name: 'W02 · The Crystal Resonator',
  parTurns: 82,
  noiseBudget: 52,
  width: 48,
  height: 36,
  rows: RAW_ROWS,
  isWorld: true,
  chunkSize: 16,
  tideCycle: 20,
  playerStart: { x: 2, z: 3 },
  regions: [
    {
      id: 'w2-quartz-vestibule',
      name: 'Quartz Vestibule',
      biome: 'cistern',
      bounds: { minX: 0, minZ: 0, maxX: 16, maxZ: 14 },
      summary: 'Crystalline intake halls where pulses carry an extra tile across prismatic veins.',
      recommendedBand: 'low',
    },
    {
      id: 'w2-harmonic-belfry',
      name: 'Harmonic Belfry',
      biome: 'nave',
      bounds: { minX: 17, minZ: 0, maxX: 31, maxZ: 14 },
      summary: 'Suspended crystal chimes monitored by high-band echo hunters.',
      recommendedBand: 'mid',
    },
    {
      id: 'w2-prism-conduit',
      name: 'Prism Conduit',
      biome: 'aqueduct',
      bounds: { minX: 32, minZ: 0, maxX: 47, maxZ: 21 },
      summary: 'Brittle crystal bridges spanning deep resonance shafts.',
      recommendedBand: 'high',
    },
    {
      id: 'w2-refraction-gallery',
      name: 'Refraction Gallery',
      biome: 'watchtower',
      bounds: { minX: 0, minZ: 15, maxX: 31, maxZ: 28 },
      summary: 'Amplified crystal core guarded by blind listeners and relay wardens.',
      recommendedBand: 'mid',
    },
    {
      id: 'w2-apex-vault',
      name: 'Apex Vault',
      biome: 'sanctum',
      bounds: { minX: 0, minZ: 29, maxX: 47, maxZ: 35 },
      summary: 'Final crystalline chamber sealing the ascent to the upper mycelium.',
      recommendedBand: 'high',
    },
  ],
  landmarks: [
    {
      id: 'w2-lm-vestibule',
      name: 'Prism Beacon',
      regionId: 'w2-quartz-vestibule',
      x: 8,
      z: 6,
      kind: 'beacon',
      description: 'First crystal calibration beacon.',
    },
    {
      id: 'w2-lm-belfry',
      name: 'Chime Spire',
      regionId: 'w2-harmonic-belfry',
      x: 23,
      z: 10,
      kind: 'vista',
      description: 'Resonant crystal cluster linking northern relays.',
    },
    {
      id: 'w2-lm-conduit',
      name: 'Shattered Span',
      regionId: 'w2-prism-conduit',
      x: 39,
      z: 14,
      kind: 'shortcut',
      description: 'Acoustic bulkhead unlocking the eastern descent.',
    },
    {
      id: 'w2-lm-vault',
      name: 'Apex Bulkhead',
      regionId: 'w2-apex-vault',
      x: 41,
      z: 32,
      kind: 'gate',
      description: 'Twin-frequency vault gate guarding the exit.',
    },
  ],
  checkpoints: [
    { id: 'w2-cp-1', name: 'Vestibule Beacon', regionId: 'w2-quartz-vestibule', x: 8, z: 6 },
    { id: 'w2-cp-2', name: 'Belfry Beacon', regionId: 'w2-harmonic-belfry', x: 23, z: 10 },
    { id: 'w2-cp-3', name: 'Conduit Beacon', regionId: 'w2-prism-conduit', x: 39, z: 15 },
    { id: 'w2-cp-4', name: 'Apex Approach Beacon', regionId: 'w2-apex-vault', x: 23, z: 31 },
  ],
  objectives: [
    {
      id: 'w2-obj-belfry',
      title: 'Reach the Harmonic Belfry',
      description: 'Traverse the Quartz Vestibule and enter the central belfry.',
      kind: 'main',
      regionId: 'w2-harmonic-belfry',
      targetPos: { x: 20, z: 3 },
    },
    {
      id: 'w2-obj-conduit',
      title: 'Charge the Prism Conduit Relays',
      description: 'Activate relays r2 and r3 to unseal the eastern conduit gate.',
      kind: 'main',
      regionId: 'w2-prism-conduit',
      requiredRelayIds: ['r2', 'r3'],
      targetPos: { x: 39, z: 14 },
    },
    {
      id: 'w2-obj-fragments',
      title: 'Collect 4 Crystal Archive Fragments',
      description: 'Gather resonance fragments embedded in the crystal alcoves.',
      kind: 'optional',
      regionId: 'w2-refraction-gallery',
      requiredRelicCount: 4,
    },
    {
      id: 'w2-obj-apex',
      title: 'Open the Apex Vault',
      description: 'Trigger relay r5 to unseal the final vault exit.',
      kind: 'main',
      regionId: 'w2-apex-vault',
      requiredRelayIds: ['r5'],
      targetPos: { x: 47, z: 32 },
    },
  ],
  relays: [
    { id: 'r1', x: 12, z: 3, accepts: 'low', emits: 'mid', links: ['r2'] },
    { id: 'r2', x: 20, z: 3, accepts: 'mid', emits: 'high', links: ['r3'] },
    { id: 'r3', x: 35, z: 6, accepts: 'high', emits: 'low', links: ['r4'] },
    { id: 'r4', x: 39, z: 20, accepts: 'low', emits: 'high', links: ['r5'] },
    { id: 'r5', x: 35, z: 31, accepts: 'high', emits: 'mid', links: [] },
  ],
  doors: [
    { id: 'w2-d1', x: 39, z: 14, relayId: 'r3', band: 'low' },
    { id: 'w2-d2', x: 41, z: 32, relayId: 'r5', band: 'mid' },
  ],
  relics: [
    { x: 7, z: 4 },
    { x: 23, z: 11 },
    { x: 39, z: 4 },
    { x: 23, z: 18 },
    { x: 7, z: 31 },
    { x: 39, z: 31 },
  ],
  sentinels: [
    {
      id: 'w2-s1',
      archetype: 'hunter',
      hearing: 'low',
      patrol: [
        { x: 10, z: 3 },
        { x: 10, z: 10 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 'w2-s2',
      archetype: 'warden',
      hearing: 'high',
      patrol: [
        { x: 26, z: 3 },
        { x: 26, z: 11 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 'w2-s3',
      archetype: 'listener',
      hearing: 'all',
      patrol: [
        { x: 42, z: 8 },
        { x: 42, z: 16 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 'w2-s4',
      archetype: 'blind',
      hearing: 'mid',
      patrol: [
        { x: 14, z: 20 },
        { x: 26, z: 20 },
      ],
      facing: { x: 1, z: 0 },
    },
    {
      id: 'w2-s5',
      archetype: 'hunter',
      hearing: 'mid',
      patrol: [
        { x: 43, z: 30 },
        { x: 43, z: 34 },
      ],
      facing: { x: -1, z: 0 },
    },
  ],
};
