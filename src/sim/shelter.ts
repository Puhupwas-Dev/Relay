import type { CampaignSummary } from './campaign.ts';
import type { PersistentInventoryState } from './inventory.ts';

export type ShelterUpgradeId = 'resonance-hearth' | 'archive-lectern' | 'supply-cache';

export interface ShelterUpgradeDefinition {
  id: ShelterUpgradeId;
  name: string;
  maxLevel: number;
  costs: number[];
  description: string;
  benefitSummary: string;
}

export interface ShelterState {
  upgrades: Record<ShelterUpgradeId, number>;
  restCount: number;
  storedRelicCount: number;
  pinnedClueIds: string[];
  lastVisitedLevelId: string | null;
}

export const SHELTER_UPGRADES: ShelterUpgradeDefinition[] = [
  {
    id: 'resonance-hearth',
    name: 'Resonance Hearth',
    maxLevel: 2,
    costs: [30, 60],
    description: 'A warm bioluminescent brazier that fortifies the surveyor before departure.',
    benefitSummary: 'Lv1: +1 Max Health · Lv2: +1 Starting Stamina',
  },
  {
    id: 'archive-lectern',
    name: 'Cartographer Lectern',
    maxLevel: 2,
    costs: [25, 50],
    description: 'Displays recovered archive fragments and increases shard yield from chamber clears.',
    benefitSummary: 'Lv1: +5 Shards per clear · Lv2: +10 Shards per clear',
  },
  {
    id: 'supply-cache',
    name: 'Subterranean Supply Cache',
    maxLevel: 2,
    costs: [35, 70],
    description: 'Stocks emergency field supplies and grants an extra checkpoint life.',
    benefitSummary: 'Lv1: +1 Starting Decoy · Lv2: +1 Max Life',
  },
];

export function createInitialShelterState(): ShelterState {
  return {
    upgrades: {
      'resonance-hearth': 0,
      'archive-lectern': 0,
      'supply-cache': 0,
    },
    restCount: 0,
    storedRelicCount: 0,
    pinnedClueIds: [],
    lastVisitedLevelId: null,
  };
}

export function sanitizeShelterState(raw: unknown): ShelterState {
  const base = createInitialShelterState();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.upgrades === 'object' && obj.upgrades !== null && !Array.isArray(obj.upgrades)) {
    for (const def of SHELTER_UPGRADES) {
      const val = (obj.upgrades as Record<string, unknown>)[def.id];
      if (typeof val === 'number' && Number.isInteger(val) && val >= 0) {
        base.upgrades[def.id] = Math.min(def.maxLevel, val);
      }
    }
  }

  if (typeof obj.restCount === 'number' && Number.isInteger(obj.restCount) && obj.restCount >= 0 && obj.restCount <= 100_000) {
    base.restCount = obj.restCount;
  }
  if (typeof obj.storedRelicCount === 'number' && Number.isInteger(obj.storedRelicCount) && obj.storedRelicCount >= 0 && obj.storedRelicCount <= 10_000) {
    base.storedRelicCount = obj.storedRelicCount;
  }
  if (Array.isArray(obj.pinnedClueIds)) {
    base.pinnedClueIds = obj.pinnedClueIds
      .filter((id): id is string => typeof id === 'string' && /^[a-z0-9-]{1,64}$/u.test(id))
      .slice(0, 24);
  }
  if (typeof obj.lastVisitedLevelId === 'string' && /^[a-z0-9-]{1,64}$/u.test(obj.lastVisitedLevelId)) {
    base.lastVisitedLevelId = obj.lastVisitedLevelId;
  }

  return base;
}

export function upgradeShelter(
  shelter: ShelterState,
  inventory: PersistentInventoryState,
  upgradeId: ShelterUpgradeId,
): { shelter: ShelterState; inventory: PersistentInventoryState; ok: boolean; message: string } {
  const def = SHELTER_UPGRADES.find((item) => item.id === upgradeId);
  if (!def) {
    return { shelter, inventory, ok: false, message: 'Unknown shelter upgrade.' };
  }
  const currentLevel = shelter.upgrades[upgradeId] ?? 0;
  if (currentLevel >= def.maxLevel) {
    return { shelter, inventory, ok: false, message: `${def.name} is already fully upgraded.` };
  }
  const cost = def.costs[currentLevel];
  if (inventory.shards < cost) {
    return { shelter, inventory, ok: false, message: `Need ${cost} Spore Shards for ${def.name} Lv${currentLevel + 1}.` };
  }

  return {
    ok: true,
    message: `Upgraded ${def.name} to Lv${currentLevel + 1}.`,
    shelter: {
      ...shelter,
      upgrades: {
        ...shelter.upgrades,
        [upgradeId]: currentLevel + 1,
      },
    },
    inventory: {
      ...inventory,
      shards: inventory.shards - cost,
    },
  };
}

export function restAtShelter(
  shelter: ShelterState,
  summary: CampaignSummary,
  lastLevelId: string | null,
): ShelterState {
  return {
    ...shelter,
    restCount: shelter.restCount + 1,
    storedRelicCount: summary.fragmentsFound,
    lastVisitedLevelId: lastLevelId ?? shelter.lastVisitedLevelId,
  };
}

export interface ShelterBonuses {
  bonusHealth: number;
  bonusStamina: number;
  bonusLives: number;
  bonusDecoys: number;
  clearShardBonus: number;
}

export function computeShelterBonuses(shelter: ShelterState, inventory: PersistentInventoryState): ShelterBonuses {
  const hearth = shelter.upgrades['resonance-hearth'] ?? 0;
  const lectern = shelter.upgrades['archive-lectern'] ?? 0;
  const cache = shelter.upgrades['supply-cache'] ?? 0;
  const coilOwned = (inventory.ownedItems['capacitor-coil'] ?? 0) > 0 ? 1 : 0;
  const decoyPacks = inventory.ownedItems['echo-decoy-pack'] ?? 0;

  return {
    bonusHealth: hearth >= 1 ? 1 : 0,
    bonusStamina: (hearth >= 2 ? 1 : 0) + coilOwned,
    bonusLives: cache >= 2 ? 1 : 0,
    bonusDecoys: (cache >= 1 ? 1 : 0) + decoyPacks,
    clearShardBonus: lectern * 5,
  };
}
