import type { Band, GameState, GridPos, TileKind } from '../types.ts';

export interface EchoRaySample {
  x: number;
  z: number;
  band: Band;
  amplitude: number;
  delayMs: number;
  surface: TileKind;
  reflected: boolean;
}

export interface RoomAcousticProfile {
  chamberId: string;
  absorptionCoefficient: number;
  reverbDecaySeconds: number;
  resonantFrequencyHz: number;
  dominantSurface: TileKind;
}

export interface HarmonicNodeSpec {
  id: string;
  x: number;
  z: number;
  baseHz: number;
  qFactor: number;
  band: Band;
}

const BAND_BASE_HZ: Record<Band, number> = {
  low: 155,
  mid: 310,
  high: 560,
};

const SURFACE_ABSORPTION: Record<TileKind, number> = {
  wall: 0.9,
  floor: 0.18,
  moss: 0.72,
  crystal: 0.05,
  water: 0.24,
  fragile: 0.31,
  exit: 0.2,
  void: 0.95,
};

export function computeSurfaceAbsorption(tile: TileKind, crouched = false): number {
  const base = SURFACE_ABSORPTION[tile] ?? 0.2;
  return Number(Math.min(0.99, crouched ? base + 0.12 : base).toFixed(3));
}

export function synthesizeRoomProfile(state: GameState): RoomAcousticProfile {
  const counts: Record<TileKind, number> = {
  wall: 0,
    floor: 0,
    moss: 0,
    crystal: 0,
    water: 0,
    fragile: 0,
    exit: 0,
    void: 0,
  };
  let totalTiles = 0;
  let absorptionSum = 0;

  for (const row of state.tiles) {
    for (const tile of row) {
      counts[tile] = (counts[tile] ?? 0) + 1;
      absorptionSum += computeSurfaceAbsorption(tile, false);
      totalTiles += 1;
    }
  }

  let dominantSurface: TileKind = 'floor';
  let bestCount = -1;
  for (const [k, v] of Object.entries(counts) as [TileKind, number][]) {
    if (v > bestCount) {
      bestCount = v;
      dominantSurface = k;
    }
  }

  const avgAbsorption = totalTiles > 0 ? absorptionSum / totalTiles : 0.25;
  const reverbDecaySeconds = Number(Math.max(0.25, 2.4 * (1 - avgAbsorption * 0.75)).toFixed(2));
  const resonantFrequencyHz = Math.round(
    BAND_BASE_HZ[state.selectedBand] * (1 + (counts.crystal - counts.moss) * 0.004),
  );

  return {
    chamberId: state.levelId,
    absorptionCoefficient: Number(avgAbsorption.toFixed(3)),
    reverbDecaySeconds,
    resonantFrequencyHz: Math.max(90, Math.min(1200, resonantFrequencyHz)),
    dominantSurface,
  };
}

export function traceAcousticRays(
  origin: GridPos,
  band: Band,
  tiles: TileKind[][],
  maxRadius = 6,
): EchoRaySample[] {
  const samples: EchoRaySample[] = [];
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;

  for (let dz = -maxRadius; dz <= maxRadius; dz++) {
    for (let dx = -maxRadius; dx <= maxRadius; dx++) {
      const dist = Math.hypot(dx, dz);
      if (dist === 0 || dist > maxRadius) continue;
      const tx = origin.x + dx;
      const tz = origin.z + dz;
      if (tz < 0 || tz >= height || tx < 0 || tx >= width) continue;
      const surface = tiles[tz][tx];
      const abs = computeSurfaceAbsorption(surface, false);
      const amplitude = Number(Math.max(0, (1 - dist / (maxRadius + 1)) * (1 - abs * 0.65)).toFixed(3));
      if (amplitude <= 0.02) continue;
      const delayMs = Math.round((dist / 343) * 1000 * 18);
      samples.push({
        x: tx,
        z: tz,
        band,
        amplitude,
        delayMs,
        surface,
        reflected: surface === 'crystal',
      });
    }
  }

  return samples;
}

export function buildHarmonicLattice(state: GameState): HarmonicNodeSpec[] {
  return state.relays.map((relay, index) => {
    const baseHz = BAND_BASE_HZ[relay.emits] * (1 + (index % 3) * 0.06);
    const qFactor = 4.5 + relay.links.length * 1.75;
    return {
      id: relay.id,
      x: relay.x,
      z: relay.z,
      baseHz: Math.round(baseHz * 10) / 10,
      qFactor: Number(qFactor.toFixed(2)),
      band: relay.emits,
    };
  });
}

export function evaluateStandingWaveAttenuation(
  distanceTiles: number,
  band: Band,
  tidePhase: string,
): number {
  const bandFactor = band === 'low' ? 1.18 : band === 'mid' ? 1.0 : 0.88;
  const tideFactor = tidePhase === 'flooded' ? 1.15 : tidePhase === 'rising' ? 1.06 : 0.94;
  const raw = Math.exp(-distanceTiles * 0.19) * bandFactor * tideFactor;
  return Number(Math.max(0.01, Math.min(1, raw)).toFixed(3));
}
