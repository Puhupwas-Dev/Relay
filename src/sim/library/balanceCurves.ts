export interface CurveSample {
  levelIndex: number;
  parTurns: number;
  noiseBudget: number;
  sentinelCount: number;
  shardReward: number;
}

export function sampleLevelCurve(levelIndex: number, ascentTier = 0): CurveSample {
  const idx = Math.max(1, Math.floor(levelIndex));
  const tier = Math.max(0, Math.min(3, Math.floor(ascentTier)));
  const parTurns = Math.max(8, 12 + idx * 2 - tier * 2);
  const noiseBudget = Math.max(4, 8 + Math.floor(idx * 1.5) - tier);
  const sentinelCount = Math.min(6, 1 + Math.floor(idx / 3) + Math.floor(tier / 2));
  const shardReward = Math.round((15 + idx * 5) * (1 + tier * 0.25));

  return {
    levelIndex: idx,
    parTurns,
    noiseBudget,
    sentinelCount,
    shardReward,
  };
}

export function generateCampaignCurve(totalLevels: number, ascentTier = 0): CurveSample[] {
  const count = Math.max(1, Math.min(100, Math.floor(totalLevels)));
  return Array.from({ length: count }, (_, i) => sampleLevelCurve(i + 1, ascentTier));
}

export function computeStaminaRegen(currentStamina: number, maxStamina: number, crouched: boolean, moving: boolean): number {
  if (moving) return currentStamina;
  const regenRate = crouched ? 14 : 9;
  return Math.min(maxStamina, currentStamina + regenRate);
}
