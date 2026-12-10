import type { Band, GameState, TileKind } from '../types.ts';

export type WeatherConditionId =
  | 'clear-draft'
  | 'spore-drift'
  | 'crystal-hum'
  | 'subterranean-mist'
  | 'resonant-gale'
  | 'quiet-trough';

export interface WeatherForecastSlot {
  turnStart: number;
  turnEnd: number;
  condition: WeatherConditionId;
  bandBoost: Band;
  noiseMultiplier: number;
  visibilityFactor: number;
  slipRisk: number;
}

export interface WeatherImpactSummary {
  condition: WeatherConditionId;
  effectiveNoiseMultiplier: number;
  recommendedBand: Band;
  movementHazardScore: number;
  notes: string[];
}

const CONDITIONS: WeatherConditionId[] = [
  'clear-draft',
  'spore-drift',
  'crystal-hum',
  'subterranean-mist',
  'resonant-gale',
  'quiet-trough',
];

const BANDS: Band[] = ['low', 'mid', 'high'];

export function resolveWeatherAtTurn(turn: number, seedOffset = 0): WeatherConditionId {
  const safeTurn = Math.max(0, Math.floor(turn));
  const bucket = Math.floor((safeTurn + Math.abs(seedOffset)) / 3);
  const idx = Math.abs(bucket) % CONDITIONS.length;
  return CONDITIONS[idx];
}

export function buildWeatherForecast(
  currentTurn: number,
  horizonTurns = 18,
  seedOffset = 0,
): WeatherForecastSlot[] {
  const slots: WeatherForecastSlot[] = [];
  const span = Math.max(3, Math.min(60, Math.floor(horizonTurns)));
  let t = Math.max(0, Math.floor(currentTurn));
  const endTurn = t + span;

  while (t < endTurn) {
    const cond = resolveWeatherAtTurn(t, seedOffset);
    const nextTurn = Math.min(endTurn, (Math.floor(t / 3) + 1) * 3);
    const condIdx = CONDITIONS.indexOf(cond);
    const bandBoost = BANDS[condIdx % BANDS.length];

    let noiseMultiplier = 1.0;
    let visibilityFactor = 0.85;
    let slipRisk = 0.05;

    switch (cond) {
      case 'spore-drift':
        noiseMultiplier = 0.82;
        visibilityFactor = 0.62;
        slipRisk = 0.12;
        break;
      case 'crystal-hum':
        noiseMultiplier = 1.28;
        visibilityFactor = 0.95;
        slipRisk = 0.08;
        break;
      case 'subterranean-mist':
        noiseMultiplier = 0.9;
        visibilityFactor = 0.5;
        slipRisk = 0.18;
        break;
      case 'resonant-gale':
        noiseMultiplier = 1.35;
        visibilityFactor = 0.72;
        slipRisk = 0.22;
        break;
      case 'quiet-trough':
        noiseMultiplier = 0.75;
        visibilityFactor = 0.9;
        slipRisk = 0.03;
        break;
      default:
        noiseMultiplier = 1.0;
        visibilityFactor = 0.85;
        slipRisk = 0.05;
        break;
    }

    slots.push({
      turnStart: t,
      turnEnd: nextTurn,
      condition: cond,
      bandBoost,
      noiseMultiplier,
      visibilityFactor,
      slipRisk,
    });
    t = nextTurn;
  }

  return slots;
}

export function evaluateWeatherImpact(state: GameState, seedOffset = 0): WeatherImpactSummary {
  const forecast = buildWeatherForecast(state.turn, 6, seedOffset);
  const current = forecast[0] ?? {
    turnStart: state.turn,
    turnEnd: state.turn + 3,
    condition: 'clear-draft' as WeatherConditionId,
    bandBoost: 'mid' as Band,
    noiseMultiplier: 1.0,
    visibilityFactor: 0.85,
    slipRisk: 0.05,
  };

  const underTile: TileKind = state.tiles[state.player.z]?.[state.player.x] ?? 'floor';
  const tileSlipBoost = underTile === 'water' || underTile === 'fragile' ? 0.2 : 0;
  const movementHazardScore = Number(Math.min(1, current.slipRisk + tileSlipBoost).toFixed(3));
  const notes: string[] = [];

  if (current.noiseMultiplier < 0.9) {
    notes.push('Ambient air dampens acoustic carry across open chambers.');
  } else if (current.noiseMultiplier > 1.15) {
    notes.push('Harmonic turbulence amplifies pulse travel and sentinel detection.');
  } else {
    notes.push('Balanced atmospheric resonance across current sector.');
  }

  if (movementHazardScore > 0.25) {
    notes.push('Watch footing on wet or fragile stone during sprints.');
  }

  return {
    condition: current.condition,
    effectiveNoiseMultiplier: current.noiseMultiplier,
    recommendedBand: current.bandBoost,
    movementHazardScore,
    notes,
  };
}
