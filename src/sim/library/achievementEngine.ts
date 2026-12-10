export interface PlayerStatsSnapshot {
  turnsTotal: number;
  stealthTurns: number;
  relaysActivated: number;
  relicsCollected: number;
  chambersCleared: number;
  expeditionsCompleted: number;
  perfectRuns: number;
  shardsEarned: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  category: 'stealth' | 'acoustics' | 'exploration' | 'mastery';
  targetValue: number;
  metricKey: keyof PlayerStatsSnapshot;
  rewardShards: number;
}

export interface AchievementStatus {
  id: string;
  title: string;
  category: AchievementDefinition['category'];
  currentValue: number;
  targetValue: number;
  unlocked: boolean;
  progressPercent: number;
  rewardShards: number;
}

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    id: 'ach-whisper-walker',
    title: 'Whisper Walker',
    category: 'stealth',
    targetValue: 25,
    metricKey: 'stealthTurns',
    rewardShards: 15,
  },
  {
    id: 'ach-harmonic-conductor',
    title: 'Harmonic Conductor',
    category: 'acoustics',
    targetValue: 30,
    metricKey: 'relaysActivated',
    rewardShards: 25,
  },
  {
    id: 'ach-relic-seeker',
    title: 'Vault Relic Seeker',
    category: 'exploration',
    targetValue: 10,
    metricKey: 'relicsCollected',
    rewardShards: 30,
  },
  {
    id: 'ach-expedition-delver',
    title: 'Deep Delver',
    category: 'exploration',
    targetValue: 5,
    metricKey: 'expeditionsCompleted',
    rewardShards: 40,
  },
  {
    id: 'ach-flawless-echo',
    title: 'Flawless Echo',
    category: 'mastery',
    targetValue: 3,
    metricKey: 'perfectRuns',
    rewardShards: 50,
  },
];

export function evaluateAchievements(
  stats: PlayerStatsSnapshot,
  catalog: AchievementDefinition[] = ACHIEVEMENT_CATALOG,
): AchievementStatus[] {
  return catalog.map((def) => {
    const currentValue = Math.max(0, stats[def.metricKey] ?? 0);
    const unlocked = currentValue >= def.targetValue;
    const progressPercent = Math.min(100, Math.round((currentValue / Math.max(1, def.targetValue)) * 100));
    return {
      id: def.id,
      title: def.title,
      category: def.category,
      currentValue,
      targetValue: def.targetValue,
      unlocked,
      progressPercent,
      rewardShards: def.rewardShards,
    };
  });
}

export function computeUnlockedShardBonus(statuses: AchievementStatus[]): number {
  return statuses.reduce((acc, item) => (item.unlocked ? acc + item.rewardShards : acc), 0);
}
