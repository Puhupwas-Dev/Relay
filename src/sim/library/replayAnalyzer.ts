import type { TurnAction } from '../types.ts';

export interface ReplayStats {
  totalActions: number;
  moveCount: number;
  sprintCount: number;
  pulseCount: number;
  tossCount: number;
  decoyCount: number;
  patchCount: number;
  estimatedNoiseTotal: number;
}

export interface ReplaySegment {
  startIndex: number;
  endIndex: number;
  dominantType: TurnAction['type'] | 'mixed';
  actionCount: number;
}

export function analyzeReplayActions(actions: TurnAction[]): ReplayStats {
  let moveCount = 0;
  let sprintCount = 0;
  let pulseCount = 0;
  let tossCount = 0;
  let decoyCount = 0;
  let patchCount = 0;
  let estimatedNoiseTotal = 0;

  for (const act of actions) {
    if (act.type === 'move') {
      moveCount += 1;
      if (Boolean(act.sprint)) {
        sprintCount += 1;
        estimatedNoiseTotal += 3;
      } else {
        estimatedNoiseTotal += 1;
      }
    } else if (act.type === 'pulse') {
      pulseCount += 1;
      estimatedNoiseTotal += act.band === 'high' ? 4 : act.band === 'mid' ? 2 : 1;
    } else if (act.type === 'toss') {
      tossCount += 1;
      estimatedNoiseTotal += 2;
    } else if (act.type === 'decoy') {
      decoyCount += 1;
      estimatedNoiseTotal += 2;
    } else if (act.type === 'use-patch') {
      patchCount += 1;
    }
  }

  return {
    totalActions: actions.length,
    moveCount,
    sprintCount,
    pulseCount,
    tossCount,
    decoyCount,
    patchCount,
    estimatedNoiseTotal,
  };
}

export function partitionReplaySegments(actions: TurnAction[], windowSize = 5): ReplaySegment[] {
  const step = Math.max(1, Math.floor(windowSize));
  const segments: ReplaySegment[] = [];

  for (let i = 0; i < actions.length; i += step) {
    const slice = actions.slice(i, i + step);
    const counts = new Map<TurnAction['type'], number>();
    for (const item of slice) {
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1);
    }
    let dominantType: ReplaySegment['dominantType'] = 'mixed';
    let topCount = 0;
    for (const [k, v] of counts.entries()) {
      if (v > topCount) {
        topCount = v;
        dominantType = k;
      }
    }
    if (counts.size > 1 && topCount === slice.length / 2) {
      dominantType = 'mixed';
    }
    segments.push({
      startIndex: i,
      endIndex: i + slice.length - 1,
      dominantType,
      actionCount: slice.length,
    });
  }

  return segments;
}
