import type { LevelDefinition } from './types.ts';

const MIN_CHAMBER_SECONDS = 180;
const MIN_WORLD_SECONDS = 720;

/** Give every level a playable real-time budget, with authored overrides available. */
export function levelTimeLimitSeconds(level: Pick<LevelDefinition, 'timeLimitSeconds' | 'isWorld' | 'width' | 'height' | 'parTurns'>): number {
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

export function formatTimeRemaining(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function timeIsCritical(milliseconds: number): boolean {
  return milliseconds > 0 && milliseconds <= 30_000;
}
