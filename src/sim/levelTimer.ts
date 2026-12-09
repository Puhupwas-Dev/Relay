import type { LevelDefinition } from './types.ts';

const FIRST_LEVEL_SECONDS = 10 * 60;
const SECONDS_ADDED_PER_LEVEL = 60;
const MIN_CHAMBER_SECONDS = 180;
const MIN_WORLD_SECONDS = 720;

type TimedLevel = Pick<LevelDefinition, 'timeLimitSeconds' | 'isWorld' | 'width' | 'height' | 'parTurns'>;

function authoredOrEstimatedBudget(level: TimedLevel): number {
  const authored = level.timeLimitSeconds;
  if (Number.isFinite(authored) && authored !== undefined && authored > 0) {
    return Math.max(30, Math.round(authored));
  }

  if (level.isWorld) {
    const areaBudget = Math.ceil((level.width * level.height) / 3);
    const routeBudget = Math.ceil(level.parTurns * 20);
    return Math.max(MIN_WORLD_SECONDS, areaBudget, routeBudget);
  }

  return Math.max(MIN_CHAMBER_SECONDS, Math.ceil(level.parTurns * 12));
}

/** The opening stage gets ten minutes; each later stage gets at least one more minute. */
export function levelTimeLimitSeconds(level: TimedLevel, campaignIndex = 0, previousLimitSeconds = 0): number {
  if (campaignIndex <= 0) return FIRST_LEVEL_SECONDS;
  const progressiveBudget = FIRST_LEVEL_SECONDS + campaignIndex * SECONDS_ADDED_PER_LEVEL;
  return Math.max(
    progressiveBudget,
    previousLimitSeconds + SECONDS_ADDED_PER_LEVEL,
    authoredOrEstimatedBudget(level),
  );
}

/** Calculate sequentially so authored large stages cannot make a later stage shorter. */
export function campaignTimeLimitSeconds(levels: readonly TimedLevel[], campaignIndex: number): number {
  if (levels.length === 0) return FIRST_LEVEL_SECONDS;
  const targetIndex = Math.max(0, Math.min(levels.length - 1, Math.floor(campaignIndex)));
  let previousLimit = 0;
  for (let index = 0; index <= targetIndex; index++) {
    previousLimit = levelTimeLimitSeconds(levels[index], index, previousLimit);
  }
  return previousLimit;
}

export function formatTimeRemaining(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function timeIsCritical(milliseconds: number): boolean {
  return milliseconds > 0 && milliseconds <= 30_000;
}
