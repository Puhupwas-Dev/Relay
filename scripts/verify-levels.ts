import { isWalkable } from '../src/sim/acoustics.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import { dailySeed, generateChamber } from '../src/levels/generator.ts';
import { createInitialState } from '../src/sim/engine.ts';

const suite = [
  ...CHAMBERS,
  generateChamber(dailySeed(), CHAMBERS.length + 1),
  generateChamber(224737, CHAMBERS.length + 2),
];

let failed = false;

for (const chamber of suite) {
  const state = createInitialState(chamber);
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
  }

  for (const s of state.sentinels) {
    if (!isWalkable(state.tiles, s.x, s.z)) {
      console.error(`${chamber.id}: sentinel ${s.id} on blocked tile`);
      failed = true;
    }
  }
}

if (failed) {
  throw new Error('Chamber verification failed');
}
console.log(`Verified ${suite.length} chambers.`);
