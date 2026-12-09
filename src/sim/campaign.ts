import type { LevelDefinition } from './types.ts';

export interface CampaignRecords {
  clears: Record<string, number>;
  grades: Record<string, number>;
  fragments: Record<string, number>;
  challenges: Record<string, string[]>;
  challengeTargets: Record<string, number>;
}

export interface CampaignStageRecord {
  id: string;
  name: string;
  cleared: boolean;
  stars: number;
  fragmentsFound: number;
  fragmentsTotal: number;
  medals: number;
  medalsTotal: number;
}

export interface CampaignSummary {
  stages: CampaignStageRecord[];
  cleared: number;
  totalStages: number;
  stars: number;
  maxStars: number;
  fragmentsFound: number;
  fragmentsTotal: number;
  medals: number;
  medalsTotal: number;
  completionPercent: number;
}

export function campaignSummary(levels: LevelDefinition[], records: CampaignRecords): CampaignSummary {
  const stages = levels.map((level) => ({
    id: level.id,
    name: level.name,
    cleared: Number.isFinite(records.clears[level.id]) && records.clears[level.id] > 0,
    stars: Number.isFinite(records.grades[level.id]) ? Math.max(0, Math.min(3, Math.floor(records.grades[level.id]))) : 0,
    fragmentsFound: Number.isFinite(records.fragments[level.id]) ? Math.max(0, Math.min(level.relics?.length ?? 0, Math.floor(records.fragments[level.id]))) : 0,
    fragmentsTotal: level.relics?.length ?? 0,
    medals: Array.isArray(records.challenges[level.id])
      ? new Set(records.challenges[level.id].filter((medal): medal is string => typeof medal === 'string')).size
      : 0,
    medalsTotal: Math.max(0, Math.floor(records.challengeTargets[level.id] ?? 0)),
  }));
  const totalStages = stages.length;
  const cleared = stages.filter((stage) => stage.cleared).length;
  return {
    stages,
    cleared,
    totalStages,
    stars: stages.reduce((sum, stage) => sum + stage.stars, 0),
    maxStars: totalStages * 3,
    fragmentsFound: stages.reduce((sum, stage) => sum + stage.fragmentsFound, 0),
    fragmentsTotal: stages.reduce((sum, stage) => sum + stage.fragmentsTotal, 0),
    medals: stages.reduce((sum, stage) => sum + Math.min(stage.medals, stage.medalsTotal), 0),
    medalsTotal: stages.reduce((sum, stage) => sum + stage.medalsTotal, 0),
    completionPercent: totalStages ? Math.round(cleared / totalStages * 100) : 0,
  };
}
