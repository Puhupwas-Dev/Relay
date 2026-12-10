import { isWalkable } from '../src/sim/acoustics.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import { EXPANSION_CHAMBERS } from '../src/levels/expansion.ts';
import { WORLD_LEVELS } from '../src/levels/world-01.ts';
import { dailySeed, generateChamber } from '../src/levels/generator.ts';
import { createInitialState } from '../src/sim/engine.ts';
import { findRegionAt } from '../src/sim/world.ts';

const suite = [
  ...CHAMBERS,
  ...EXPANSION_CHAMBERS,
  ...WORLD_LEVELS,
  generateChamber(dailySeed(), CHAMBERS.length + EXPANSION_CHAMBERS.length + WORLD_LEVELS.length + 1),
  generateChamber(224737, CHAMBERS.length + EXPANSION_CHAMBERS.length + WORLD_LEVELS.length + 2),
];

let failed = false;

for (const chamber of suite) {
  const state = createInitialState(chamber);
  if (chamber.tideCycle !== undefined && (!Number.isInteger(chamber.tideCycle) || chamber.tideCycle < 4 || chamber.tideCycle % 4 !== 0)) {
    console.error(`${chamber.id}: tide cycle must be a positive multiple of four`);
    failed = true;
  }
  if (chamber.rows.length !== chamber.height || chamber.rows.some((row) => row.length !== chamber.width)) {
    console.error(`${chamber.id}: grid rows do not match declared dimensions`);
    failed = true;
  }
  if (!isWalkable(state.tiles, state.player.x, state.player.z)) {
    console.error(`${chamber.id}: invalid player start`);
    failed = true;
  }

  let exits = 0;
  for (let z = 0; z < state.height; z++) {
    for (let x = 0; x < state.width; x++) {
      if (state.tiles[z][x] === 'exit') exits += 1;
    }
  }
  if (exits === 0) {
    console.error(`${chamber.id}: missing exit tile`);
    failed = true;
  }

  const relayIds = new Set(state.relays.map((r) => r.id));
  if (relayIds.size !== state.relays.length) {
    console.error(`${chamber.id}: duplicate relay ids`);
    failed = true;
  }
  for (const relay of state.relays) {
    if (!isWalkable(state.tiles, relay.x, relay.z)) {
      console.error(`${chamber.id}: relay ${relay.id} on blocked tile`);
      failed = true;
    }
    for (const link of relay.links) {
      if (!relayIds.has(link)) {
        console.error(`${chamber.id}: broken relay link ${relay.id} -> ${link}`);
        failed = true;
      }
    }
  }

  for (const door of state.doors) {
    if (!relayIds.has(door.relayId)) {
      console.error(`${chamber.id}: door ${door.id} references missing relay ${door.relayId}`);
      failed = true;
    }
    if (door.x < 0 || door.x >= state.width || door.z < 0 || door.z >= state.height) {
      console.error(`${chamber.id}: door ${door.id} is outside the grid`);
      failed = true;
    }
  }

  for (const s of state.sentinels) {
    if (!isWalkable(state.tiles, s.x, s.z)) {
      console.error(`${chamber.id}: sentinel ${s.id} on blocked tile`);
      failed = true;
    }
    if (s.patrol.length === 0 || s.patrol.some((point) => !isWalkable(state.tiles, point.x, point.z))) {
      console.error(`${chamber.id}: sentinel ${s.id} has an invalid patrol waypoint`);
      failed = true;
    }
  }

  const relicIds = new Set<string>();
  for (const relic of state.relics) {
    const key = `${relic.x},${relic.z}`;
    if (!isWalkable(state.tiles, relic.x, relic.z)) {
      console.error(`${chamber.id}: fragment at ${key} is on blocked ground`);
      failed = true;
    }
    if (relicIds.has(key)) {
      console.error(`${chamber.id}: duplicate fragment at ${key}`);
      failed = true;
    }
    relicIds.add(key);
  }

  if (chamber.isWorld) {
    if (!chamber.regions || chamber.regions.length === 0) {
      console.error(`${chamber.id}: world level must define regions`);
      failed = true;
    }
    for (const cp of chamber.checkpoints ?? []) {
      if (!isWalkable(state.tiles, cp.x, cp.z)) {
        console.error(`${chamber.id}: checkpoint ${cp.id} is on blocked tile (${cp.x},${cp.z})`);
        failed = true;
      }
      if (!findRegionAt(chamber.regions, cp)) {
        console.error(`${chamber.id}: checkpoint ${cp.id} is outside all regions`);
        failed = true;
      }
    }
    for (const lm of chamber.landmarks ?? []) {
      if (!findRegionAt(chamber.regions, lm)) {
        console.error(`${chamber.id}: landmark ${lm.id} is outside all regions`);
        failed = true;
      }
    }
  }

  // Treat sound-opened doors as traversable when checking whether any exit
  // can be reached from the spawn, so gated chambers are not rejected.
  const openableDoor = new Set(state.doors.map((door) => `${door.x},${door.z}`));
  const queue = [{ x: state.player.x, z: state.player.z }];
  const visited = new Set<string>();
  let reachableExit = false;
  while (queue.length) {
    const point = queue.shift()!;
    const key = `${point.x},${point.z}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (state.tiles[point.z]?.[point.x] === 'exit') reachableExit = true;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = point.x + dx;
      const z = point.z + dz;
      if (isWalkable(state.tiles, x, z) || openableDoor.has(`${x},${z}`)) queue.push({ x, z });
    }
  }
  if (!reachableExit) {
    console.error(`${chamber.id}: no exit is reachable even with doors open`);
    failed = true;
  }
}

if (failed) {
  throw new Error('Chamber verification failed');
}
console.log(`Verified ${suite.length} chambers and worlds.`);
