import type { GameState } from '../types.ts';

export type EfficiencyGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface RunEfficiencySummary {
  levelId: string;
  turnsUsed: number;
  parTurns: number;
  turnDelta: number;
  noiseRatio: number;
  relicsCollected: number;
  grade: EfficiencyGrade;
  score: number;
}

export function computeRunEfficiency(state: GameState, parTurns: number): RunEfficiencySummary {
  const safePar = Math.max(1, parTurns);
  const turnDelta = state.turn - safePar;
  const noiseRatio = state.noiseBudget > 0 ? Number((state.noiseSpent / state.noiseBudget).toFixed(2)) : 1;
  const relicsCollected = state.collectedRelics.length;

  let score = 1000;
  if (turnDelta > 0) score -= turnDelta * 25;
  else score += Math.abs(turnDelta) * 15;
  if (noiseRatio > 1) score -= Math.round((noiseRatio - 1) * 300);
  else score += Math.round((1 - noiseRatio) * 150);
  score += relicsCollected * 120;
  score += state.longestRelayChain * 75;
  score = Math.max(0, score);

  let grade: EfficiencyGrade = 'C';
  if (score >= 1350 && noiseRatio <= 0.85) grade = 'S';
  else if (score >= 1100) grade = 'A';
  else if (score >= 850) grade = 'B';
  else if (score < 550) grade = 'D';

  return {
    levelId: state.levelId,
    turnsUsed: state.turn,
    parTurns: safePar,
    turnDelta,
    noiseRatio,
    relicsCollected,
    grade,
    score,
  };
}
