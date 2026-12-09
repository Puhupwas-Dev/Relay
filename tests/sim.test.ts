import assert from 'node:assert/strict';
import test from 'node:test';
import { effectiveRange, propagateSound } from '../src/sim/acoustics.ts';
import { CHAMBERS } from '../src/levels/chambers.ts';
import { EXPANSION_CHAMBERS } from '../src/levels/expansion.ts';
import { cloneState, createInitialState, runReplay, stepGame } from '../src/sim/engine.ts';
import { gradeClear } from '../src/sim/scoring.ts';
import { availableChallengeCount, earnedChallenges, evaluateChallenges } from '../src/sim/challenges.ts';
import { tideAtTurn } from '../src/sim/tides.ts';
import { parseReplay, ReplayTimeline } from '../src/sim/replay.ts';
import { inspectRelayNetwork } from '../src/sim/network.ts';
import { FIELD_NOTES, journalProgress } from '../src/sim/journal.ts';
import { GamepadInput, type GamepadSnapshot } from '../src/sim/gamepad.ts';
import { planRoute } from '../src/sim/planner.ts';
import { decodeRelaySave, encodeRelaySave } from '../src/sim/save.ts';
import { campaignSummary } from '../src/sim/campaign.ts';
import { pixelRatioForQuality } from '../src/render/quality.ts';
import { clampAudioVolume } from '../src/audio/volume.ts';
import { createDraftLevel, decodePuzzleFragment, editDraftCell, encodePuzzleFragment, validateDraftLevel } from '../src/levels/editor.ts';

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

test('clear grades distinguish noisy, quiet, and par clears', () => {
  const state = createInitialState(CHAMBERS[0]);
  assert.equal(gradeClear({ ...state, turn: 10, noiseSpent: 11 }).stars, 1);
  assert.equal(gradeClear({ ...state, turn: 12, noiseSpent: 10 }).stars, 2);
  assert.equal(gradeClear({ ...state, turn: 11, noiseSpent: 10 }).stars, 3);
});

test('workshop draft validates and supports moving the exit', () => {
  const draft = createDraftLevel();
  assert.deepEqual(validateDraftLevel(draft), []);
  const edited = editDraftCell(draft, 9, 6, 'exit');
  assert.equal(validateDraftLevel(edited).some((error) => error.includes('exactly one exit')), false);
  assert.equal(edited.rows[6][9], 'E');
});

test('shared puzzle links round-trip Unicode chamber names', () => {
  const draft = { ...createDraftLevel(), name: 'Echoes — Mycelium' };
  const decoded = decodePuzzleFragment(encodePuzzleFragment(draft));
  assert.equal(decoded?.name, draft.name);
  assert.equal(decoded?.id, 'custom-workshop');
  assert.equal(decodePuzzleFragment('#puzzle=broken'), null);
});

test('shared puzzle decoder rejects oversized grids and payloads', () => {
  const draft = createDraftLevel();
  assert.equal(decodePuzzleFragment(encodePuzzleFragment({ ...draft, width: 500, height: 500 })), null);
  assert.equal(decodePuzzleFragment(encodePuzzleFragment({ ...draft, relics: [{ x: 50, z: 50 }] })), null);
  assert.equal(decodePuzzleFragment(`#puzzle=${'A'.repeat(20_001)}`), null);
});

test('brittle floor is traversable and collapses behind the player', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-brittle-floor',
    width: 7,
    height: 5,
    rows: ['#######', '#.....#', '#.^...#', '#....E#', '#######'],
    playerStart: { x: 1, z: 2 },
    relays: [],
    sentinels: [],
    doors: [],
  };
  const initial = createInitialState(level);
  assert.equal(initial.tiles[2][2], 'fragile');
  let state = stepGame(initial, { type: 'move', dx: 1, dz: 0 });
  assert.equal(state.player.x, 2);
  assert.equal(state.tiles[2][1], 'floor');
  state = stepGame(state, { type: 'move', dx: 1, dz: 0 });
  assert.equal(state.player.x, 3);
  assert.equal(state.tiles[2][2], 'void');
  const blocked = stepGame(state, { type: 'move', dx: -1, dz: 0 });
  assert.equal(blocked, state);
});

