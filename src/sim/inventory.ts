export type InventoryCategory = 'tool' | 'consumable' | 'upgrade' | 'clue' | 'cosmetic';

export interface ShopItemDefinition {
  id: string;
  name: string;
  category: InventoryCategory;
  cost: number;
  maxOwned: number;
  description: string;
  effectSummary: string;
}

export interface PurchaseRecord {
  id: string;
  itemId: string;
  itemName: string;
  cost: number;
  turnOrTimestamp: number;
}

export interface PersistentInventoryState {
  shards: number;
  claimedRewardIds: string[];
  ownedItems: Record<string, number>;
  equippedCosmeticId: string;
  transactions: PurchaseRecord[];
}

export const SHOP_CATALOG: ShopItemDefinition[] = [
  {
    id: 'field-patch',
    name: 'Mycelial Field Patch',
    category: 'consumable',
    cost: 15,
    maxOwned: 5,
    description: 'Woven fungal bandage that restores +1 Health and +2 Stamina mid-expedition.',
    effectSummary: '+1 HP & +2 Stamina on use',
  },
  {
    id: 'echo-decoy-pack',
    name: 'Resonant Decoy Capsule',
    category: 'consumable',
    cost: 20,
    maxOwned: 4,
    description: 'Adds +1 extra Acoustic Decoy charge at the start of every chamber or world.',
    effectSummary: '+1 starting Decoy charge',
  },
  {
    id: 'moss-soles',
    name: 'Bryophyte Soft-Soles',
    category: 'upgrade',
    cost: 35,
    maxOwned: 1,
    description: 'Dampens sprint footsteps so sprinting emits low-range noise instead of mid-band.',
    effectSummary: 'Quieter sprint footfalls',
  },
  {
    id: 'capacitor-coil',
    name: 'Capacitor Stamina Coil',
    category: 'upgrade',
    cost: 40,
    maxOwned: 1,
    description: 'Increases maximum stamina capacity by +1 for longer sprints between cover.',
    effectSummary: '+1 Max Stamina',
  },
  {
    id: 'beacon-tuner',
    name: 'Harmonic Beacon Tuner',
    category: 'tool',
    cost: 45,
    maxOwned: 1,
    description: 'Attuning a Resonance Beacon also restores +1 Decoy charge.',
    effectSummary: 'Beacons recharge +1 Decoy',
  },
  {
    id: 'cloak-amber',
    name: 'Amber Surveyor Cloak',
    category: 'cosmetic',
    cost: 25,
    maxOwned: 1,
    description: 'Warm amber expedition mantle woven for deep-root survey teams.',
    effectSummary: 'Cosmetic cloak tint',
  },
  {
    id: 'cloak-cobalt',
    name: 'Cobalt Cistern Cloak',
    category: 'cosmetic',
    cost: 25,
    maxOwned: 1,
    description: 'Deep cobalt water-repellent mantle worn by aqueduct cartographers.',
    effectSummary: 'Cosmetic cloak tint',
  },
];

export const MAX_SHARDS = 99_999;
const REWARD_ID_PATTERN = /^[a-z0-9:_-]{3,96}$/u;

export function createEmptyInventory(): PersistentInventoryState {
  return {
    shards: 0,
    claimedRewardIds: [],
    ownedItems: {},
    equippedCosmeticId: 'cloak-default',
    transactions: [],
  };
}

