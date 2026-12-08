import type { GameState } from './types.ts';

export interface ClearGrade {
  stars: 1 | 2 | 3;
  label: 'Noisy clear' | 'Quiet clear' | 'Perfect clear';
  withinNoise: boolean;
  withinPar: boolean;
}

/** Grades an exit reached; the player can always finish even after spending too much noise. */
export function gradeClear(state: Pick<GameState, 'turn' | 'parTurns' | 'noiseSpent' | 'noiseBudget'>): ClearGrade {
  const withinNoise = state.noiseSpent <= state.noiseBudget;
  const withinPar = state.turn <= state.parTurns;
  const stars = withinNoise ? (withinPar ? 3 : 2) : 1;
  return {
    stars: stars as 1 | 2 | 3,
    label: stars === 3 ? 'Perfect clear' : stars === 2 ? 'Quiet clear' : 'Noisy clear',
    withinNoise,
    withinPar,
  };
}
