import { createEmptyInventory, sanitizeInventory, type PersistentInventoryState } from './inventory.ts';
import { createInitialShelterState, sanitizeShelterState, type ShelterState } from './shelter.ts';
import type { DifficultyPreset } from './survival.ts';

export const SAVE_KEYS = [
  'relay-campaign-v1',
  'relay-campaign-grades',
  'relay-fragment-records',
  'relay-challenge-records',
  'relay-view-settings',
  'relay-low-power',
  'relay-muted',
  'relay-volume',
  'relay-tutorial-seen',
  'relay-difficulty',
  'relay-inventory-v2',
  'relay-shelter-v2',
] as const;

export type SaveKey = typeof SAVE_KEYS[number];
export interface RelaySave { version: 2; records: Partial<Record<SaveKey, string>> }

const MAX_SAVE_BYTES = 180_000;
const objectRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const validId = (value: string) => /^[a-z0-9-]{1,80}$/u.test(value);

function validRecord(key: SaveKey, value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (key === 'relay-muted' || key === 'relay-tutorial-seen' || key === 'relay-low-power') return value === 'true' || value === 'false';
  if (key === 'relay-difficulty') return value === 'explorer' || value === 'surveyor' || value === 'ironroot';
  if (key === 'relay-volume') {
    const volume = Number(value);
    return Number.isFinite(volume) && volume >= 0 && volume <= 1;
  }
  let parsed: unknown;
  try { parsed = JSON.parse(value); } catch { return false; }
  if (!objectRecord(parsed)) return false;
  if (key === 'relay-inventory-v2') {
    const clean = sanitizeInventory(parsed);
    return typeof parsed.shards === 'number' && parsed.shards >= 0 && parsed.shards <= 99_999 && Array.isArray(clean.claimedRewardIds);
  }
  if (key === 'relay-shelter-v2') {
    const clean = sanitizeShelterState(parsed);
    return typeof clean.restCount === 'number' && clean.restCount >= 0;
  }
  if (Object.keys(parsed).length > 128) return false;
  if (key === 'relay-view-settings') {
    return typeof parsed.sensitivity === 'number' && parsed.sensitivity >= 0.4 && parsed.sensitivity <= 2.2
      && typeof parsed.distance === 'number' && parsed.distance >= 2.1 && parsed.distance <= 5.2;
  }
  return Object.entries(parsed).every(([id, entry]) => {
    if (!validId(id)) return false;
    if (key === 'relay-challenge-records') return Array.isArray(entry) && entry.length <= 32 && entry.every((item) => typeof item === 'string' && validId(item));
    if (key === 'relay-campaign-grades') return Number.isInteger(entry) && Number(entry) >= 1 && Number(entry) <= 3;
    if (key === 'relay-fragment-records') return Number.isInteger(entry) && Number(entry) >= 0 && Number(entry) <= 64;
    return Number.isInteger(entry) && Number(entry) >= 1 && Number(entry) <= 100_000;
  });
}

export function encodeRelaySave(values: Partial<Record<SaveKey, string | null>>): string {
  const records: Partial<Record<SaveKey, string>> = {};
  for (const key of SAVE_KEYS) {
    const value = values[key];
    if (value == null) continue;
    if (!validRecord(key, value)) throw new Error(`Cannot export invalid ${key} data.`);
    records[key] = value;
  }
  const raw = JSON.stringify({ version: 2, records });
  if (new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES) throw new Error('Save backup is too large.');
  return raw;
}

export function migrateSaveRecords(version: number, rawRecords: Record<string, unknown>): Partial<Record<SaveKey, string>> {
  const records = Object.create(null) as Partial<Record<SaveKey, string>>;
  for (const [key, value] of Object.entries(rawRecords)) {
    if (!(SAVE_KEYS as readonly string[]).includes(key) || typeof value !== 'string' || !validRecord(key as SaveKey, value)) {
      throw new Error(`Save backup contains invalid ${key} data.`);
    }
    records[key as SaveKey] = value;
  }

  if (version === 1) {
    if (!records['relay-difficulty']) {
      records['relay-difficulty'] = 'surveyor';
    }
    if (!records['relay-inventory-v2']) {
      const migratedInv: PersistentInventoryState = createEmptyInventory();
      if (records['relay-campaign-v1']) {
        const clears = JSON.parse(records['relay-campaign-v1']) as Record<string, number>;
        for (const chamberId of Object.keys(clears)) {
          migratedInv.claimedRewardIds.push(`clear:${chamberId}`);
          migratedInv.shards += 10;
        }
      }
      records['relay-inventory-v2'] = JSON.stringify(migratedInv);
    }
    if (!records['relay-shelter-v2']) {
      const migratedShelter: ShelterState = createInitialShelterState();
      if (records['relay-fragment-records']) {
        const frags = JSON.parse(records['relay-fragment-records']) as Record<string, number>;
        migratedShelter.storedRelicCount = Object.values(frags).reduce((sum, v) => sum + v, 0);
      }
      records['relay-shelter-v2'] = JSON.stringify(migratedShelter);
    }
  }

  return records;
}

export function decodeRelaySave(raw: string): RelaySave {
  if (new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES) throw new Error('Save backup is too large.');
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { throw new Error('Save backup is not valid JSON.'); }
  if (!objectRecord(payload) || (payload.version !== 1 && payload.version !== 2) || !objectRecord(payload.records)) {
    throw new Error('Unsupported or malformed save backup.');
  }
  const records = migrateSaveRecords(payload.version, payload.records);
  return { version: 2, records };
}

export function parseDifficulty(raw: string | null): DifficultyPreset {
  if (raw === 'explorer' || raw === 'surveyor' || raw === 'ironroot') return raw;
  return 'surveyor';
}
