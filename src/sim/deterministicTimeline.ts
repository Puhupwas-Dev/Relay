import type { GameState, PlayerAction } from './types.ts';

export interface TimelineSnapshotEntry {
  stepIndex: number;
  turn: number;
  action: PlayerAction | null;
  playerPos: { x: number; z: number };
  noiseSpent: number;
  activeRelays: string[];
  stateHash: string;
}

export function computeStateFingerprint(state: GameState): string {
  const payload = [
    state.levelId,
    state.turn,
    state.status,
    state.player.x,
    state.player.z,
    state.playerCrouched ? 1 : 0,
    state.noiseSpent,
    state.activatedRelayIds.join(','),
    state.collectedRelics.length,
  ].join('|');

  let h = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `snap-${(h >>> 0).toString(16).padStart(8, '0')}`;
}

export class DeterministicTimelineStack {
  private entries: TimelineSnapshotEntry[] = [];
  private cursor = -1;

  public record(state: GameState, action: PlayerAction | null): TimelineSnapshotEntry {
    if (this.cursor < this.entries.length - 1) {
      this.entries = this.entries.slice(0, this.cursor + 1);
    }
    const entry: TimelineSnapshotEntry = {
      stepIndex: this.entries.length,
      turn: state.turn,
      action: action ? { ...action } : null,
      playerPos: { x: state.player.x, z: state.player.z },
      noiseSpent: state.noiseSpent,
      activeRelays: [...state.activeRelays],
      stateHash: computeStateFingerprint(state),
    };
    this.entries.push(entry);
    this.cursor = this.entries.length - 1;
    return entry;
  }

  public canUndo(): boolean {
    return this.cursor > 0;
  }

  public canRedo(): boolean {
    return this.cursor < this.entries.length - 1;
  }

  public undo(): TimelineSnapshotEntry | null {
    if (!this.canUndo()) return null;
    this.cursor -= 1;
    return this.entries[this.cursor] ?? null;
  }

  public redo(): TimelineSnapshotEntry | null {
    if (!this.canRedo()) return null;
    this.cursor += 1;
    return this.entries[this.cursor] ?? null;
  }

  public current(): TimelineSnapshotEntry | null {
    return this.entries[this.cursor] ?? null;
  }

  public size(): number {
    return this.entries.length;
  }
}
