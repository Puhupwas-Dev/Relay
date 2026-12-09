import type { Band, GameState, GridPos, SentinelState, TileKind } from '../types.ts';

export type AlertLevel = 'calm' | 'curious' | 'vigilant' | 'hostile';

export interface SentinelPerceptionReport {
  sentinelId: string;
  alertLevel: AlertLevel;
  distanceToPlayer: number;
  hearingThreshold: number;
  lineOfSightBlocked: boolean;
  recommendedAction: 'hold-patrol' | 'investigate-tile' | 'sweep-sector' | 'pursue-target';
}

export interface PatrolScheduleEntry {
  index: number;
  pos: GridPos;
  dwellTurns: number;
  watchBand: Band;
}

const HEARING_BASE: Record<NonNullable<SentinelState['hearing']>, number> = {
  low: 2.5,
  mid: 4.5,
  high: 7.0,
};

export function computeEffectiveHearingRadius(
  sentinel: SentinelState,
  underTile: TileKind,
  crouched: boolean,
): number {
  let radius = HEARING_BASE[(sentinel.hearing ?? 'mid')] ?? 4.5;
  if (underTile === 'crystal') radius += 2.2;
  if (underTile === 'water') radius += 1.1;
  if (underTile === 'moss') radius -= 1.4;
  if (crouched) radius -= 1.2;
  if ((sentinel.mode ?? 'patrol') === 'alert') radius += 1.5;
  return Number(Math.max(1.0, radius).toFixed(2));
}

export function isTileOccludingSight(tile: TileKind): boolean {
  return tile === 'void' || tile === 'moss';
}

export function hasLineOfSight(from: GridPos, to: GridPos, tiles: TileKind[][]): boolean {
  const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.z - from.z));
  if (steps <= 1) return true;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.round(from.x + (to.x - from.x) * t);
    const z = Math.round(from.z + (to.z - from.z) * t);
    const tile = tiles[z]?.[x];
    if (!tile || isTileOccludingSight(tile)) return false;
  }
  return true;
}

export function evaluateSentinelPerception(
  sentinel: SentinelState,
  state: GameState,
): SentinelPerceptionReport {
  const dist = Number(Math.hypot(sentinel.x - state.player.x, sentinel.z - state.player.z).toFixed(2));
  const playerTile = state.tiles[state.player.z]?.[state.player.x] ?? 'floor';
  const hearingThreshold = computeEffectiveHearingRadius(sentinel, playerTile, state.playerCrouched);
  const losClear = hasLineOfSight({ x: sentinel.x, z: sentinel.z }, state.player, state.tiles);
  const lineOfSightBlocked = !losClear;

  let alertLevel: AlertLevel = 'calm';
  let recommendedAction: SentinelPerceptionReport['recommendedAction'] = 'hold-patrol';

  if ((sentinel.mode ?? 'patrol') === 'alert' || (dist <= 2.2 && !lineOfSightBlocked)) {
    alertLevel = 'hostile';
    recommendedAction = 'pursue-target';
  } else if ((sentinel.mode ?? 'patrol') === 'investigate' || dist <= hearingThreshold) {
    alertLevel = dist <= hearingThreshold * 0.65 ? 'vigilant' : 'curious';
    recommendedAction = (sentinel.target ?? null) ? 'investigate-tile' : 'sweep-sector';
  }

  return {
    sentinelId: sentinel.id,
    alertLevel,
    distanceToPlayer: dist,
    hearingThreshold,
    lineOfSightBlocked,
    recommendedAction,
  };
}

export function buildPatrolSchedule(sentinel: SentinelState): PatrolScheduleEntry[] {
  const bands: Band[] = ['low', 'mid', 'high'];
  return (sentinel.patrol ?? []).map((pos: { x: number; z: number }, idx: number) => ({
    index: idx,
    pos: { x: pos.x, z: pos.z },
    dwellTurns: (sentinel.archetype ?? 'listener') === 'warden' ? 2 : 1,
    watchBand: bands[idx % bands.length],
  }));
}

export function rankSentinelsByProximity(sentinels: SentinelState[], origin: GridPos): SentinelState[] {
  return [...sentinels].sort(
    (a, b) => Math.hypot(a.x - origin.x, a.z - origin.z) - Math.hypot(b.x - origin.x, b.z - origin.z),
  );
}