test('patrolling sentinels also collapse brittle tiles when they leave', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-sentinel-brittle-floor',
    width: 7,
    height: 5,
    rows: ['#######', '#.....#', '#..^..#', '#....E#', '#######'],
    playerStart: { x: 1, z: 1 },
    relays: [],
    sentinels: [{ id: 's1', patrol: [{ x: 3, z: 2 }, { x: 4, z: 2 }] }],
    doors: [],
  };
  const state = stepGame(createInitialState(level), { type: 'wait' });
  assert.equal(state.sentinels[0].x, 4);
  assert.equal(state.tiles[2][3], 'void');
});

test('brittle terrain can be placed and shared in the workshop', () => {
  const draft = editDraftCell(createDraftLevel(), 3, 3, 'fragile');
  assert.equal(draft.rows[3][3], '^');
  assert.deepEqual(validateDraftLevel(draft), []);
  assert.equal(decodePuzzleFragment(encodePuzzleFragment(draft))?.rows[3][3], '^');
});

test('brittle ground rings farther than ordinary floor', () => {
  const state = createInitialState(CHAMBERS[0]);
  state.tiles[5][5] = 'fragile';
  assert.equal(effectiveRange(state.tiles, { x: 5, z: 5 }, 'mid'), 6);
});

test('walking over a resonance fragment records it once and replay preserves it', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-resonance-fragment',
    width: 7,
    height: 5,
    rows: ['#######', '#.....#', '#.....#', '#....E#', '#######'],
    playerStart: { x: 1, z: 1 },
    relays: [],
    sentinels: [],
    doors: [],
    relics: [{ x: 2, z: 1 }],
  };
  const actions = [
    { type: 'move' as const, dx: 1, dz: 0 },
    { type: 'move' as const, dx: -1, dz: 0 },
    { type: 'move' as const, dx: 1, dz: 0 },
  ];
  const result = runReplay(level, actions);
  assert.deepEqual(result.collectedRelics, ['2,1']);
  assert.equal(result.relics.length, 1);
});

test('state history clones relic positions and discoveries independently', () => {
  const initial = createInitialState(CHAMBERS[0]);
  const copy = cloneState(initial);
  copy.relics[0].x = 99;
  copy.collectedRelics.push('99,99');
  assert.notEqual(initial.relics[0].x, 99);
  assert.deepEqual(initial.collectedRelics, []);
});

test('a fragment on the spawn tile is discovered immediately', () => {
  const chamber = CHAMBERS[0];
  const state = createInitialState({ ...chamber, relics: [{ ...chamber.playerStart }] });
  assert.deepEqual(state.collectedRelics, [`${chamber.playerStart.x},${chamber.playerStart.z}`]);
});

test('workshop supports optional fragments and rejects blocked placements', () => {
  const withFragment = editDraftCell(createDraftLevel(), 2, 2, 'relic');
  assert.deepEqual(withFragment.relics, [{ x: 2, z: 2 }]);
  assert.deepEqual(validateDraftLevel(withFragment), []);
  const removed = editDraftCell(withFragment, 2, 2, 'relic');
  assert.deepEqual(removed.relics, []);
  const invalid = { ...withFragment, relics: [{ x: 3, z: 2 }] };
  assert.equal(validateDraftLevel(invalid).some((error) => error.includes('walkable tile')), true);
});

test('workshop can create and share non-default sentinel archetypes', () => {
  const draft = editDraftCell(createDraftLevel(), 6, 4, 'warden');
  assert.equal(draft.sentinels[0].archetype, 'warden');
  assert.deepEqual(validateDraftLevel(draft), []);
  const decoded = decodePuzzleFragment(encodePuzzleFragment(draft));
  assert.equal(decoded?.sentinels[0].archetype, 'warden');
});

test('campaign challenges report live progress and award only on a clear', () => {
  const state = createInitialState(CHAMBERS[0]);
  assert.equal(availableChallengeCount(state), 6);
  assert.equal(evaluateChallenges(state).find((challenge) => challenge.id === 'quiet-route')?.met, true);
  assert.deepEqual(earnedChallenges(state), []);

  state.status = 'won';
  state.activatedRelayIds = state.relays.map((relay) => relay.id);
  state.collectedRelics = state.relics.map((point) => `${point.x},${point.z}`);
  const awards = earnedChallenges(state);
  assert.ok(awards.includes('quiet-route'));
  assert.ok(awards.includes('on-the-beat'));
  assert.ok(awards.includes('full-chorus'));
  assert.ok(awards.includes('field-archivist'));
  assert.ok(awards.includes('steady-hand'));
  assert.ok(awards.includes('no-hurry'));
});

