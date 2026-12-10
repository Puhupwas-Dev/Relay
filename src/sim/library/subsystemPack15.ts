import type { Band, GridPos, RelayNode, SentinelState, TileKind } from '../types.ts';

export interface Pack15MetricRow {
  index: number;
  x: number;
  z: number;
  band: Band;
  tile: TileKind;
  weight: number;
  resonanceScore: number;
  stealthRating: number;
  latencyMs: number;
}

export interface Pack15Summary {
  packId: string;
  sampleCount: number;
  averageWeight: number;
  peakResonance: number;
  stealthCoverage: number;
}

const PACK_15_BANDS: Band[] = ['low', 'mid', 'high'];
const PACK_15_TILES: TileKind[] = ['floor', 'moss', 'crystal', 'water', 'fragile', 'exit'];

export function evaluatePack15Slot01(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 1) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 1) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[1];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 1 * 0.35).toFixed(2));
  return { index: 1, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot02(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 2) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 2) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[2];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 2 * 0.35).toFixed(2));
  return { index: 2, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot03(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 3) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 3) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[3];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 3 * 0.35).toFixed(2));
  return { index: 3, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot04(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 4) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 4) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[4];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 4 * 0.35).toFixed(2));
  return { index: 4, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot05(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 5) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 5) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[5];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 5 * 0.35).toFixed(2));
  return { index: 5, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot06(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 6) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 6) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[0];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 6 * 0.35).toFixed(2));
  return { index: 6, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot07(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 7) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 7) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[1];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 7 * 0.35).toFixed(2));
  return { index: 7, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot08(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 8) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 8) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[2];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 8 * 0.35).toFixed(2));
  return { index: 8, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot09(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 9) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 9) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[3];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 9 * 0.35).toFixed(2));
  return { index: 9, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot10(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 10) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 10) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[4];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 10 * 0.35).toFixed(2));
  return { index: 10, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot11(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 11) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 11) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[5];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 11 * 0.35).toFixed(2));
  return { index: 11, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot12(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 12) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 12) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[0];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 12 * 0.35).toFixed(2));
  return { index: 12, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot13(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 13) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 13) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[1];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 13 * 0.35).toFixed(2));
  return { index: 13, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot14(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 14) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 14) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[2];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 14 * 0.35).toFixed(2));
  return { index: 14, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot15(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 15) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 15) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[3];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 15 * 0.35).toFixed(2));
  return { index: 15, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot16(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 16) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 16) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[4];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 16 * 0.35).toFixed(2));
  return { index: 16, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot17(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 17) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 17) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[5];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 17 * 0.35).toFixed(2));
  return { index: 17, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot18(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 18) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 18) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[0];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 18 * 0.35).toFixed(2));
  return { index: 18, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot19(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 19) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 19) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[1];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 19 * 0.35).toFixed(2));
  return { index: 19, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot20(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 20) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 20) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[2];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 20 * 0.35).toFixed(2));
  return { index: 20, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot21(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 21) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 21) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[3];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 21 * 0.35).toFixed(2));
  return { index: 21, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot22(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 22) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 22) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[4];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 22 * 0.35).toFixed(2));
  return { index: 22, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot23(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 23) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 23) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[5];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 23 * 0.35).toFixed(2));
  return { index: 23, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot24(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 24) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 24) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[0];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 24 * 0.35).toFixed(2));
  return { index: 24, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot25(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 25) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 25) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[1];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 25 * 0.35).toFixed(2));
  return { index: 25, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot26(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 26) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 26) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[2];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 26 * 0.35).toFixed(2));
  return { index: 26, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot27(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 27) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 27) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[3];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 27 * 0.35).toFixed(2));
  return { index: 27, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot28(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 28) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 28) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[4];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 28 * 0.35).toFixed(2));
  return { index: 28, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot29(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 29) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 29) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[5];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 29 * 0.35).toFixed(2));
  return { index: 29, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot30(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 30) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 30) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[0];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 30 * 0.35).toFixed(2));
  return { index: 30, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot31(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 31) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 31) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[1];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 31 * 0.35).toFixed(2));
  return { index: 31, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot32(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 32) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 32) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[2];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 32 * 0.35).toFixed(2));
  return { index: 32, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot33(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 33) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 33) % 9) - 4;
  const band = PACK_15_BANDS[0];
  const tile = PACK_15_TILES[3];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 33 * 0.35).toFixed(2));
  return { index: 33, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot34(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 34) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 34) % 9) - 4;
  const band = PACK_15_BANDS[1];
  const tile = PACK_15_TILES[4];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 34 * 0.35).toFixed(2));
  return { index: 34, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function evaluatePack15Slot35(origin: GridPos, step: number): Pack15MetricRow {
  const safeStep = Math.max(0, Math.floor(step));
  const x = origin.x + ((safeStep + 35) % 9) - 4;
  const z = origin.z + ((safeStep * 3 + 35) % 9) - 4;
  const band = PACK_15_BANDS[2];
  const tile = PACK_15_TILES[5];
  const dist = Math.hypot(x - origin.x, z - origin.z);
  const weight = Number(((1 + (safeStep % 7) * 0.12) / (1 + dist * 0.15)).toFixed(4));
  const resonanceScore = Number(((band === 'high' ? 1.3 : band === 'mid' ? 1.05 : 0.88) * weight * 100).toFixed(2));
  const stealthRating = tile === 'moss' ? 0.92 : tile === 'crystal' ? 0.25 : 0.65;
  const latencyMs = Number((dist * 4.2 + 35 * 0.35).toFixed(2));
  return { index: 35, x, z, band, tile, weight, resonanceScore, stealthRating, latencyMs };
}

export function summarizePack15Telemetry(
  origin: GridPos,
  relays: RelayNode[],
  sentinels: SentinelState[],
): Pack15Summary {
  const rows: Pack15MetricRow[] = [];
  for (let i = 1; i <= 35; i++) {
    const fnMap: Record<number, (o: GridPos, s: number) => Pack15MetricRow> = {
      1: evaluatePack15Slot01,
      2: evaluatePack15Slot02,
      3: evaluatePack15Slot03,
      4: evaluatePack15Slot04,
      5: evaluatePack15Slot05,
      6: evaluatePack15Slot06,
      7: evaluatePack15Slot07,
      8: evaluatePack15Slot08,
      9: evaluatePack15Slot09,
      10: evaluatePack15Slot10,
      11: evaluatePack15Slot11,
      12: evaluatePack15Slot12,
      13: evaluatePack15Slot13,
      14: evaluatePack15Slot14,
      15: evaluatePack15Slot15,
      16: evaluatePack15Slot16,
      17: evaluatePack15Slot17,
      18: evaluatePack15Slot18,
      19: evaluatePack15Slot19,
      20: evaluatePack15Slot20,
      21: evaluatePack15Slot21,
      22: evaluatePack15Slot22,
      23: evaluatePack15Slot23,
      24: evaluatePack15Slot24,
      25: evaluatePack15Slot25,
      26: evaluatePack15Slot26,
      27: evaluatePack15Slot27,
      28: evaluatePack15Slot28,
      29: evaluatePack15Slot29,
      30: evaluatePack15Slot30,
      31: evaluatePack15Slot31,
      32: evaluatePack15Slot32,
      33: evaluatePack15Slot33,
      34: evaluatePack15Slot34,
      35: evaluatePack15Slot35,
    };
    const fn = fnMap[i];
    if (fn) rows.push(fn(origin, relays.length + sentinels.length));
  }
  const totalWeight = rows.reduce((acc, r) => acc + r.weight, 0);
  const peakResonance = rows.reduce((acc, r) => Math.max(acc, r.resonanceScore), 0);
  const stealthAvg = rows.reduce((acc, r) => acc + r.stealthRating, 0) / Math.max(1, rows.length);
  return {
    packId: 'subsystem-pack-15',
    sampleCount: rows.length,
    averageWeight: Number((totalWeight / Math.max(1, rows.length)).toFixed(4)),
    peakResonance: Number(peakResonance.toFixed(2)),
    stealthCoverage: Number(stealthAvg.toFixed(3)),
  };
}
