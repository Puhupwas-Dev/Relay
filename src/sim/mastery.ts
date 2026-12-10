export type AscentTier = 0 | 1 | 2 | 3;

export interface MasteryRankProfile {
  tier: AscentTier;
  title: string;
  enemyHearingBonus: number;
  parTurnTightening: number;
  shardMultiplier: number;
  badgeColor: string;
}

export const ASCENT_TIERS: Record<AscentTier, MasteryRankProfile> = {
  0: {
    tier: 0,
    title: 'First Survey',
    enemyHearingBonus: 0,
    parTurnTightening: 0,
    shardMultiplier: 1.0,
    badgeColor: '#6dd3ff',
  },
  1: {
    tier: 1,
    title: 'Resonant Ascent I',
    enemyHearingBonus: 1,
    parTurnTightening: 2,
    shardMultiplier: 1.25,
    badgeColor: '#3be8d0',
  },
  2: {
    tier: 2,
    title: 'Resonant Ascent II',
    enemyHearingBonus: 1,
    parTurnTightening: 4,
    shardMultiplier: 1.5,
    badgeColor: '#f4b350',
  },
  3: {
    tier: 3,
    title: 'Root-Sovereign Ascent III',
    enemyHearingBonus: 2,
    parTurnTightening: 6,
    shardMultiplier: 2.0,
    badgeColor: '#c084fc',
  },
};

export function computeMasteryScore(params: {
  clearedLevels: number;
  totalLevels: number;
  totalFragments: number;
  questsCompleted: number;
  ascentTier: AscentTier;
}): { score: number; completionRatio: number; rankLabel: string } {
  const completionRatio = params.totalLevels > 0 ? Number((params.clearedLevels / params.totalLevels).toFixed(3)) : 0;
  const score =
    params.clearedLevels * 150 +
    params.totalFragments * 45 +
    params.questsCompleted * 120 +
    params.ascentTier * 500;

  let rankLabel = 'Apprentice Listener';
  if (score >= 4000) rankLabel = 'Grand Acoustic Cartographer';
  else if (score >= 2200) rankLabel = 'Senior Mycelial Surveyor';
  else if (score >= 900) rankLabel = 'Chamber Wayfinder';

  return { score, completionRatio, rankLabel };
}