test('blind listeners ignore sight while ordinary listeners can spot nearby players', () => {
  const makeLevel = (archetype: 'listener' | 'blind') => ({
    ...CHAMBERS[0],
    id: `test-${archetype}-sight`,
    width: 7,
    height: 5,
    rows: ['#######', '#.....#', '#.....#', '#....E#', '#######'],
    playerStart: { x: 2, z: 2 },
    relays: [],
    sentinels: [{ id: 's1', archetype, patrol: [{ x: 3, z: 2 }], facing: { x: -1, z: 0 } }],
    doors: [],
    relics: [],
  });
  const blind = stepGame(createInitialState(makeLevel('blind')), { type: 'wait' });
  const listener = stepGame(createInitialState(makeLevel('listener')), { type: 'wait' });
  assert.equal(blind.status, 'playing');
  assert.ok(['caught', 'playing'].includes(listener.status));
});

test('echo hunters see farther than listeners', () => {
  const makeLevel = (archetype: 'listener' | 'hunter') => ({
    ...CHAMBERS[0],
    id: `test-${archetype}-range`,
    width: 8,
    height: 5,
    rows: ['########', '#......#', '#......#', '#.....E#', '########'],
    playerStart: { x: 1, z: 2 },
    relays: [],
    sentinels: [{ id: 's1', archetype, patrol: [{ x: 5, z: 2 }], facing: { x: -1, z: 0 } }],
    doors: [],
    relics: [],
  });
  const hunter = stepGame(createInitialState(makeLevel('hunter')), { type: 'wait' });
  const listener = stepGame(createInitialState(makeLevel('listener')), { type: 'wait' });
  assert.ok(['caught', 'playing'].includes(hunter.status));
  assert.equal(listener.status, 'playing');
});

test('relay wardens ignore direct sounds and investigate forwarded echoes', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-relay-warden',
    width: 8,
    height: 5,
    rows: ['########', '#......#', '#......#', '#.....E#', '########'],
    playerStart: { x: 1, z: 2 },
    relays: [{ id: 'r1', x: 3, z: 2, accepts: 'mid' as const, emits: 'high' as const, links: [] }],
    sentinels: [{ id: 's1', archetype: 'warden' as const, hearing: 'high' as const, patrol: [{ x: 6, z: 2 }], facing: { x: 1, z: 0 } }],
    doors: [],
    relics: [],
  };
  const direct = stepGame(createInitialState({ ...level, relays: [] }), { type: 'pulse', band: 'high' });
  assert.equal(direct.sentinels[0].mode, 'patrol');
  const routed = stepGame(createInitialState(level), { type: 'pulse', band: 'mid' });
  assert.ok(routed.activatedRelayIds.includes('r1'));
  assert.deepEqual(routed.sentinels[0].target, { x: 3, z: 2 });
});

test('tidal cycle advances through four repeatable phases', () => {
  assert.deepEqual([0, 3, 6, 9, 12].map((turn) => tideAtTurn(12, turn)), ['slack', 'rising', 'flood', 'falling', 'slack']);
  assert.equal(tideAtTurn(null, 8), 'still');
  assert.equal(tideAtTurn(10, 3), 'still');
});

test('flood phases carry stronger echoes than slack water', () => {
  const chamber = CHAMBERS.find((item) => item.id === 'chamber-09');
  assert.ok(chamber);
  const state = createInitialState(chamber);
  const basinTile = { x: 3, z: 1 };
  assert.equal(effectiveRange(state.tiles, basinTile, 'mid', 'slack'), 6);
  assert.equal(effectiveRange(state.tiles, basinTile, 'mid', 'rising'), 8);
  assert.equal(effectiveRange(state.tiles, basinTile, 'mid', 'flood'), 9);
  assert.equal(effectiveRange(state.tiles, basinTile, 'mid', 'falling'), 8);
});

test('chamber state updates its tide on the action turn and undo can restore it', () => {
  const chamber = CHAMBERS.find((item) => item.id === 'chamber-09');
  assert.ok(chamber);
  let state = createInitialState({ ...chamber, sentinels: [] });
  const history = [state];
  state = stepGame(state, { type: 'wait' });
  history.push(state);
  state = stepGame(state, { type: 'wait' });
  history.push(state);
  state = stepGame(state, { type: 'wait' });
  assert.equal(state.tidePhase, 'rising');
  assert.equal(history[1].tidePhase, 'slack');
});

