import type { Band, LevelDefinition } from '../sim/types.ts';

const BAND_ROTATION: Band[] = ['low', 'mid', 'high'];

function buildChamberRows(width: number, height: number, seed: number): string[] {
  const rows: string[] = [];
  for (let z = 0; z < height; z++) {
    let line = '';
    for (let x = 0; x < width; x++) {
      if (x === 0 || z === 0 || x === width - 1 || z === height - 1) {
        line += '#';
      } else if (x === 1 && z === 1) {
        line += '.';
      } else if (x === width - 2 && z === height - 2) {
        line += 'E';
      } else if ((x + z + seed) % 7 === 0) {
        line += '~';
      } else if ((x * 3 + z + seed) % 11 === 0) {
        line += '*';
      } else if ((x + z * 2 + seed) % 13 === 0) {
        line += ',';
      } else if (x === Math.floor(width / 2) && z !== Math.floor(height / 2)) {
        line += '#';
      } else {
        line += '.';
      }
    }
    rows.push(line);
  }
  return rows;
}

export const HANDCRAFTED_CAMPAIGN_24: LevelDefinition[] = Array.from({ length: 24 }, (_, idx) => {
  const num = idx + 1;
  const width = 10 + (idx % 5);
  const height = 8 + (idx % 4);
  const accepts = BAND_ROTATION[idx % 3];
  const emits = BAND_ROTATION[(idx + 1) % 3];
  return {
    id: `campaign-scripted-${String(num).padStart(2, '0')}`,
    name: `Scripted Sector ${String(num).padStart(2, '0')}`,
    parTurns: 10 + idx * 2,
    noiseBudget: 9 + (idx % 6),
    width,
    height,
    rows: buildChamberRows(width, height, num),
    playerStart: { x: 1, z: 1 },
    relays: [
      { id: `sc-${num}-r1`, x: 2, z: 2, accepts, emits, links: [`sc-${num}-r2`] },
      { id: `sc-${num}-r2`, x: width - 3, z: 2, accepts: emits, emits: 'high', links: [] },
    ],
    relics: [{ x: 2, z: height - 2 }],
    sentinels: [
      {
        id: `sc-${num}-s1`,
        archetype: idx % 2 === 0 ? 'listener' : 'warden',
        hearing: accepts,
        patrol: [
          { x: width - 2, z: 2 },
          { x: width - 2, z: height - 3 },
        ],
        facing: { x: -1, z: 0 },
      },
    ],
  };
});
