import { runReplay } from './engine.ts';
import type {
  GameState,
  LevelDefinition,
  PlayerAction,
  ReplayRecord,
} from './types.ts';

export function serializeReplay(record: ReplayRecord): string {
  return JSON.stringify(record);
}

export function parseReplay(raw: string): ReplayRecord {
  const parsed = JSON.parse(raw) as Partial<ReplayRecord>;
  if (!parsed || typeof parsed.levelId !== 'string' || !Array.isArray(parsed.actions)) {
    throw new Error('Invalid replay format');
  }
  return {
    levelId: parsed.levelId,
    actions: parsed.actions as PlayerAction[],
  };
}

export function verifyReplay(
  level: LevelDefinition,
  actions: PlayerAction[],
): { cleared: boolean; turns: number; finalState: GameState } {
  const finalState = runReplay(level, actions);
  return {
    cleared: finalState.status === 'won',
    turns: finalState.turn,
    finalState,
  };
}
