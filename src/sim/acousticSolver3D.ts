import type { Band, GridPos, TileKind } from './types.ts';

export interface AcousticWaveSample {
  x: number;
  y: number;
  z: number;
  band: Band;
  amplitude: number;
  phaseRad: number;
  diffractionGain: number;
  absorptionLoss: number;
  reflected: boolean;
}

export interface InterferenceMapCell {
  x: number;
  z: number;
  constructivePower: number;
  destructiveNulling: number;
  dominantBand: Band;
}

export function tileAbsorptionCoefficient(tile: TileKind, band: Band): number {
  const baseByTile: Record<TileKind, number> = {
    void: 0.96,
    wall: 0.88,
    moss: 0.76,
    fragile: 0.34,
    water: 0.22,
    floor: 0.16,
    crystal: 0.06,
    exit: 0.24,
  };
  const bandModifier = band === 'high' ? 1.15 : band === 'mid' ? 1.0 : 0.82;
  return Number(Math.min(0.99, (baseByTile[tile] ?? 0.2) * bandModifier).toFixed(3));
}

export function computeCornerDiffraction(
  origin: GridPos,
  target: GridPos,
  tiles: TileKind[][],
  band: Band,
): number {
  const minX = Math.min(origin.x, target.x);
  const maxX = Math.max(origin.x, target.x);
  const minZ = Math.min(origin.z, target.z);
  const maxZ = Math.max(origin.z, target.z);

  let occluders = 0;
  for (let z = minZ; z <= maxZ; z++) {
    for (let x = minX; x <= maxX; x++) {
      const t = tiles[z]?.[x];
      if (t === 'wall' || t === 'void') occluders += 1;
    }
  }
  if (occluders === 0) return 1.0;
  const wavelengthFactor = band === 'low' ? 0.84 : band === 'mid' ? 0.66 : 0.45;
  return Number(Math.max(0.1, wavelengthFactor / (1 + occluders * 0.28)).toFixed(3));
}

export function propagateAcousticWaveGrid(
  origin: GridPos,
  band: Band,
  tiles: TileKind[][],
  maxRadius = 7,
  initialAmplitude = 1.0,
): AcousticWaveSample[] {
  const samples: AcousticWaveSample[] = [];
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const wavelength = band === 'low' ? 3.2 : band === 'mid' ? 2.1 : 1.35;

  for (let dz = -maxRadius; dz <= maxRadius; dz++) {
    for (let dx = -maxRadius; dx <= maxRadius; dx++) {
      const dist = Math.hypot(dx, dz);
      if (dist > maxRadius) continue;
      const tx = origin.x + dx;
      const tz = origin.z + dz;
      if (tz < 0 || tz >= height || tx < 0 || tx >= width) continue;

      const tile = tiles[tz][tx];
      const absLoss = tileAbsorptionCoefficient(tile, band);
      const diffGain = computeCornerDiffraction(origin, { x: tx, z: tz }, tiles, band);
      const spreadDecay = 1 / (1 + dist * 0.32);
      const reflected = tile === 'crystal' || tile === 'wall';
      const reflectionBoost = tile === 'crystal' ? 1.2 : reflected ? 0.85 : 1.0;

      const amp = Number(
        Math.max(
          0,
          Math.min(1.5, initialAmplitude * spreadDecay * diffGain * (1 - absLoss * 0.65) * reflectionBoost),
        ).toFixed(4),
      );
      const phaseRad = Number((((dist / wavelength) * Math.PI * 2) % (Math.PI * 2)).toFixed(4));

      samples.push({
        x: tx,
        y: tile === 'crystal' ? 0.65 : 0.2,
        z: tz,
        band,
        amplitude: amp,
        phaseRad,
        diffractionGain: diffGain,
        absorptionLoss: absLoss,
        reflected,
      });
    }
  }

  return samples;
}

export function computeWaveInterferenceField(
  sources: { origin: GridPos; band: Band; amplitude: number }[],
  tiles: TileKind[][],
  radius = 6,
): InterferenceMapCell[] {
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const cells: InterferenceMapCell[] = [];

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      if (tiles[z]?.[x] === 'void') continue;
      let sumRe = 0;
      let sumIm = 0;
      let sumAbs = 0;
      let bestBand: Band = sources[0]?.band ?? 'mid';
      let bestAmp = -1;

      for (const src of sources) {
        const d = Math.hypot(x - src.origin.x, z - src.origin.z);
        if (d > radius) continue;
        const diff = computeCornerDiffraction(src.origin, { x, z }, tiles, src.band);
        const amp = (src.amplitude / (1 + d * 0.35)) * diff;
        const phase = d * (src.band === 'high' ? 1.9 : src.band === 'mid' ? 1.35 : 0.9);
        sumRe += amp * Math.cos(phase);
        sumIm += amp * Math.sin(phase);
        sumAbs += amp;
        if (amp > bestAmp) {
          bestAmp = amp;
          bestBand = src.band;
        }
      }

      const constructivePower = Number(Math.hypot(sumRe, sumIm).toFixed(4));
      const destructiveNulling = Number(Math.max(0, sumAbs - constructivePower).toFixed(4));
      cells.push({
        x,
        z,
        constructivePower,
        destructiveNulling,
        dominantBand: bestBand,
      });
    }
  }

  return cells;
}