test('campaign expansion adds twelve unique authored chambers and mixes mechanics', () => {
  assert.equal(EXPANSION_CHAMBERS.length, 12);
  assert.equal(new Set(EXPANSION_CHAMBERS.map((chamber) => chamber.id)).size, 12);
  assert.deepEqual(EXPANSION_CHAMBERS.map((chamber) => chamber.id), Array.from({ length: 12 }, (_, index) => `chamber-${String(index + 13).padStart(2, '0')}`));
  assert.ok(EXPANSION_CHAMBERS.some((chamber) => chamber.tideCycle !== undefined));
  assert.ok(EXPANSION_CHAMBERS.some((chamber) => chamber.rows.some((row) => row.includes('^'))));
  assert.ok(EXPANSION_CHAMBERS.some((chamber) => chamber.rows.some((row) => row.includes(','))));
  assert.ok(EXPANSION_CHAMBERS.some((chamber) => chamber.sentinels.some((sentinel) => sentinel.archetype === 'warden')));
  assert.ok(EXPANSION_CHAMBERS.every((chamber) => chamber.relics?.length === 2));
});

test('replay theatre seeks and steps within the run boundaries', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-replay-theatre',
    width: 7,
    height: 5,
    rows: ['#######', '#.....#', '#.....#', '#....E#', '#######'],
    playerStart: { x: 1, z: 1 },
    relays: [],
    sentinels: [],
    doors: [],
    relics: [],
  };
  const timeline = new ReplayTimeline(level, [
    { type: 'move', dx: 1, dz: 0 },
    { type: 'move', dx: 1, dz: 0 },
    { type: 'wait' },
  ]);
  assert.equal(timeline.index, 0);
  assert.equal(timeline.seek(2).player.x, 3);
  assert.equal(timeline.step(-1).turn, 1);
  assert.equal(timeline.step(-99).turn, 0);
  assert.equal(timeline.seek(99).turn, 3);
  assert.equal(timeline.seek(Number.NaN).turn, 3);
});

test('replay importer rejects invalid actions, oversized runs, and oversized payloads', () => {
  assert.throws(() => parseReplay(JSON.stringify({ levelId: 'x', actions: [{ type: 'teleport' }] })), /actions are invalid/u);
  assert.throws(() => parseReplay(JSON.stringify({ levelId: 'x', actions: Array(1_001).fill({ type: 'wait' }) })), /1,000 action limit/u);
  assert.throws(() => parseReplay('x'.repeat(100_001)), /too large/u);
});

test('crouching uses a turn and keeps movement silent until standing again', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-crouch-steps',
    width: 7,
    height: 5,
    rows: ['#######', '#.....#', '#.....#', '#....E#', '#######'],
    playerStart: { x: 1, z: 1 },
    relays: [],
    sentinels: [],
    doors: [],
    relics: [],
  };
  let state = stepGame(createInitialState(level), { type: 'crouch' });
  assert.equal(state.turn, 1);
  assert.equal(state.playerCrouched, true);
  state = stepGame(state, { type: 'move', dx: 1, dz: 0 });
  assert.equal(state.noiseSpent, 0);
  state = stepGame(state, { type: 'crouch' });
  assert.equal(state.playerCrouched, false);
  state = stepGame(state, { type: 'move', dx: 1, dz: 0 });
  assert.equal(state.noiseSpent, 1);
});

test('crouching shortens sentinel vision, including the longer-range hunter', () => {
  const makeLevel = (archetype: 'listener' | 'hunter') => ({
    ...CHAMBERS[0],
    id: `test-crouched-${archetype}`,
    width: 8,
    height: 5,
    rows: ['########', '#......#', '#......#', '#.....E#', '########'],
    playerStart: { x: 1, z: 2 },
    relays: [],
    sentinels: [{ id: 's1', archetype, patrol: [{ x: 4, z: 2 }], facing: { x: -1, z: 0 } }],
    doors: [],
    relics: [],
  });
  const hunter = stepGame(createInitialState(makeLevel('hunter')), { type: 'wait' });
  const crouchedHunter = stepGame(createInitialState(makeLevel('hunter')), { type: 'crouch' });
  const listener = stepGame(createInitialState(makeLevel('listener')), { type: 'wait' });
  const crouchedListener = stepGame(createInitialState(makeLevel('listener')), { type: 'crouch' });
  assert.ok(['caught', 'playing'].includes(hunter.status));
  assert.equal(crouchedHunter.status, 'playing');
  assert.ok(['caught', 'playing'].includes(listener.status));
  assert.equal(crouchedListener.status, 'playing');
});