export function sanitizeInventory(raw: unknown): PersistentInventoryState {
  const base = createEmptyInventory();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.shards === 'number' && Number.isInteger(obj.shards) && obj.shards >= 0 && obj.shards <= MAX_SHARDS) {
    base.shards = obj.shards;
  }

  if (Array.isArray(obj.claimedRewardIds)) {
    const seen = new Set<string>();
    for (const entry of obj.claimedRewardIds) {
      if (typeof entry === 'string' && REWARD_ID_PATTERN.test(entry) && !seen.has(entry) && seen.size < 2048) {
        seen.add(entry);
        base.claimedRewardIds.push(entry);
      }
    }
  }

  if (typeof obj.ownedItems === 'object' && obj.ownedItems !== null && !Array.isArray(obj.ownedItems)) {
    for (const item of SHOP_CATALOG) {
      const val = (obj.ownedItems as Record<string, unknown>)[item.id];
      if (typeof val === 'number' && Number.isInteger(val) && val > 0) {
        base.ownedItems[item.id] = Math.min(item.maxOwned, val);
      }
    }
  }

  if (typeof obj.equippedCosmeticId === 'string') {
    if (obj.equippedCosmeticId === 'cloak-default' || (base.ownedItems[obj.equippedCosmeticId] ?? 0) > 0) {
      base.equippedCosmeticId = obj.equippedCosmeticId;
    }
  }

  if (Array.isArray(obj.transactions)) {
    for (const tx of obj.transactions.slice(-50)) {
      if (
        typeof tx === 'object' &&
        tx !== null &&
        typeof (tx as PurchaseRecord).id === 'string' &&
        typeof (tx as PurchaseRecord).itemId === 'string' &&
        typeof (tx as PurchaseRecord).itemName === 'string' &&
        typeof (tx as PurchaseRecord).cost === 'number' &&
        (tx as PurchaseRecord).cost >= 0 &&
        typeof (tx as PurchaseRecord).turnOrTimestamp === 'number'
      ) {
        base.transactions.push({
          id: (tx as PurchaseRecord).id.slice(0, 64),
          itemId: (tx as PurchaseRecord).itemId.slice(0, 64),
          itemName: (tx as PurchaseRecord).itemName.slice(0, 80),
          cost: Math.floor((tx as PurchaseRecord).cost),
          turnOrTimestamp: Math.floor((tx as PurchaseRecord).turnOrTimestamp),
        });
      }
    }
  }

  return base;
}

export function grantValidatedReward(
  inventory: PersistentInventoryState,
  rewardId: string,
  amount: number,
): { inventory: PersistentInventoryState; granted: boolean; reason?: string } {
  if (!REWARD_ID_PATTERN.test(rewardId)) {
    return { inventory, granted: false, reason: 'Invalid reward identifier.' };
  }
  if (!Number.isInteger(amount) || amount <= 0 || amount > 500) {
    return { inventory, granted: false, reason: 'Invalid reward amount.' };
  }
  if (inventory.claimedRewardIds.includes(rewardId)) {
    return { inventory, granted: false, reason: 'Reward already claimed.' };
  }
  return {
    granted: true,
    inventory: {
      ...inventory,
      shards: Math.min(MAX_SHARDS, inventory.shards + amount),
      claimedRewardIds: [...inventory.claimedRewardIds, rewardId],
    },
  };
}

export function purchaseShopItem(
  inventory: PersistentInventoryState,
  itemId: string,
  timestamp = Date.now(),
): { inventory: PersistentInventoryState; ok: boolean; message: string } {
  const item = SHOP_CATALOG.find((entry) => entry.id === itemId);
  if (!item) {
    return { inventory, ok: false, message: 'Unknown workbench item.' };
  }
  const currentOwned = inventory.ownedItems[item.id] ?? 0;
  if (currentOwned >= item.maxOwned) {
    return { inventory, ok: false, message: `${item.name} is already at maximum capacity.` };
  }
  if (inventory.shards < item.cost) {
    return { inventory, ok: false, message: `Need ${item.cost} Spore Shards (have ${inventory.shards}).` };
  }

  const nextOwned = { ...inventory.ownedItems, [item.id]: currentOwned + 1 };
  const record: PurchaseRecord = {
    id: `tx-${timestamp}-${item.id}`,
    itemId: item.id,
    itemName: item.name,
    cost: item.cost,
    turnOrTimestamp: timestamp,
  };

  return {
    ok: true,
    message: `Acquired ${item.name} for ${item.cost} Spore Shards.`,
    inventory: {
      ...inventory,
      shards: inventory.shards - item.cost,
      ownedItems: nextOwned,
      equippedCosmeticId: item.category === 'cosmetic' ? item.id : inventory.equippedCosmeticId,
      transactions: [...inventory.transactions.slice(-49), record],
    },
  };
}

export function consumeInventoryItem(
  inventory: PersistentInventoryState,
  itemId: string,
): { inventory: PersistentInventoryState; consumed: boolean } {
  const count = inventory.ownedItems[itemId] ?? 0;
  if (count <= 0) return { inventory, consumed: false };
  const nextOwned = { ...inventory.ownedItems };
  if (count === 1) {
    delete nextOwned[itemId];
  } else {
    nextOwned[itemId] = count - 1;
  }
  return {
    consumed: true,
    inventory: {
      ...inventory,
      ownedItems: nextOwned,
    },
  };
}
