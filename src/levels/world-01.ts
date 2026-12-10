import type { LevelDefinition } from '../sim/types.ts';
import { WORLD_CRYSTAL } from './world-02.ts';
import { WORLD_ABYSSAL } from './world-03.ts';

/**
 * World 01: The Sunken Causeway (48 x 36 = 1,728 tiles)
 * Five interconnected districts spanning cisterns, overgrown naves, tidal aqueducts,
 * relay watchtowers, and the deep root sanctum.
 */
const RAW_ROWS: string[] = [
  '################################################', // 0
  '#.......~.......#......*.......#......,,.......#', // 1
  '#..###.....###..#..##.....##...#..##......##...#', // 2
  '#..#.........#.....#.......#......#........#...#', // 3
  '#..#...*.....#..#..#...~...#...#..#...,,...#...#', // 4
  '#..###.....###..#..##.....##...#..##......##...#', // 5
  '#.......~.......#..............#......,,.......#', // 6
  '#######...#############...############...#######', // 7
  '#.......~.......#......~.......#......,,.......#', // 8
  '#..##.......##..#..###...###...#..##......##...#', // 9
  '#..#.........#.....#.......#......#........#...#', // 10
  '#..#....~....#..#..#...*...#...#..#..,,,,..#...#', // 11
  '#..##.......##..#..###...###...#..##......##...#', // 12
  '#.......~.......#......~.......#......,,.......#', // 13
  '#######...#############...############...#######', // 14
  '#...............#..............#...............#', // 15
  '#..###.....###..#..##.....##...#..###.....###..#', // 16
  '#..#....*....#.....#.......#......#....~....#..#', // 17
  '#..#.........#..#..#..^^^..#...#..#.........#..#', // 18
  '#..###.....###..#..##.....##...#..###.....###..#', // 19
  '#...............#..............#...............#', // 20
  '#######...#############...############...#######', // 21
  '#......,,.......#......*.......#......~........#', // 22
  '#..##......##...#..##.....##...#..##.......##..#', // 23
  '#..#........#......#.......#......#.........#..#', // 24
  '#..#..,,,,..#...#..#...~...#...#..#...^^^...#..#', // 25
  '#..##......##...#..##.....##...#..##.......##..#', // 26
  '#......,,.......#......*.......#......~........#', // 27
  '#######...#############...############...#######', // 28
  '#.......~.......#..............#...............#', // 29
  '#..###.....###..#..###...###...#..###.....###..#', // 30
  '#..#.........#.....#.......#......#....*....#..#', // 31
  '#..#....*....#..#..#...~...#...#..#.........#..E', // 32
  '#..###.....###..#..###...###...#..###.....###..#', // 33
  '#.......~.......#..............#...............#', // 34
  '################################################', // 35
];

