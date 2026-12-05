import type { LevelDefinition } from '../sim/types.ts';

export const CHAMBERS: LevelDefinition[] = [
  {
    id: 'chamber-01',
    name: '01 · First Echo',
    parTurns: 11,
    width: 11,
    height: 8,
    rows: [
      '###########',
      '#..~...#..#',
      '#..#...#..#',
      '#..#......E',
      '#..#...#..#',
      '#......#..#',
      '#..~......#',
      '###########',
    ],
    playerStart: { x: 1, z: 5 },
    relays: [
      { id: 'r1', x: 2, z: 6, accepts: 'mid', emits: 'high', links: ['r2'] },
      { id: 'r2', x: 8, z: 6, accepts: 'high', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        patrol: [
          { x: 9, z: 3 },
          { x: 9, z: 2 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  },
  {
    id: 'chamber-02',
    name: '02 · Split Mycelium',
    parTurns: 14,
    width: 12,
    height: 9,
    rows: [
      '############',
      '#...#......#',
      '#...#..##..#',
      '#.~....##..E',
      '#...#......#',
      '###.#..#...#',
      '#...~..#...#',
      '#......#...#',
      '############',
    ],
    playerStart: { x: 1, z: 6 },
    relays: [
      { id: 'r1', x: 3, z: 6, accepts: 'low', emits: 'mid', links: ['r2'] },
      { id: 'r2', x: 5, z: 1, accepts: 'mid', emits: 'high', links: ['r3'] },
      { id: 'r3', x: 9, z: 1, accepts: 'high', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        patrol: [
          { x: 10, z: 3 },
          { x: 10, z: 4 },
        ],
        facing: { x: -1, z: 0 },
      },
      {
        id: 's2',
        patrol: [
          { x: 6, z: 4 },
          { x: 6, z: 3 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  },
  {
    id: 'chamber-03',
    name: '03 · Damp Gallery',
    parTurns: 16,
    width: 13,
    height: 9,
    rows: [
      '#############',
      '#..~..#.....#',
      '#..#..#..#..#',
      '#..#.....#..E',
      '#..####..#..#',
      '#..~.....#..#',
      '#..#..~.....#',
      '#.....#.....#',
      '#############',
    ],
    playerStart: { x: 1, z: 7 },
    relays: [
      { id: 'r1', x: 4, z: 5, accepts: 'high', emits: 'mid', links: ['r2'] },
      { id: 'r2', x: 8, z: 1, accepts: 'mid', emits: 'high', links: ['r3'] },
      { id: 'r3', x: 11, z: 7, accepts: 'high', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        patrol: [
          { x: 11, z: 3 },
          { x: 11, z: 2 },
        ],
        facing: { x: -1, z: 0 },
      },
      {
        id: 's2',
        patrol: [
          { x: 7, z: 5 },
          { x: 8, z: 5 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  },
  {
    id: 'chamber-04',
    name: '04 · Corner Bounce',
    parTurns: 15,
    width: 13,
    height: 9,
    rows: [
      '#############',
      '#.....#.....#',
      '#.###.#.###.#',
      '#...~.....#.E',
      '###.#.###.#.#',
      '#...#.....#.#',
      '#.~.###.#...#',
      '#.......#...#',
      '#############',
    ],
    playerStart: { x: 1, z: 7 },
    relays: [
      { id: 'r1', x: 5, z: 7, accepts: 'mid', emits: 'low', links: ['r2'] },
      { id: 'r2', x: 9, z: 5, accepts: 'low', emits: 'high', links: ['r3'] },
      { id: 'r3', x: 11, z: 7, accepts: 'high', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        patrol: [
          { x: 11, z: 3 },
          { x: 11, z: 4 },
        ],
        facing: { x: 0, z: 1 },
      },
      {
        id: 's2',
        patrol: [
          { x: 5, z: 3 },
          { x: 6, z: 3 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  },
  {
    id: 'chamber-05',
    name: '05 · Twin Vaults',
    parTurns: 18,
    width: 14,
    height: 9,
    rows: [
      '##############',
      '#...#....#...#',
      '#.#.#.##.#.#.#',
      '#.#...##...#.E',
      '#.~.###..#.#.#',
      '#...#....#...#',
      '#.###.##.###.#',
      '#.....~......#',
      '##############',
    ],
    playerStart: { x: 1, z: 7 },
    relays: [
      { id: 'r1', x: 6, z: 7, accepts: 'low', emits: 'mid', links: ['r2'] },
      { id: 'r2', x: 8, z: 5, accepts: 'mid', emits: 'high', links: ['r3'] },
      { id: 'r3', x: 12, z: 7, accepts: 'high', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        patrol: [
          { x: 12, z: 3 },
          { x: 12, z: 2 },
        ],
        facing: { x: -1, z: 0 },
      },
      {
        id: 's2',
        patrol: [
          { x: 8, z: 1 },
          { x: 7, z: 1 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  },
  {
    id: 'chamber-06',
    name: '06 · Deep Choir',
    parTurns: 20,
    width: 14,
    height: 10,
    rows: [
      '##############',
      '#..~...#.....#',
      '#..###.#.###.#',
      '#......#...#.E',
      '####.#.###.#.#',
      '#....#...~.#.#',
      '#.##.###.#.#.#',
      '#.~..#...#...#',
      '#......#.....#',
      '##############',
    ],
    playerStart: { x: 1, z: 8 },
    relays: [
      { id: 'r1', x: 4, z: 8, accepts: 'mid', emits: 'high', links: ['r2'] },
      { id: 'r2', x: 9, z: 5, accepts: 'high', emits: 'mid', links: ['r3'] },
      { id: 'r3', x: 12, z: 8, accepts: 'mid', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        patrol: [
          { x: 12, z: 3 },
          { x: 12, z: 4 },
        ],
        facing: { x: 0, z: 1 },
      },
      {
        id: 's2',
        patrol: [
          { x: 6, z: 5 },
          { x: 7, z: 5 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  },
];
