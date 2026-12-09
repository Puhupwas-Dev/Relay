import type { GridPos, TileKind } from '../sim/types.ts';

export interface CavernHeightCell {
  x: number;
  z: number;
  elevation: number;
  tile: TileKind;
  marchingMask: number;
}

export interface CarvedCavernGrid {
  seed: number;
  width: number;
  height: number;
  rows: string[];
  tiles: TileKind[][];
  heightfield: CavernHeightCell[][];
  startPos: GridPos;
  exitPos: GridPos;
}

function hashNoise2D(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function carveIsometricCavern(
  seed: number,
  width = 14,
  height = 10,
  requiredAnchors: GridPos[] = [],
): CarvedCavernGrid {
  const w = Math.max(8, Math.min(28, Math.floor(width)));
  const h = Math.max(7, Math.min(24, Math.floor(height)));

  // Initial cellular automata grid
  let solid: boolean[][] = Array.from({ length: h }, (_, z) =>
    Array.from({ length: w }, (__, x) => {
      if (x === 0 || z === 0 || x === w - 1 || z === h - 1) return true;
      return hashNoise2D(x, z, seed) < 0.36;
    }),
  );

  // Two cellular smoothing passes
  for (let pass = 0; pass < 2; pass++) {
    solid = solid.map((row, z) =>
      row.map((cell, x) => {
        if (x === 0 || z === 0 || x === w - 1 || z === h - 1) return true;
        let walls = 0;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dz === 0) continue;
            if (solid[z + dz]?.[x + dx]) walls += 1;
          }
        }
        return walls >= 5 ? true : walls <= 2 ? false : cell;
      }),
    );
  }

  const startPos: GridPos = { x: 1, z: 1 };
  const exitPos: GridPos = { x: w - 2, z: h - 2 };

  // Carve guaranteed path through start, all relay anchors, and exit
  const waypoints: GridPos[] = [startPos, ...requiredAnchors, exitPos];
  for (let i = 0; i + 1 < waypoints.length; i++) {
    let cx = Math.max(1, Math.min(w - 2, waypoints[i].x));
    let cz = Math.max(1, Math.min(h - 2, waypoints[i].z));
    const tx = Math.max(1, Math.min(w - 2, waypoints[i + 1].x));
    const tz = Math.max(1, Math.min(h - 2, waypoints[i + 1].z));

    solid[cz][cx] = false;
    while (cx !== tx || cz !== tz) {
      if (cx !== tx) cx += cx < tx ? 1 : -1;
      else if (cz !== tz) cz += cz < tz ? 1 : -1;
      solid[cz][cx] = false;
      if (cz + 1 < h - 1) solid[cz + 1][cx] = false;
    }
  }

  const tiles: TileKind[][] = Array.from({ length: h }, (_, z) =>
    Array.from({ length: w }, (__, x) => {
      if (x === exitPos.x && z === exitPos.z) return 'exit';
      if (x === startPos.x && z === startPos.z) return 'floor';
      if (solid[z][x]) return 'wall';
      const n = hashNoise2D(x * 3, z * 3, seed + 17);
      if (n < 0.16) return 'moss';
      if (n < 0.24) return 'crystal';
      if (n < 0.3) return 'water';
      return 'floor';
    }),
  );

  const heightfield: CavernHeightCell[][] = Array.from({ length: h }, (_, z) =>
    Array.from({ length: w }, (__, x) => {
      const tile = tiles[z][x];
      const elev = tile === 'wall' ? 2.2 : tile === 'water' ? -0.2 : Number((hashNoise2D(x, z, seed + 99) * 0.45).toFixed(3));
      const m0 = solid[z]?.[x] ? 1 : 0;
      const m1 = solid[z]?.[x + 1] ? 2 : 0;
      const m2 = solid[z + 1]?.[x + 1] ? 4 : 0;
      const m3 = solid[z + 1]?.[x] ? 8 : 0;
      return {
        x,
        z,
        elevation: elev,
        tile,
        marchingMask: m0 | m1 | m2 | m3,
      };
    }),
  );

  const tileToChar: Record<TileKind, string> = {
    void: ' ',
    floor: '.',
    wall: '#',
    moss: '~',
    crystal: '*',
    water: ',',
    fragile: '^',
    exit: 'E',
  };

  const rows = tiles.map((row) => row.map((t) => tileToChar[t]).join(''));

  return {
    seed,
    width: w,
    height: h,
    rows,
    tiles,
    heightfield,
    startPos,
    exitPos,
  };
}
