export interface SaveSlotSnapshot {
  slotId: string;
  label: string;
  savedAtIso: string;
  levelId: string;
  turn: number;
  fragments: number;
  checksum: string;
}

export function computeSnapshotChecksum(payload: string): string {
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function createSaveSnapshot(params: {
  slotId: string;
  label: string;
  levelId: string;
  turn: number;
  fragments: number;
  savedAtIso?: string;
}): SaveSlotSnapshot {
  const savedAtIso = params.savedAtIso ?? new Date().toISOString();
  const canonical = `${params.slotId}|${params.levelId}|${params.turn}|${params.fragments}|${savedAtIso}`;
  return {
    slotId: params.slotId,
    label: params.label,
    savedAtIso,
    levelId: params.levelId,
    turn: params.turn,
    fragments: params.fragments,
    checksum: computeSnapshotChecksum(canonical),
  };
}

export function verifySaveSnapshot(snap: SaveSlotSnapshot): boolean {
  const canonical = `${snap.slotId}|${snap.levelId}|${snap.turn}|${snap.fragments}|${snap.savedAtIso}`;
  return computeSnapshotChecksum(canonical) === snap.checksum;
}

export function diffSnapshots(prev: SaveSlotSnapshot, next: SaveSlotSnapshot): {
  levelChanged: boolean;
  turnDelta: number;
  fragmentDelta: number;
} {
  return {
    levelChanged: prev.levelId !== next.levelId,
    turnDelta: next.turn - prev.turn,
    fragmentDelta: next.fragments - prev.fragments,
  };
}
