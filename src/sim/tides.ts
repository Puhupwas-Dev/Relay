export type TidePhase = 'still' | 'slack' | 'rising' | 'flood' | 'falling';

const PHASES: TidePhase[] = ['slack', 'rising', 'flood', 'falling'];

/** Divides a full tide cycle into four deterministic phases. */
export function tideAtTurn(cycleLength: number | null | undefined, turn: number): TidePhase {
  if (!cycleLength || !Number.isInteger(cycleLength) || cycleLength < 4 || cycleLength % 4 !== 0) return 'still';
  const phaseLength = cycleLength / 4;
  const phaseIndex = Math.floor(((turn % cycleLength) + cycleLength) % cycleLength / phaseLength);
  return PHASES[Math.min(PHASES.length - 1, phaseIndex)];
}

export function tideEchoBonus(phase: TidePhase): number {
  if (phase === 'slack') return -1;
  if (phase === 'rising' || phase === 'falling') return 1;
  if (phase === 'flood') return 2;
  return 0;
}
