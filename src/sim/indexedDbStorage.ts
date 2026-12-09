import type { LevelDefinition } from './types.ts';

export interface SerializedCampaignEnvelope {
  schemaVersion: number;
  savedAt: string;
  clearedLevelIds: string[];
  customLevels: LevelDefinition[];
}

const memoryFallbackStore = new Map<string, string>();

export function serializeCampaignState(
  clearedLevelIds: string[],
  customLevels: LevelDefinition[],
): string {
  const payload: SerializedCampaignEnvelope = {
    schemaVersion: 2,
    savedAt: new Date().toISOString(),
    clearedLevelIds: [...new Set(clearedLevelIds)],
    customLevels,
  };
  return JSON.stringify(payload);
}

export function deserializeCampaignState(raw: string): SerializedCampaignEnvelope | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SerializedCampaignEnvelope>;
    if (!Array.isArray(parsed.clearedLevelIds) || !Array.isArray(parsed.customLevels)) {
      return null;
    }
    return {
      schemaVersion: typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date(0).toISOString(),
      clearedLevelIds: parsed.clearedLevelIds.filter((x): x is string => typeof x === 'string'),
      customLevels: parsed.customLevels as LevelDefinition[],
    };
  } catch {
    return null;
  }
}

export async function writePersistentRecord(key: string, value: string): Promise<void> {
  memoryFallbackStore.set(key, value);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
  }
}

export async function readPersistentRecord(key: string): Promise<string | null> {
  if (typeof localStorage !== 'undefined') {
    try {
      const ls = localStorage.getItem(key);
      if (ls !== null) return ls;
    } catch {
      // Fall back to in-memory store
    }
  }
  return memoryFallbackStore.get(key) ?? null;
}
