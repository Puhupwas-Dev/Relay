import type { LevelDefinition, TileKind } from '../sim/types.ts';

export type EditorTool = 'floor' | 'wall' | 'moss' | 'crystal' | 'water' | 'exit' | 'player' | 'relay' | 'sentinel';

const SYMBOL: Partial<Record<TileKind, string>> = {
  floor: '.', wall: '#', moss: '~', crystal: '*', water: ',', exit: 'E',
};
const WALKABLE = new Set(['.', '~', '*', ',', 'E']);

export function createDraftLevel(): LevelDefinition {
  return {
    id: 'custom-workshop', name: 'Mycelium Workshop', parTurns: 20, noiseBudget: 18,
    width: 11, height: 8,
    rows: [
      '###########', '#.........#', '#..#......#', '#..#......E',
      '#.........#', '#..#......#', '#.........#', '###########',
    ],
    playerStart: { x: 1, z: 6 },
    relays: [{ id: 'custom-relay', x: 4, z: 5, accepts: 'mid', emits: 'high', links: [] }],
    sentinels: [{ id: 'custom-sentinel', hearing: 'all', patrol: [{ x: 8, z: 2 }, { x: 8, z: 3 }], facing: { x: -1, z: 0 } }],
  };
}

export function editDraftCell(level: LevelDefinition, x: number, z: number, tool: EditorTool): LevelDefinition {
  if (x < 0 || x >= level.width || z < 0 || z >= level.height) return level;
  const rows = [...level.rows];
  if (tool === 'exit') {
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      rows[rowIndex] = rows[rowIndex].replace('E', '.');
    }
  }
  const row = [...rows[z]];
  const next: LevelDefinition = {
    ...level,
    rows,
    playerStart: { ...level.playerStart },
    relays: level.relays.map((relay) => ({ ...relay, links: [...relay.links] })),
    sentinels: level.sentinels.map((sentinel) => ({ ...sentinel, patrol: sentinel.patrol.map((point) => ({ ...point })) })),
  };
  if (tool === 'player') {
    row[x] = WALKABLE.has(row[x]) ? row[x] : '.';
    next.playerStart = { x, z };
  } else if (tool === 'relay') {
    row[x] = WALKABLE.has(row[x]) ? row[x] : '.';
    next.relays = [{ id: 'custom-relay', x, z, accepts: 'mid', emits: 'high', links: [] }, ...next.relays.filter((relay) => relay.id !== 'custom-relay')];
  } else if (tool === 'sentinel') {
    row[x] = WALKABLE.has(row[x]) ? row[x] : '.';
    const sentinel = { id: 'custom-sentinel', hearing: 'all' as const, patrol: [{ x, z }, { x: Math.min(level.width - 2, x + 1), z }], facing: { x: 1, z: 0 } };
    next.sentinels = [sentinel, ...next.sentinels.filter((item) => item.id !== 'custom-sentinel')];
  } else {
    row[x] = SYMBOL[tool] ?? '.';
  }
  rows[z] = row.join('').slice(0, level.width);
  return next;
}

export function validateDraftLevel(level: LevelDefinition): string[] {
  const errors: string[] = [];
  if (!level.name.trim()) errors.push('Give your chamber a name.');
  if (level.rows.length !== level.height || level.rows.some((row) => row.length !== level.width)) errors.push('The grid dimensions do not match.');
  const exits = level.rows.flatMap((row) => [...row].filter((cell) => cell === 'E')).length;
  if (exits !== 1) errors.push('Place exactly one exit tile.');
  const tile = (x: number, z: number) => level.rows[z]?.[x] ?? ' ';
  if (!WALKABLE.has(tile(level.playerStart.x, level.playerStart.z))) errors.push('Place the player on a walkable tile.');
  if (level.relays.some((relay) => !WALKABLE.has(tile(relay.x, relay.z)))) errors.push('Every relay must be on a walkable tile.');
  if (level.sentinels.some((sentinel) => sentinel.patrol.some((point) => !WALKABLE.has(tile(point.x, point.z))))) errors.push('Every sentinel patrol point must be on a walkable tile.');
  return errors;
}

export function encodePuzzleFragment(level: LevelDefinition): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ version: 1, level }));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `#puzzle=${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')}`;
}

export function decodePuzzleFragment(hash: string): LevelDefinition | null {
  const match = /^#puzzle=([A-Za-z0-9_-]+)$/u.exec(hash);
  if (!match) return null;
  try {
    const base64 = match[1].replaceAll('-', '+').replaceAll('_', '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as { version: number; level: LevelDefinition };
    if (payload.version !== 1 || validateDraftLevel(payload.level).length > 0) return null;
    return { ...payload.level, id: 'custom-workshop' };
  } catch {
    return null;
  }
}
