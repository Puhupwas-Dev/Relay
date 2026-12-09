import { SaveSnapshot } from './types.js';
export function migrateSnapshot(raw: Partial<SaveSnapshot> & { hp?: number }): SaveSnapshot {
  const health = typeof raw.health === 'number' ? raw.health : typeof raw.hp === 'number' ? raw.hp : 100;
  return { version: '1.2.0', district: raw.district ?? 'foundry', playerPos: raw.playerPos ?? { x: 0, y: 0, z: 0 }, health: Math.max(0, Math.min(100, health)), stamina: Math.max(0, Math.min(100, raw.stamina ?? 100)), credits: Math.max(0, raw.credits ?? 50), sentinelAlert: Math.max(0, Math.min(1, raw.sentinelAlert ?? 0)) };
}
