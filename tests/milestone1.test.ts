import { describe, expect, it } from './vitest-shim.ts';
import { createInitialState, stepGame } from '../src/sim/engine.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import { WORLD_LEVELS } from '../src/levels/world-01.ts';
import {
  applyBeaconRecovery,
  applyFieldPatch,
  DIFFICULTY_PRESETS,
  summarizeSurvival,
} from '../src/sim/survival.ts';
import {
  consumeInventoryItem,
  createEmptyInventory,
  grantValidatedReward,
  purchaseShopItem,
  sanitizeInventory,
} from '../src/sim/inventory.ts';
import {
  computeShelterBonuses,
  createInitialShelterState,
  restAtShelter,
  sanitizeShelterState,
  upgradeShelter,
} from '../src/sim/shelter.ts';
import { decodeRelaySave, encodeRelaySave, parseDifficulty } from '../src/sim/save.ts';
import { campaignSummary } from '../src/sim/campaign.ts';

describe('Milestone 1: Survival, Shelter & Inventory Systems', () => {
  it('initializes health, stamina, and lives from difficulty presets and shelter bonuses', () => {
    const level = CHAMBERS[0];
    const explorer = createInitialState(level, { difficulty: 'explorer' });
    expect(explorer.maxHealth).toBe(DIFFICULTY_PRESETS.explorer.maxHealth);
    expect(explorer.maxStamina).toBe(DIFFICULTY_PRESETS.explorer.maxStamina);
    expect(explorer.maxLives).toBe(DIFFICULTY_PRESETS.explorer.maxLives);

    const ironrootBoosted = createInitialState(level, {
      difficulty: 'ironroot',
      bonusHealth: 1,
      bonusStamina: 2,
      bonusLives: 1,
      bonusDecoys: 1,
    });
    expect(ironrootBoosted.maxHealth).toBe(3);
    expect(ironrootBoosted.maxStamina).toBe(6);
    expect(ironrootBoosted.maxLives).toBe(3);
    expect(ironrootBoosted.maxDecoyCharges).toBe((level.decoyCharges ?? 2) + 1);
  });

  it('spends stamina on sprint moves and recovers stamina on calm steps, crouch, wait, and field patches', () => {
    const level = {
      ...CHAMBERS[0],
      width: 7,
      height: 5,
      rows: [
        '#######',
        '#.....#',
        '#.....#',
        '#.....#',
        '#######',
      ],
      playerStart: { x: 1, z: 2 },
      sentinels: [],
      relays: [],
      doors: [],
    };
    let state = createInitialState(level, { difficulty: 'surveyor' });
    expect(state.stamina).toBe(5);

    state = stepGame(state, { type: 'move', dx: 1, dz: 0, sprint: true }, level);
    expect(state.player).toEqual({ x: 3, z: 2 });
    expect(state.stamina).toBe(3);

    state = stepGame(state, { type: 'wait' }, level);
    expect(state.stamina).toBe(5);

    const injured = { ...state, health: 1, stamina: 1 };
    const patched = applyFieldPatch(injured);
    expect(patched.health).toBe(2);
    expect(patched.stamina).toBe(3);
    expect(summarizeSurvival(injured).conditionLabel).toBe('CRITICAL');
    expect(summarizeSurvival(patched).conditionLabel).toBe('STRAINED');
  });

  it('absorbs non-lethal sentinel hits before capture and restores vitals at beacons', () => {
    const level = {
      ...CHAMBERS[0],
      width: 6,
      height: 5,
      rows: [
        '######',
        '#....#',
        '#....#',
        '#....#',
        '######',
      ],
      playerStart: { x: 1, z: 2 },
      sentinels: [
        {
          id: 's1',
          patrol: [{ x: 3, z: 2 }],
          facing: { x: -1, z: 0 },
        },
      ],
      relays: [],
      doors: [],
    };
    let state = createInitialState(level, { difficulty: 'surveyor' });
    state = stepGame(state, { type: 'wait' }, level);
    expect(state.health).toBe(2);
    expect(state.status).toBe('playing');

    const recovered = applyBeaconRecovery({ ...state, health: 1, stamina: 0, status: 'caught' }, { x: 1, z: 2 });
    expect(recovered.status).toBe('playing');
    expect(recovered.health).toBe(recovered.maxHealth);
    expect(recovered.stamina).toBe(recovered.maxStamina);
    expect(recovered.playerCrouched).toBe(true);
  });

  it('prevents duplicate shard rewards and enforces purchase/consumption rules', () => {
    let inv = createEmptyInventory();
    const first = grantValidatedReward(inv, 'clear:chamber-01', 25);
    expect(first.granted).toBe(true);
    inv = first.inventory;
    expect(inv.shards).toBe(25);

    const dup = grantValidatedReward(inv, 'clear:chamber-01', 25);
    expect(dup.granted).toBe(false);
    expect(dup.inventory.shards).toBe(25);

    const bad = grantValidatedReward(inv, 'bad id!', 50);
    expect(bad.granted).toBe(false);

    const buy = purchaseShopItem(inv, 'field-patch', 1000);
    expect(buy.ok).toBe(true);
    inv = buy.inventory;
    expect(inv.shards).toBe(10);
    expect(inv.ownedItems['field-patch']).toBe(1);
    expect(inv.transactions).toHaveLength(1);

    const buyAgain = purchaseShopItem(inv, 'field-patch', 2000);
    expect(buyAgain.ok).toBe(false);

    const used = consumeInventoryItem(inv, 'field-patch');
    expect(used.consumed).toBe(true);
    expect(used.inventory.ownedItems['field-patch']).toBeUndefined();
  });

  it('supports Root-Haven shelter upgrades, resting, and bonus calculation', () => {
    let inv = grantValidatedReward(createEmptyInventory(), 'clear:world-01', 120).inventory;
    let shelter = createInitialShelterState();

    const up1 = upgradeShelter(shelter, inv, 'resonance-hearth');
    expect(up1.ok).toBe(true);
    shelter = up1.shelter;
    inv = up1.inventory;

    const up2 = upgradeShelter(shelter, inv, 'archive-lectern');
    expect(up2.ok).toBe(true);
    shelter = up2.shelter;
    inv = up2.inventory;

    const bonuses = computeShelterBonuses(shelter, inv);
    expect(bonuses.bonusHealth).toBe(1);
    expect(bonuses.clearShardBonus).toBe(5);

    const summary = campaignSummary(WORLD_LEVELS, {
      clears: {},
      grades: {},
      fragments: { [WORLD_LEVELS[0].id]: 2 },
      challenges: {},
      challengeTargets: {},
    });
    shelter = restAtShelter(shelter, summary, WORLD_LEVELS[0].id);
    expect(shelter.restCount).toBe(1);
    expect(shelter.storedRelicCount).toBe(2);
    expect(shelter.lastVisitedLevelId).toBe(WORLD_LEVELS[0].id);
  });

  it('migrates version 1 save backups to version 2 and validates tampered inventory/shelter payloads', () => {
    const v1Backup = JSON.stringify({
      version: 1,
      records: {
        'relay-campaign-v1': JSON.stringify({ 'chamber-01': 12, 'chamber-02': 18 }),
        'relay-fragment-records': JSON.stringify({ 'chamber-01': 2 }),
        'relay-muted': 'false',
      },
    });

    const migrated = decodeRelaySave(v1Backup);
    expect(migrated.version).toBe(2);
    expect(migrated.records['relay-difficulty']).toBe('surveyor');
    const migratedInv = sanitizeInventory(JSON.parse(migrated.records['relay-inventory-v2']!));
    expect(migratedInv.shards).toBe(20);
    expect(migratedInv.claimedRewardIds).toEqual(['clear:chamber-01', 'clear:chamber-02']);

    const migratedShelter = sanitizeShelterState(JSON.parse(migrated.records['relay-shelter-v2']!));
    expect(migratedShelter.storedRelicCount).toBe(2);

    const exported = encodeRelaySave(migrated.records);
    const reimported = decodeRelaySave(exported);
    expect(reimported.version).toBe(2);
    expect(parseDifficulty(reimported.records['relay-difficulty'] ?? null)).toBe('surveyor');
  });
});
