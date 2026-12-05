import assert from 'node:assert/strict';
import test from 'node:test';
import { effectiveRange, propagateSound } from '../src/sim/acoustics.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import { createInitialState, stepGame } from '../src/sim/engine.ts';

test('crystal amplifies and moss dampens effective range', () => {
  const state = createInitialState(CHAMBERS[0]);
  assert.equal(effectiveRange(state.tiles, { x: 3, z: 6 }, 'mid'), 4);
  assert.equal(effectiveRange(state.tiles, { x: 5, z: 6 }, 'mid'), 6);
});

test('sealed gate opens when linked relay emits matching band', () => {
  const gateChamber = CHAMBERS.find((c) => c.id === 'chamber-07');
  assert.ok(gateChamber);
  let state = createInitialState(gateChamber);
  state = stepGame(state, { type: 'move', dx: 1, dz: 0 });
  state = stepGame(state, { type: 'move', dx: 1, dz: 0 });
  state = stepGame(state, { type: 'pulse', band: 'mid' });
  assert.equal(state.doors[0].open, true);
  assert.equal(state.tiles[state.doors[0].z][state.doors[0].x], 'floor');
});

test('overloaded relay stops forwarding until cooldown clears', () => {
  const state = createInitialState(CHAMBERS[0]);
  state.relays[0].overload = 2;
  const { triggeredRelayIds } = propagateSound(
    state.tiles,
    state.relays,
    { x: 2, z: 6 },
    'mid',
  );
  assert.equal(triggeredRelayIds.length, 0);
});
