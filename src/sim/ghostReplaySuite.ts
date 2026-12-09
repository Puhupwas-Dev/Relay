import { createInitialState, stepGame } from './engine.ts';
import type { Band, GameState, LevelDefinition, PlayerAction } from './types.ts';

export interface GhostFrameSample {
  frameIndex: number;
  turn: number;
  x: number;
  z: number;
  crouched: boolean;
  band: Band;
  noiseSpent: number;
}

export interface RegressionTelemetryReport {
  levelId: string;
  solved: boolean;
  turnsUsed: number;
  averageDecibelExposure: number;
  pulseEfficiency: number;
  stepDurationMs: number;
}

function encodeUtf8Base64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function decodeUtf8Base64Url(value: string): string {
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeReplayToBase64Hash(levelId: string, actions: PlayerAction[]): string {
  const payload = JSON.stringify({ v: 1, levelId, actions });
  return encodeUtf8Base64Url(payload);
}

export function decodeReplayFromBase64Hash(encoded: string): { levelId: string; actions: PlayerAction[] } | null {
  try {
    const json = decodeUtf8Base64Url(encoded);
    const parsed = JSON.parse(json) as { levelId?: string; actions?: PlayerAction[] };
    if (typeof parsed.levelId !== 'string' || !Array.isArray(parsed.actions)) return null;
    return { levelId: parsed.levelId, actions: parsed.actions };
  } catch {
    return null;
  }
}

export function buildGhostPlaybackFrames(
  level: LevelDefinition,
  actions: PlayerAction[],
): GhostFrameSample[] {
  let state: GameState = createInitialState(level);
  const frames: GhostFrameSample[] = [
    {
      frameIndex: 0,
      turn: state.turn,
      x: state.player.x,
      z: state.player.z,
      crouched: state.playerCrouched,
      band: state.selectedBand,
      noiseSpent: state.noiseSpent,
    },
  ];

  actions.forEach((act, idx) => {
    state = stepGame(state, act);
    frames.push({
      frameIndex: idx + 1,
      turn: state.turn,
      x: state.player.x,
      z: state.player.z,
      crouched: state.playerCrouched,
      band: state.selectedBand,
      noiseSpent: state.noiseSpent,
    });
  });

  return frames;
}

export function scrubGhostFrame(frames: GhostFrameSample[], progressRatio: number): GhostFrameSample | null {
  if (frames.length === 0) return null;
  const clamped = Math.max(0, Math.min(1, progressRatio));
  const idx = Math.min(frames.length - 1, Math.floor(clamped * (frames.length - 1)));
  return frames[idx] ?? null;
}

export function runHeadlessPuzzleSolver(
  level: LevelDefinition,
  maxDepth = 40,
): { solved: boolean; actions: PlayerAction[]; visitedStates: number } {
  const start = createInitialState(level);
  const queue: { state: GameState; actions: PlayerAction[] }[] = [{ state: start, actions: [] }];
  const seen = new Set<string>([`${start.player.x},${start.player.z},${start.playerCrouched}`]);

  const candidateMoves: PlayerAction[] = [
    { type: 'move', dx: 1, dz: 0 },
    { type: 'move', dx: -1, dz: 0 },
    { type: 'move', dx: 0, dz: 1 },
    { type: 'move', dx: 0, dz: -1 },
    { type: 'crouch' },
  ];

  while (queue.length > 0 && seen.size < 2500) {
    const cur = queue.shift()!;
    if (cur.state.status === 'won') {
      return { solved: true, actions: cur.actions, visitedStates: seen.size };
    }
    if (cur.actions.length >= maxDepth || cur.state.status === 'caught') continue;

    for (const act of candidateMoves) {
      const next = stepGame(cur.state, act);
      if (next.status === 'caught') continue;
      const key = `${next.player.x},${next.player.z},${next.playerCrouched}`;
      if (!seen.has(key)) {
        seen.add(key);
        queue.push({ state: next, actions: [...cur.actions, act] });
      }
    }
  }

  return { solved: false, actions: [], visitedStates: seen.size };
}

export function evaluateRegressionTelemetry(
  level: LevelDefinition,
  actions: PlayerAction[],
): RegressionTelemetryReport {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let state = createInitialState(level);
  let pulseCount = 0;

  for (const act of actions) {
    if (act.type === 'pulse') pulseCount += 1;
    state = stepGame(state, act);
  }

  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const avgDb = state.turn > 0 ? Number(((state.noiseSpent / state.turn) * 45).toFixed(2)) : 0;
  const pulseEfficiency = pulseCount > 0 ? Number((state.activatedRelayIds.length / pulseCount).toFixed(3)) : 1;

  return {
    levelId: level.id,
    solved: state.status === 'won',
    turnsUsed: state.turn,
    averageDecibelExposure: avgDb,
    pulseEfficiency,
    stepDurationMs: Number(Math.max(0.01, t1 - t0).toFixed(3)),
  };
}
