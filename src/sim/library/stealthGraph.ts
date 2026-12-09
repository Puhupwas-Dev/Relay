import type { GameState, GridPos, SentinelState, TileKind } from '../types.ts';

export interface ThreatCell {
  x: number;
  z: number;
  threatScore: number;
  coverBonus: number;
  tile: TileKind;
}

export interface StealthRoutePlan {
  waypoints: GridPos[];
  totalRisk: number;
  estimatedTurns: number;
  recommendedCrouch: boolean;
}

export function computeTileCoverScore(tile: TileKind, crouched: boolean): number {
  let score = 0;
  if (tile === 'moss') score += 0.55;
  if (tile === 'water') score += 0.15;
  if (tile === 'fragile') score -= 0.25;
  if (tile === 'crystal') score -= 0.35;
  if (crouched) score += 0.25;
  return Number(Math.max(-0.5, Math.min(0.9, score)).toFixed(2));
}

export function computeSentinelThreat(pos: GridPos, sentinel: SentinelState, tile: TileKind): number {
  const dist = Math.hypot(pos.x - sentinel.x, pos.z - sentinel.z);
  if (dist > 8) return 0;
  const modeMultiplier = (sentinel.mode ?? 'patrol') === 'alert' ? 1.65 : (sentinel.mode ?? 'patrol') === 'investigate' ? 1.25 : 0.85;
  const coverReduction = tile === 'moss' ? 0.5 : 1.0;
  const raw = ((9 - dist) / 9) * modeMultiplier * coverReduction;
  return Number(Math.max(0, Math.min(1, raw)).toFixed(3));
}

export function buildThreatHeatmap(state: GameState): ThreatCell[] {
  const cells: ThreatCell[] = [];
  for (let z = 0; z < state.height; z++) {
    for (let x = 0; x < state.width; x++) {
      const tile = state.tiles[z]?.[x] ?? 'floor';
      if (tile === 'void') continue;
      let maxThreat = 0;
      for (const s of state.sentinels) {
        const t = computeSentinelThreat({ x, z }, { ...s, alertLevel: (s as { alertLevel?: number }).alertLevel ?? 0 }, tile);
        if (t > maxThreat) maxThreat = t;
      }
      cells.push({
        x,
        z,
        threatScore: maxThreat,
        coverBonus: computeTileCoverScore(tile, state.playerCrouched),
        tile,
      });
    }
  }
  return cells;
}

export function planSafestStealthStep(state: GameState): StealthRoutePlan {
  const candidates: GridPos[] = [
    { x: state.player.x + 1, z: state.player.z },
    { x: state.player.x - 1, z: state.player.z },
    { x: state.player.x, z: state.player.z + 1 },
    { x: state.player.x, z: state.player.z - 1 },
  ];

  let bestPos: GridPos = { ...state.player };
  let bestRisk = Number.POSITIVE_INFINITY;

  for (const cand of candidates) {
    if (cand.z < 0 || cand.z >= state.height || cand.x < 0 || cand.x >= state.width) continue;
    const tile = state.tiles[cand.z][cand.x];
    if (tile === 'void') continue;
    let risk = 0;
    for (const s of state.sentinels) {
      risk += computeSentinelThreat(cand, { ...s, alertLevel: (s as { alertLevel?: number }).alertLevel ?? 0 }, tile);
    }
    risk -= computeTileCoverScore(tile, true) * 0.4;
    if (risk < bestRisk) {
      bestRisk = risk;
      bestPos = cand;
    }
  }

  const exitDist = Math.abs(((state as { exitPos?: { x: number; z: number } }).exitPos ?? { x: 0, z: 0 }).x - bestPos.x) + Math.abs(((state as { exitPos?: { x: number; z: number } }).exitPos ?? { x: 0, z: 0 }).z - bestPos.z);
  return {
    waypoints: [{ ...state.player }, bestPos],
    totalRisk: Number(Math.max(0, bestRisk).toFixed(3)),
    estimatedTurns: Math.max(1, exitDist),
    recommendedCrouch: bestRisk > 0.25,
  };
}
