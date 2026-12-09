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
] as const;

export type SaveKey = typeof SAVE_KEYS[number];
export interface RelaySave { version: 1; records: Partial<Record<SaveKey, string>> }

const MAX_SAVE_BYTES = 100_000;
const objectRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const validId = (value: string) => /^[a-z0-9-]{1,80}$/u.test(value);

function validRecord(key: SaveKey, value: unknown): boolean {
  if (key === 'relay-muted' || key === 'relay-tutorial-seen' || key === 'relay-low-power') return value === 'true' || value === 'false';
  if (key === 'relay-volume') {
    const volume = Number(value);
    return Number.isFinite(volume) && volume >= 0 && volume <= 1;
  }
  let parsed: unknown;
  try { parsed = JSON.parse(value as string); } catch { return false; }
  if (!objectRecord(parsed) || Object.keys(parsed).length > 128) return false;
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
  const raw = JSON.stringify({ version: 1, records });
  if (new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES) throw new Error('Save backup is too large.');
  return raw;
}

export function decodeRelaySave(raw: string): RelaySave {
  if (new TextEncoder().encode(raw).byteLength > MAX_SAVE_BYTES) throw new Error('Save backup is too large.');
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { throw new Error('Save backup is not valid JSON.'); }
  if (!objectRecord(payload) || payload.version !== 1 || !objectRecord(payload.records)) throw new Error('Unsupported or malformed save backup.');
  const records = Object.create(null) as Partial<Record<SaveKey, string>>;
  for (const [key, value] of Object.entries(payload.records)) {
    if (!(SAVE_KEYS as readonly string[]).includes(key) || typeof value !== 'string' || !validRecord(key as SaveKey, value)) {
      throw new Error(`Save backup contains invalid ${key} data.`);
    }
    records[key as SaveKey] = value;
  }
  return { version: 1, records };
}
