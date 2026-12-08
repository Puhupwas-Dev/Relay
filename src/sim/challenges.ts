import type { GameState } from './types.ts';

export interface ChallengeResult {
  id: string;
  title: string;
  description: string;
  met: boolean;
  progress: number;
  target: number;
  progressLabel: string;
}

/** Returns measurable campaign goals for the current chamber attempt. */
export function evaluateChallenges(state: GameState): ChallengeResult[] {
  const relayTarget = state.relays.length;
  const relicTarget = state.relics.length;
  const usedToss = state.actions.some((action) => action.type === 'toss');
  const usedWait = state.actions.some((action) => action.type === 'wait');
  const quiet = state.noiseSpent <= state.noiseBudget;
  const onPar = state.turn <= state.parTurns;
  const relayCount = new Set(state.activatedRelayIds).size;
  const relicCount = new Set(state.collectedRelics).size;

  return [
    {
      id: 'quiet-route',
      title: 'Quiet route',
      description: `Finish within the ${state.noiseBudget}-echo noise budget.`,
      met: quiet,
      progress: state.noiseSpent,
      target: state.noiseBudget,
      progressLabel: `${state.noiseSpent}/${state.noiseBudget} echoes`,
    },
    {
      id: 'on-the-beat',
      title: 'On the beat',
      description: `Reach the exit in ${state.parTurns} turns or fewer.`,
      met: onPar,
      progress: state.turn,
      target: state.parTurns,
      progressLabel: `${state.turn}/${state.parTurns} turns`,
    },
    {
      id: 'full-chorus',
      title: 'Full chorus',
      description: 'Activate every relay in the chamber at least once.',
      met: relayTarget > 0 && relayCount >= relayTarget,
      progress: relayCount,
      target: relayTarget,
      progressLabel: `${relayCount}/${relayTarget} relays`,
    },
    {
      id: 'field-archivist',
      title: 'Field archivist',
      description: 'Recover every resonance fragment in this chamber.',
      met: relicTarget > 0 && relicCount >= relicTarget,
      progress: relicCount,
      target: relicTarget,
      progressLabel: `${relicCount}/${relicTarget} fragments`,
    },
    {
      id: 'steady-hand',
      title: 'Steady hand',
      description: 'Clear the chamber without tossing an echo.',
      met: !usedToss,
      progress: usedToss ? 1 : 0,
      target: 1,
      progressLabel: usedToss ? 'Tossed an echo' : 'No tosses',
    },
    {
      id: 'no-hurry',
      title: 'No wasted turns',
      description: 'Clear the chamber without waiting in place.',
      met: !usedWait,
      progress: usedWait ? 1 : 0,
      target: 1,
      progressLabel: usedWait ? 'Waited in place' : 'No waits',
    },
  ];
}

export function earnedChallenges(state: GameState): string[] {
  if (state.status !== 'won') return [];
  return evaluateChallenges(state).filter((challenge) => challenge.met).map((challenge) => challenge.id);
}

export function availableChallengeCount(state: GameState): number {
  return evaluateChallenges(state).filter((challenge) =>
    (challenge.id !== 'full-chorus' || challenge.target > 0) &&
    (challenge.id !== 'field-archivist' || challenge.target > 0),
  ).length;
}