export const WORLD_CAUSEWAY: LevelDefinition = {
  id: 'world-01',
  name: 'W01 · The Sunken Causeway',
  parTurns: 74,
  noiseBudget: 48,
  width: 48,
  height: 36,
  rows: RAW_ROWS,
  isWorld: true,
  chunkSize: 16,
  tideCycle: 16,
  playerStart: { x: 2, z: 3 },
  regions: [
    {
      id: 'region-cistern',
      name: 'Entry Cistern',
      biome: 'cistern',
      bounds: { minX: 0, minZ: 0, maxX: 16, maxZ: 14 },
      summary: 'Flooded intake basins and moss-lined catwalks sheltering the first resonance beacon.',
      recommendedBand: 'mid',
    },
    {
      id: 'region-nave',
      name: 'Overgrown Nave',
      biome: 'nave',
      bounds: { minX: 17, minZ: 0, maxX: 31, maxZ: 14 },
      summary: 'Pillared fungal arches where acoustic relays link northern and southern galleries.',
      recommendedBand: 'low',
    },
    {
      id: 'region-aqueduct',
      name: 'Tidal Aqueduct',
      biome: 'aqueduct',
      bounds: { minX: 32, minZ: 0, maxX: 47, maxZ: 21 },
      summary: 'Submerged stone channels that carry low pulses around blind corners during flood tide.',
      recommendedBand: 'low',
    },
    {
      id: 'region-watchtower',
      name: 'Warden Watchtower',
      biome: 'watchtower',
      bounds: { minX: 0, minZ: 15, maxX: 31, maxZ: 28 },
      summary: 'High-visibility causeway guarded by relay wardens and brittle violet footbridges.',
      recommendedBand: 'high',
    },
    {
      id: 'region-sanctum',
      name: 'Deep Root Sanctum',
      biome: 'sanctum',
      bounds: { minX: 0, minZ: 29, maxX: 47, maxZ: 35 },
      summary: 'The sealed eastern vault leading to the surface spire.',
      recommendedBand: 'high',
    },
  ],
  landmarks: [
    {
      id: 'lm-cistern-beacon',
      name: 'Cistern Resonance Beacon',
      regionId: 'region-cistern',
      x: 8,
      z: 6,
      kind: 'beacon',
      description: 'First regional checkpoint overlooking the northern intake.',
    },
    {
      id: 'lm-nave-choir',
      name: 'The Mycelial Choir',
      regionId: 'region-nave',
      x: 23,
      z: 6,
      kind: 'vista',
      description: 'Twin harmonic relays bridging the central nave.',
    },
    {
      id: 'lm-aqueduct-sluice',
      name: 'Flooded Sluice Gate',
      regionId: 'region-aqueduct',
      x: 39,
      z: 10,
      kind: 'shortcut',
      description: 'Acoustic lock opening a direct eastern passage when pulsed via relay.',
    },
    {
      id: 'lm-watchtower-bridge',
      name: 'Brittle Span',
      regionId: 'region-watchtower',
      x: 23,
      z: 18,
      kind: 'archive',
      description: 'Fracturing violet walkway above the lower sump.',
    },
    {
      id: 'lm-sanctum-gate',
      name: 'Sanctum Vault Door',
      regionId: 'region-sanctum',
      x: 41,
      z: 32,
      kind: 'gate',
      description: 'Final sound-powered bulkhead guarding the causeway exit.',
    },
  ],
  checkpoints: [
    { id: 'cp-cistern', name: 'Cistern Beacon', regionId: 'region-cistern', x: 8, z: 6 },
    { id: 'cp-nave', name: 'Nave Beacon', regionId: 'region-nave', x: 23, z: 10 },
    { id: 'cp-aqueduct', name: 'Aqueduct Beacon', regionId: 'region-aqueduct', x: 39, z: 15 },
    { id: 'cp-sanctum', name: 'Sanctum Approach Beacon', regionId: 'region-sanctum', x: 23, z: 31 },
  ],
  objectives: [
    {
      id: 'obj-reach-nave',
      title: 'Cross into the Overgrown Nave',
      description: 'Navigate past the Cistern patrol and enter the central fungal nave.',
      kind: 'main',
      regionId: 'region-nave',
      targetPos: { x: 20, z: 3 },
    },
    {
      id: 'obj-wake-aqueduct-relay',
      title: 'Energize the Aqueduct Relay Chain',
      description: 'Route a signal through r2 and r3 to unseal the eastern sluice.',
      kind: 'main',
      regionId: 'region-aqueduct',
      requiredRelayIds: ['r2', 'r3'],
      targetPos: { x: 39, z: 14 },
    },
    {
      id: 'obj-recover-archive',
      title: 'Recover 4 Causeway Archive Fragments',
      description: 'Explore side vaults across the districts to recover lost survey fragments.',
      kind: 'optional',
      regionId: 'region-watchtower',
      requiredRelicCount: 4,
    },
    {
      id: 'obj-unseal-sanctum',
      title: 'Unseal the Deep Root Sanctum & Exit',
      description: 'Trigger relay r5 with a high-band pulse to open the final bulkhead.',
      kind: 'main',
      regionId: 'region-sanctum',
      requiredRelayIds: ['r5'],
      targetPos: { x: 47, z: 32 },
    },
  ],
  relays: [
    { id: 'r1', x: 12, z: 3, accepts: 'mid', emits: 'low', links: ['r2'] },
    { id: 'r2', x: 20, z: 3, accepts: 'low', emits: 'mid', links: ['r3'] },
    { id: 'r3', x: 35, z: 6, accepts: 'mid', emits: 'high', links: ['r4'] },
    { id: 'r4', x: 39, z: 20, accepts: 'high', emits: 'mid', links: ['r5'] },
    { id: 'r5', x: 35, z: 31, accepts: 'mid', emits: 'high', links: [] },
  ],
  doors: [
    { id: 'd-aqueduct', x: 39, z: 14, relayId: 'r3', band: 'high' },
    { id: 'd-sanctum', x: 41, z: 32, relayId: 'r5', band: 'high' },
  ],
  relics: [
    { x: 7, z: 4 },
    { x: 23, z: 11 },
    { x: 7, z: 17 },
    { x: 23, z: 22 },
    { x: 7, z: 32 },
    { x: 39, z: 31 },
  ],
  sentinels: [
    {
      id: 's-cistern',
      archetype: 'listener',
      hearing: 'all',
      patrol: [
        { x: 10, z: 3 },
        { x: 10, z: 10 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 's-nave',
      archetype: 'warden',
      hearing: 'mid',
      patrol: [
        { x: 26, z: 3 },
        { x: 26, z: 11 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 's-aqueduct',
      archetype: 'blind',
      hearing: 'low',
      patrol: [
        { x: 42, z: 8 },
        { x: 42, z: 16 },
      ],
      facing: { x: -1, z: 0 },
    },
    {
      id: 's-watchtower',
      archetype: 'hunter',
      hearing: 'high',
      patrol: [
        { x: 14, z: 20 },
        { x: 26, z: 20 },
      ],
      facing: { x: 1, z: 0 },
    },
    {
      id: 's-sanctum',
      archetype: 'warden',
      hearing: 'high',
      patrol: [
        { x: 43, z: 30 },
        { x: 43, z: 34 },
      ],
      facing: { x: -1, z: 0 },
    },
  ],
};

export const WORLD_LEVELS: LevelDefinition[] = [WORLD_CAUSEWAY, WORLD_CRYSTAL, WORLD_ABYSSAL];
