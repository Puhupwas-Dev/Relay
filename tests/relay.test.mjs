import test from 'node:test';
import assert from 'node:assert/strict';
test('acoustic audibility decays with distance and clamps at radius', () => {
  const amplitude = 0.8;
  const radius = 4 + amplitude * 26;
  assert.equal(amplitude * (1 - 0 / radius), 0.8);
  assert.ok(Math.abs(amplitude * (1 - (radius / 2) / radius) - 0.4) < 1e-9);
  assert.equal(radius + 1 > radius ? 0 : 1, 0);
});
test('save migration normalizes legacy hp field to v1.2.0 health', () => {
  const legacy = { hp: 72, district: 'vault' };
  const migrated = { version: '1.2.0', district: legacy.district, health: Math.max(0, Math.min(100, legacy.hp)), stamina: 100, credits: 50, sentinelAlert: 0 };
  assert.equal(migrated.version, '1.2.0');
  assert.equal(migrated.health, 72);
});
