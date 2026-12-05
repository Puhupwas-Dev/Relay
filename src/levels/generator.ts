import type { Band, LevelDefinition } from '../sim/types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateChamber(seed: number, index: number): LevelDefinition {
  const rand = mulberry32(seed);
  const width = 13;
  const height = 9;
  const grid: string[][] = Array.from({ length: height }, (_, z) =>
    Array.from({ length: width }, (_, x) =>
      x === 0 || z === 0 || x === width - 1 || z === height - 1 ? '#' : '.',
    ),
  );

  for (let x = 3; x <= width - 4; x += 3) {
    const gapZ = 2 + Math.floor(rand() * (height - 4));
    for (let z = 1; z < height - 1; z++) {
      if (z === gapZ || z === gapZ + 1) continue;
      if (rand() > 0.22) grid[z][x] = '#';
    }
  }

  for (let i = 0; i < 6; i++) {
    const mx = 1 + Math.floor(rand() * (width - 3));
    const mz = 1 + Math.floor(rand() * (height - 2));
    if (grid[mz][mx] === '.') grid[mz][mx] = '~';
  }

  for (let i = 0; i < 3; i++) {
    const cx = 2 + Math.floor(rand() * (width - 4));
    const cz = 1 + Math.floor(rand() * (height - 2));
    if (grid[cz][cx] === '.') grid[cz][cx] = '*';
  }

  const exitZ = 2 + Math.floor(rand() * (height - 4));
  grid[height - 2][1] = '.';
  grid[exitZ][width - 2] = '.';
  grid[exitZ][width - 1] = 'E';

  const bands: Band[] = ['low', 'mid', 'high'];
  const b1 = bands[Math.floor(rand() * bands.length)];
  const b2 = bands[Math.floor(rand() * bands.length)];

  const r1 = { x: 2, z: height - 2 };
  const r2 = { x: 7, z: 1 };
  const r3 = { x: width - 2, z: height - 2 };
  grid[r1.z][r1.x] = '.';
  grid[r2.z][r2.x] = '.';
  grid[r3.z][r3.x] = '.';

  const s1Z = Math.max(1, exitZ - 1);
  grid[exitZ][width - 2] = '.';
  grid[s1Z][width - 2] = '.';

  return {
    id: `procedural-${seed}`,
    name: `${String(index).padStart(2, '0')} · Drift #${seed}`,
    parTurns: 15,
    noiseBudget: 14,
    width,
    height,
    rows: grid.map((r) => r.join('')),
    playerStart: { x: 1, z: height - 2 },
    relays: [
      {
        id: 'r1',
        x: r1.x,
        z: r1.z,
        accepts: b1,
        emits: b2,
        links: ['r2'],
        rewriteLinksTo: ['r3'],
      },
      { id: 'r2', x: r2.x, z: r2.z, accepts: b2, emits: 'high', links: ['r3'] },
      { id: 'r3', x: r3.x, z: r3.z, accepts: 'high', emits: 'high', links: [] },
    ],
    sentinels: [
      {
        id: 's1',
        hearing: 'all',
        patrol: [
          { x: width - 2, z: exitZ },
          { x: width - 2, z: s1Z },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  };
}

export function dailySeed(date = new Date()): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  return y * 10000 + m * 100 + d;
}
