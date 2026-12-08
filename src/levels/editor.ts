import type { LevelDefinition, SentinelArchetype, TileKind } from '../sim/types.ts';

export type EditorTool = 'floor' | 'wall' | 'moss' | 'crystal' | 'water' | 'fragile' | 'relic' | 'exit' | 'player' | 'relay' | 'sentinel' | 'warden' | 'blind' | 'hunter';

const SYMBOL: Partial<Record<TileKind, string>> = {
  floor: '.', wall: '#', moss: '~', crystal: '*', water: ',', fragile: '^', exit: 'E',
};
const WALKABLE = new Set(['.', '~', '*', ',', '^', 'E']);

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
    relics: [],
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
    relics: (level.relics ?? []).map((point) => ({ ...point })),
  };
  if (tool === 'relic') {
    if (!WALKABLE.has(row[x])) row[x] = '.';
    const exists = next.relics?.some((point) => point.x === x && point.z === z) ?? false;
    next.relics = exists
      ? (next.relics ?? []).filter((point) => point.x !== x || point.z !== z)
      : [...(next.relics ?? []), { x, z }];
  } else if (tool === 'player') {
    row[x] = WALKABLE.has(row[x]) ? row[x] : '.';
    next.playerStart = { x, z };
  } else if (tool === 'relay') {
    row[x] = WALKABLE.has(row[x]) ? row[x] : '.';
    next.relays = [{ id: 'custom-relay', x, z, accepts: 'mid', emits: 'high', links: [] }, ...next.relays.filter((relay) => relay.id !== 'custom-relay')];
  } else if (tool === 'sentinel' || tool === 'warden' || tool === 'blind' || tool === 'hunter') {
    row[x] = WALKABLE.has(row[x]) ? row[x] : '.';
    const archetype: SentinelArchetype = tool === 'sentinel' ? 'listener' : tool;
    const sentinel = { id: 'custom-sentinel', archetype, hearing: 'all' as const, patrol: [{ x, z }, { x: Math.min(level.width - 2, x + 1), z }], facing: { x: 1, z: 0 } };
    next.sentinels = [sentinel, ...next.sentinels.filter((item) => item.id !== 'custom-sentinel')];
  } else {
    row[x] = SYMBOL[tool] ?? '.';
  }
  rows[z] = row.join('').slice(0, level.width);
  return next;
}

export function validateDraftLevel(level: LevelDefinition): string[] {
  const errors: string[] = [];
  if (!level || typeof level !== 'object') return ['The puzzle data is invalid.'];
  if (typeof level.name !== 'string' || !level.name.trim()) errors.push('Give your chamber a name.');
  if (!Number.isInteger(level.width) || !Number.isInteger(level.height) || level.width < 3 || level.height < 3 || level.width > 32 || level.height > 32) {
    return [...errors, 'Grid dimensions must be between 3 and 32 tiles.'];
  }
  if (!Array.isArray(level.rows) || level.rows.length !== level.height || level.rows.some((row) => typeof row !== 'string' || row.length !== level.width)) {
    return [...errors, 'The grid dimensions do not match.'];
  }
  if (!Array.isArray(level.relays) || level.relays.length > 16 || !Array.isArray(level.sentinels) || level.sentinels.length > 8) {
    return [...errors, 'Puzzle entity limits were exceeded.'];
  }
  if (level.relics !== undefined && (!Array.isArray(level.relics) || level.relics.length > 16)) errors.push('A chamber can hold up to 16 resonance fragments.');
  const relics = Array.isArray(level.relics) ? level.relics : [];
  if (!Number.isFinite(level.parTurns) || level.parTurns < 1 || !Number.isFinite(level.noiseBudget) || level.noiseBudget < 0) errors.push('Turn par and noise budget must be valid non-negative numbers.');
  if (level.tideCycle !== undefined && (!Number.isInteger(level.tideCycle) || level.tideCycle < 4 || level.tideCycle > 120 || level.tideCycle % 4 !== 0)) errors.push('A tide cycle must be a multiple of four turns from 4 to 120.');
  if (level.rows.some((row) => [...row].some((cell) => !'#.~*,^E'.includes(cell)))) errors.push('The grid contains an unknown tile.');
  const exits = level.rows.flatMap((row) => [...row].filter((cell) => cell === 'E')).length;
  if (exits !== 1) errors.push('Place exactly one exit tile.');
  const tile = (x: number, z: number) => level.rows[z]?.[x] ?? ' ';
  if (!level.playerStart || !Number.isInteger(level.playerStart.x) || !Number.isInteger(level.playerStart.z) || !WALKABLE.has(tile(level.playerStart.x, level.playerStart.z))) errors.push('Place the player on a walkable tile.');
  if (level.relays.some((relay) => !WALKABLE.has(tile(relay.x, relay.z)))) errors.push('Every relay must be on a walkable tile.');
  if (level.sentinels.some((sentinel) => sentinel.patrol.some((point) => !WALKABLE.has(tile(point.x, point.z))))) errors.push('Every sentinel patrol point must be on a walkable tile.');
  if (relics.some((point) => !point || typeof point !== 'object' || !Number.isInteger(point.x) || !Number.isInteger(point.z) || !WALKABLE.has(tile(point.x, point.z)))) errors.push('Every fragment must rest on a walkable tile.');
  if (new Set(relics.filter((point) => point && typeof point === 'object').map((point) => `${point.x},${point.z}`)).size !== relics.length) errors.push('Each fragment needs a unique tile.');
  return errors;
}

export function encodePuzzleFragment(level: LevelDefinition): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ version: 1, level }));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `#puzzle=${btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')}`;
}

export function decodePuzzleFragment(hash: string): LevelDefinition | null {
  if (hash.length > 20_000) return null;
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
