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
  if (raw.length > 100_000) throw new Error('Replay is too large to load.');
  const parsed = JSON.parse(raw) as Partial<ReplayRecord>;
  if (!parsed || typeof parsed.levelId !== 'string' || !parsed.levelId || parsed.levelId.length > 128 || !Array.isArray(parsed.actions)) {
    throw new Error('Invalid replay format');
  }
  if (parsed.actions.length > 1_000 || !parsed.actions.every(isReplayAction)) {
    throw new Error('Replay actions are invalid or exceed the 1,000 action limit.');
  }
  return {
    levelId: parsed.levelId,
    actions: parsed.actions,
  };
}

function isReplayAction(value: unknown): value is PlayerAction {
  if (!value || typeof value !== 'object') return false;
  const action = value as Record<string, unknown>;
  const bands = ['low', 'mid', 'high'];
  if (action.type === 'wait') return true;
  if (action.type === 'crouch') return true;
  if (action.type === 'pulse') return bands.includes(String(action.band));
  if (action.type === 'move') {
    return Number.isInteger(action.dx) && Number.isInteger(action.dz) &&
      Math.abs(Number(action.dx)) + Math.abs(Number(action.dz)) === 1;
  }
  if (action.type === 'toss') {
    return Number.isInteger(action.x) && Number.isInteger(action.z) && bands.includes(String(action.band));
  }
  return false;
}

export class ReplayTimeline {
  private frame = 0;
  private currentState: GameState;
  readonly actions: PlayerAction[];
  readonly level: LevelDefinition;

  constructor(level: LevelDefinition, actions: PlayerAction[]) {
    this.level = level;
    this.actions = actions.map((action) => ({ ...action }));
    this.currentState = runReplay(level, []);
  }

  get index(): number {
    return this.frame;
  }

  get total(): number {
    return this.actions.length;
  }

  get state(): GameState {
    return this.currentState;
  }

  seek(index: number): GameState {
    const bounded = Number.isFinite(index)
      ? Math.max(0, Math.min(this.actions.length, Math.trunc(index)))
      : this.frame;
    this.currentState = runReplay(this.level, this.actions.slice(0, bounded));
    this.frame = bounded;
    return this.currentState;
  }

  step(delta: number): GameState {
    return this.seek(this.frame + delta);
  }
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