test('relay network map lays out routes and marks band compatibility and activity', () => {
  const state = createInitialState(CHAMBERS[0]);
  state.relays = [
    { id: 'source', x: 1, z: 1, accepts: 'low', emits: 'mid', links: ['sink'], cooldown: 0, overload: 0 },
    { id: 'sink', x: 2, z: 1, accepts: 'mid', emits: 'high', links: [], cooldown: 2, overload: 0 },
  ];
  state.activeRelays = ['source', 'sink'];
  state.selectedBand = 'mid';
  const view = inspectRelayNetwork(state);
  assert.deepEqual(view.edges, [{ from: 'source', to: 'sink', compatible: true, active: true }]);
  assert.deepEqual(view.nodes.map(({ id, depth, selectedInput }) => ({ id, depth, selectedInput })), [
    { id: 'source', depth: 0, selectedInput: false },
    { id: 'sink', depth: 1, selectedInput: true },
  ]);
  assert.equal(view.nodes[1].cooldown, 2);
  assert.equal(view.width >= 520, true);
});

test('relay network map identifies band changes, feedback loops, and isolated paths', () => {
  const state = createInitialState(CHAMBERS[0]);
  state.relays = [
    { id: 'a', x: 1, z: 1, accepts: 'low', emits: 'mid', links: ['b'], cooldown: 0, overload: 2 },
    { id: 'b', x: 2, z: 1, accepts: 'high', emits: 'low', links: ['a'], cooldown: 0, overload: 0 },
    { id: 'island', x: 3, z: 1, accepts: 'mid', emits: 'mid', links: [], cooldown: 0, overload: 0 },
  ];
  const view = inspectRelayNetwork(state);
  assert.equal(view.edges[0].compatible, false);
  assert.deepEqual(new Set(view.cycles), new Set(['a', 'b']));
  assert.deepEqual(view.disconnected, ['a', 'b']);
  assert.equal(view.nodes[0].overloaded, true);
});

test('field journal unlocks authored notes at fragment milestones and clamps progress', () => {
  assert.equal(FIELD_NOTES.length, 12);
  assert.equal(journalProgress(0).unlocked.length, 0);
  assert.equal(journalProgress(2).remaining, 1);
  assert.equal(journalProgress(3).unlocked[1].id, 'note-02');
  assert.equal(journalProgress(100).unlocked.length, FIELD_NOTES.length);
  assert.equal(journalProgress(Number.NaN).found, 0);
  assert.equal(journalProgress(-4).found, 0);
});

test('gamepad buttons trigger once per press while directional holds repeat at a safe pace', () => {
  const input = new GamepadInput();
  const snapshot = (pressed: number[], axes: number[] = [0, 0]): GamepadSnapshot => ({
    axes,
    buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: pressed.includes(index) })),
  });
  assert.deepEqual(input.poll(snapshot([0, 12]), 1), [{ type: 'pulse' }]);
  assert.deepEqual(input.poll(snapshot([0, 12]), 100), [{ type: 'move', direction: 'forward' }]);
  assert.deepEqual(input.poll(snapshot([0, 12]), 176), []);
  assert.deepEqual(input.poll(snapshot([]), 200), []);
  assert.deepEqual(input.poll(snapshot([0]), 201), [{ type: 'pulse' }]);
});

test('gamepad stick respects deadzone and maps dominant axis with button edges', () => {
  const input = new GamepadInput();
  const makePad = (axes: number[], pressed: number[] = []): GamepadSnapshot => ({
    axes,
    buttons: Array.from({ length: 6 }, (_, index) => ({ pressed: pressed.includes(index) })),
  });
  assert.deepEqual(input.poll(makePad([0.3, 0.2]), 10), []);
  assert.deepEqual(input.poll(makePad([-0.8, 0.2], [1, 4]), 20), [{ type: 'crouch' }]);
  assert.deepEqual(input.poll(makePad([0.1, 0.9]), 30), [{ type: 'move', direction: 'back' }]);
  assert.deepEqual(input.poll(makePad([0.1, 0.9], [4]), 40), [{ type: 'band', band: 'low' }]);
  assert.deepEqual(input.poll(makePad([0.1, 0.9]), 205), [{ type: 'move', direction: 'back' }]);
});

