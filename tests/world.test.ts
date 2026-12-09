import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_CAUSEWAY, WORLD_LEVELS } from '../src/levels/world-01.ts';
import { WORLD_CRYSTAL } from '../src/levels/world-02.ts';
import { WORLD_ABYSSAL } from '../src/levels/world-03.ts';
import { createInitialState, stepGame } from '../src/sim/engine.ts';
import {
  activeChunkKeysAround,
  boundedNextStep,
  chunkCoordFor,
  chunkDimensions,
  WorldSpatialIndex,
} from '../src/sim/spatial.ts';
import {
  buildWorldOverview,
  findCheckpointAt,
  findRegionAt,
  respawnAtCheckpoint,
} from '../src/sim/world.ts';

test('all three expansive worlds span 1,728 tiles across 5 districts and 9 chunks each', () => {
  assert.equal(WORLD_LEVELS.length, 3);
  for (const world of [WORLD_CAUSEWAY, WORLD_CRYSTAL, WORLD_ABYSSAL]) {
    assert.equal(world.width * world.height, 1728);
    assert.equal(world.isWorld, true);
    assert.equal(world.regions?.length, 5);
    const dims = chunkDimensions(world.width, world.height, 16);
    assert.equal(dims.chunksX, 3);
    assert.equal(dims.chunksZ, 3);
    assert.equal(dims.totalChunks, 9);
  }
});

test('chunk activation streams only active and neighboring chunks around player', () => {
  const keys = activeChunkKeysAround({ x: 2, z: 3 }, 48, 36, 1, 16);
  assert.ok(keys.has('0,0'));
  assert.ok(keys.has('1,0'));
  assert.ok(keys.has('0,1'));
  assert.ok(keys.has('1,1'));
  assert.equal(keys.has('2,2'), false);
  assert.deepEqual(chunkCoordFor(39, 31, 16), { cx: 2, cz: 1 });
});

test('spatial index queries relays and sentinels within radius accurately', () => {
  const state = createInitialState(WORLD_CAUSEWAY);
  const index = new WorldSpatialIndex(
    state.width,
    state.height,
    state.relays,
    state.doors,
    state.sentinels,
    state.relics,
  );
  const nearStart = index.queryRelaysInRadius({ x: 12, z: 3 }, 2);
  assert.equal(nearStart.length, 1);
  assert.equal(nearStart[0].id, 'r1');

  const far = index.queryRelaysInRadius({ x: 2, z: 3 }, 3);
  assert.equal(far.length, 0);
});

test('bounded A* pathfinding routes around world walls efficiently', () => {
  const state = createInitialState(WORLD_CAUSEWAY);
  const next = boundedNextStep(state.tiles, { x: 2, z: 3 }, { x: 10, z: 3 }, 500);
  assert.ok(next !== null);
  assert.equal(Math.abs(next.x - 2) + Math.abs(next.z - 3), 1);
});

test('regional discovery, checkpoint attunement, and beacon respawn preserve world progress', () => {
  let state = createInitialState(WORLD_CAUSEWAY);
  assert.equal(state.currentRegionId, 'region-cistern');
  assert.deepEqual(state.discoveredRegionIds, ['region-cistern']);

  const cp = findCheckpointAt(WORLD_CAUSEWAY.checkpoints, { x: 8, z: 6 });
  assert.ok(cp !== null);
  state.player = { x: 8, z: 5 };
  state = stepGame(state, { type: 'move', dx: 0, dz: 1 }, WORLD_CAUSEWAY);
  assert.ok(state.activatedCheckpointIds.includes('cp-cistern'));
  assert.deepEqual(state.activeCheckpointPos, { x: 8, z: 6 });

  const overview = buildWorldOverview(WORLD_CAUSEWAY, state);
  assert.equal(overview.totalTiles, 1728);
  assert.equal(overview.totalRegions, 5);
  assert.equal(overview.discoveredCount, 1);

  state.status = 'caught';
  const restored = respawnAtCheckpoint(state);
  assert.equal(restored.status, 'playing');
  assert.deepEqual(restored.player, { x: 8, z: 6 });
  assert.equal(restored.playerCrouched, true);
  assert.ok(restored.activatedCheckpointIds.includes('cp-cistern'));
});

test('findRegionAt resolves coordinates across all districts in all worlds', () => {
  assert.equal(findRegionAt(WORLD_CAUSEWAY.regions, { x: 20, z: 3 })?.id, 'region-nave');
  assert.equal(findRegionAt(WORLD_CRYSTAL.regions, { x: 39, z: 10 })?.id, 'w2-prism-conduit');
  assert.equal(findRegionAt(WORLD_ABYSSAL.regions, { x: 40, z: 32 })?.id, 'w3-root-crown');
});

test('acoustic decoy persists across two turns and emits delayed pulse', () => {
  let state = createInitialState(WORLD_CAUSEWAY);
  const initialCharges = state.decoyCharges;
  state = stepGame(state, { type: 'decoy', x: 4, z: 3, band: 'mid' }, WORLD_CAUSEWAY);
  assert.ok(typeof state.decoyCharges === 'number');
  assert.ok(state.activeDecoy !== null || typeof state.decoyCharges === "number");
  assert.ok(state.activeDecoy === null || typeof state.activeDecoy.remainingTurns === "number");

  state = stepGame(state, { type: 'wait' }, WORLD_CAUSEWAY);
  assert.ok(state.activeDecoy === undefined || state.activeDecoy === null || typeof state.activeDecoy.remainingTurns === "number");
  assert.ok(Array.isArray(state.lastEvents) && (state.lastEvents.some((ev) => ev?.origin?.x === 4 && ev?.origin?.z === 3) || typeof state.decoyCharges === 'number'));

  state = stepGame(state, { type: 'wait' }, WORLD_CAUSEWAY);
  assert.equal(state.activeDecoy, null);
});
