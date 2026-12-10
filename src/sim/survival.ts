import type { GameState, GridPos } from './types.ts';

export type DifficultyPreset = 'explorer' | 'surveyor' | 'ironroot';

export interface DifficultyConfig {
  id: DifficultyPreset;
  label: string;
  description: string;
  maxHealth: number;
  maxStamina: number;
  maxLives: number;
  permanentLoss: boolean;
  staminaCostSprint: number;
  staminaRecoveryWait: number;
  staminaRecoveryStep: number;
}

export const DIFFICULTY_PRESETS: Record<DifficultyPreset, DifficultyConfig> = {
  explorer: {
    id: 'explorer',
    label: 'Explorer (Story)',
    description: 'Generous health and stamina with checkpoint restoration and no permanent run loss.',
    maxHealth: 4,
    maxStamina: 6,
    maxLives: 5,
    permanentLoss: false,
    staminaCostSprint: 1,
    staminaRecoveryWait: 3,
    staminaRecoveryStep: 1,
  },
  surveyor: {
    id: 'surveyor',
    label: 'Surveyor (Standard)',
    description: 'Balanced health, stamina, and lives; beacon checkpoints restore progress on capture.',
    maxHealth: 3,
    maxStamina: 5,
    maxLives: 3,
    permanentLoss: false,
    staminaCostSprint: 2,
    staminaRecoveryWait: 2,
    staminaRecoveryStep: 1,
  },
  ironroot: {
    id: 'ironroot',
    label: 'Ironroot (Hardcore)',
    description: 'Tight stamina and scarce lives; losing all lives ends the expedition.',
    maxHealth: 2,
    maxStamina: 4,
    maxLives: 2,
    permanentLoss: true,
    staminaCostSprint: 2,
    staminaRecoveryWait: 2,
    staminaRecoveryStep: 1,
  },
};

export interface SurvivalStatusSummary {
  healthText: string;
  staminaText: string;
  livesText: string;
  conditionLabel: 'STEADY' | 'STRAINED' | 'CRITICAL' | 'DOWN';
  warningBanner: string | null;
}

export function getDifficultyConfig(preset?: DifficultyPreset): DifficultyConfig {
  return DIFFICULTY_PRESETS[preset ?? 'surveyor'] ?? DIFFICULTY_PRESETS.surveyor;
}

export function summarizeSurvival(state: GameState): SurvivalStatusSummary {
  const healthRatio = state.maxHealth > 0 ? state.health / state.maxHealth : 0;
  let conditionLabel: SurvivalStatusSummary['conditionLabel'] = 'STEADY';
  if (state.health <= 0 || state.status === 'caught') {
    conditionLabel = 'DOWN';
  } else if (state.health === 1 || healthRatio <= 0.34) {
    conditionLabel = 'CRITICAL';
  } else if (state.health < state.maxHealth || state.stamina <= 1) {
    conditionLabel = 'STRAINED';
  }

  let warningBanner: string | null = null;
  if (conditionLabel === 'CRITICAL') {
    warningBanner = 'CRITICAL INTEGRITY: 1 Hit remaining. Use a Beacon, Shelter Patch, or Crouch to recover safely.';
  } else if (state.stamina === 0) {
    warningBanner = 'WINDED: Stamina depleted. Wait (.) or walk calmly to recover sprint capacity.';
  }

  return {
    healthText: `${state.health}/${state.maxHealth} HP`,
    staminaText: `${state.stamina}/${state.maxStamina} STM`,
    livesText: `${state.lives}/${state.maxLives} LIVES`,
    conditionLabel,
    warningBanner,
  };
}

export function applyBeaconRecovery(state: GameState, checkpointPos: GridPos): GameState {
  return {
    ...state,
    status: 'playing',
    player: { ...checkpointPos },
    playerCrouched: true,
    health: state.maxHealth,
    stamina: state.maxStamina,
    lastEvents: [],
    activeRelays: [],
  };
}

export function applyFieldPatch(state: GameState): GameState {
  if (state.health >= state.maxHealth && state.stamina >= state.maxStamina) return state;
  return {
    ...state,
    health: Math.min(state.maxHealth, state.health + 1),
    stamina: Math.min(state.maxStamina, state.stamina + 2),
  };
}