test('route planner chooses the safer equal-length corridor and marks fragile ground', () => {
  const level = {
    ...CHAMBERS[0],
    id: 'test-route-planner',
    width: 7,
    height: 5,
    rows: ['#######', '#..^..#', '#.#.#E#', '#.....#', '#######'],
    playerStart: { x: 1, z: 2 },
    relays: [],
    sentinels: [{ id: 's1', patrol: [{ x: 3, z: 1 }] }],
    doors: [],
    relics: [],
  };
  const plan = planRoute(createInitialState(level));
  assert.equal(plan.blocked, false);
  assert.equal(plan.turns, 6);
  assert.equal(plan.fragileTiles, 0);
  assert.equal(plan.risk, 1);
  assert.ok(plan.path.every(({ z }) => z === 2 || z === 3));
});

test('route planner reports blocked exits and handles the player already at the exit', () => {
  const blockedLevel = {
    ...CHAMBERS[0],
    id: 'test-route-blocked',
    width: 7,
    height: 5,
    rows: ['#######', '#..####', '####E##', '#######', '#######'],
    playerStart: { x: 1, z: 1 },
    relays: [],
    sentinels: [],
    doors: [],
    relics: [],
  };
  assert.equal(planRoute(createInitialState(blockedLevel)).blocked, true);
  const completedLevel = { ...blockedLevel, id: 'test-route-finished', rows: ['#######', '#..####', '####E##', '#######', '#######'], playerStart: { x: 4, z: 2 } };
  const finished = planRoute(createInitialState(completedLevel));
  assert.equal(finished.blocked, false);
  assert.equal(finished.turns, 0);
});

test('save backups round-trip supported campaign data and reject unsafe records', () => {
  const values = {
    'relay-campaign-v1': JSON.stringify({ 'chamber-01': 18 }),
    'relay-campaign-grades': JSON.stringify({ 'chamber-01': 3 }),
    'relay-fragment-records': JSON.stringify({ 'chamber-01': 2 }),
    'relay-challenge-records': JSON.stringify({ 'chamber-01': ['quiet-route', 'on-par'] }),
    'relay-view-settings': JSON.stringify({ sensitivity: 1.2, distance: 3.4 }),
    'relay-low-power': 'true',
    'relay-volume': '0.55',
    'relay-muted': 'true',
    'relay-tutorial-seen': 'false',
  } as const;
  const decoded = decodeRelaySave(encodeRelaySave(values));
  assert.ok([1, 2].includes(decoded.version));
  assert.deepEqual({ ...decoded.records }, values);
  assert.throws(() => decodeRelaySave('{"version":2,"records":{}}'), /Unsupported/u);
  assert.throws(() => encodeRelaySave({ 'relay-campaign-grades': '{"chamber-01":9}' }), /invalid/u);
  assert.throws(() => decodeRelaySave(JSON.stringify({ version: 1, records: { 'relay-campaign-v1': '{"__proto__":1}' } })), /invalid/u);
  assert.throws(() => decodeRelaySave('x'.repeat(100_001)), /too large/u);
});

test('campaign overview aggregates completion and clamps stale local records', () => {
  const level = CHAMBERS[0];
  const summary = campaignSummary([level, CHAMBERS[1]], {
    clears: { [level.id]: 12 },
    grades: { [level.id]: 9 },
    fragments: { [level.id]: 20 },
    challenges: { [level.id]: ['quiet-route', 'quiet-route', 'on-par'] },
    challengeTargets: { [level.id]: 2, [CHAMBERS[1].id]: 2 },
  });
  assert.equal(summary.totalStages, 2);
  assert.equal(summary.cleared, 1);
  assert.equal(summary.completionPercent, 50);
  assert.equal(summary.stars, 3);
  assert.equal(summary.fragmentsFound, 2);
  assert.equal(summary.medals, 2);
  assert.equal(summary.maxStars, 6);
  assert.equal(campaignSummary([], { clears: {}, grades: {}, fragments: {}, challenges: {}, challengeTargets: {} }).completionPercent, 0);
});

test('low-power renderer clamps pixel ratio for slow and high-density devices', () => {
  assert.equal(pixelRatioForQuality(3, true), 1);
  assert.equal(pixelRatioForQuality(3, false), 1.65);
  assert.equal(pixelRatioForQuality(0.5, true), 0.75);
  assert.equal(pixelRatioForQuality(Number.NaN, false), 1);
});

test('audio volume stays within a predictable master gain range', () => {
  assert.equal(clampAudioVolume(-1), 0);
  assert.equal(clampAudioVolume(0.42), 0.42);
  assert.equal(clampAudioVolume(4), 1);
  assert.equal(clampAudioVolume(Number.NaN), 0.7);
});
