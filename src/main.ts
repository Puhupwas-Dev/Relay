import './style.css';
import { AcousticSynth } from './audio/synth.ts';
import { CHAMBERS } from './levels/chambers.ts';
import { dailySeed, generateChamber } from './levels/generator.ts';
import { RelayScene } from './render/RelayScene.ts';
import { canTossTo, createInitialState, stepGame } from './sim/engine.ts';
import { parseReplay, serializeReplay, verifyReplay } from './sim/replay.ts';
import type { Band, GameState, LevelDefinition, PlayerAction } from './sim/types.ts';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app container');
}

const viewport = document.createElement('div');
viewport.className = 'viewport';
root.appendChild(viewport);

const hud = document.createElement('div');
hud.className = 'hud';
viewport.appendChild(hud);

const banner = document.createElement('div');
banner.className = 'banner';
banner.hidden = true;
viewport.appendChild(banner);

const controls = document.createElement('div');
controls.className = 'controls';
viewport.appendChild(controls);

const touchPad = document.createElement('div');
touchPad.className = 'touch-pad';
touchPad.setAttribute('aria-label', 'Touch movement controls');
viewport.appendChild(touchPad);

const scene = new RelayScene(viewport);
const synth = new AcousticSynth();

const ALL_CHAMBERS: LevelDefinition[] = [
  ...CHAMBERS,
  generateChamber(dailySeed(), CHAMBERS.length + 1),
  generateChamber(224737, CHAMBERS.length + 2),
];

let chamberIndex = 0;
let state: GameState = createInitialState(ALL_CHAMBERS[chamberIndex]);
let history: GameState[] = [];
let notice = '';

function loadChamber(idx: number): void {
  chamberIndex = (idx + ALL_CHAMBERS.length) % ALL_CHAMBERS.length;
  state = createInitialState(ALL_CHAMBERS[chamberIndex]);
  history = [];
  notice = '';
  scene.buildBoard(state);
  scene.syncState(state);
  renderHud();
}

function dispatch(action: PlayerAction): void {
  const next = stepGame(state, action);
  if (next === state) return;
  history.push(state);
  state = next;
  notice = '';
  scene.syncState(state);

  for (const ev of state.lastEvents) {
    synth.playBand(ev.band, ev.viaRelayIds.length > 0);
  }
  if (state.status === 'won' || state.status === 'caught') {
    synth.playOutcome(state.status);
  }
  if (state.status === 'won') {
    const key = 'relay-campaign-v1';
    const progress = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, number>;
    progress[state.levelId] = Math.min(progress[state.levelId] ?? Infinity, state.turn);
    localStorage.setItem(key, JSON.stringify(progress));
  }
  renderHud();
}

function setBand(band: Band): void {
  state = { ...state, selectedBand: band };
  scene.syncState(state);
  renderHud();
}

function copyReplay(): void {
  const raw = serializeReplay({
    levelId: state.levelId,
    actions: state.actions,
  });
  if (navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(raw);
  }
  notice = `Replay copied (${state.actions.length} actions).`;
  renderHud();
}

function loadReplayPrompt(): void {
  const raw = window.prompt('Paste Relay replay JSON:');
  if (!raw) return;
  try {
    const parsed = parseReplay(raw);
    const targetIdx = ALL_CHAMBERS.findIndex((c) => c.id === parsed.levelId);
    const idx = targetIdx >= 0 ? targetIdx : chamberIndex;
    chamberIndex = idx;
    const result = verifyReplay(ALL_CHAMBERS[idx], parsed.actions);
    state = result.finalState;
    history = [];
    scene.buildBoard(state);
    scene.syncState(state);
    notice = result.cleared
      ? `Replay cleared in ${result.turns} turns.`
      : `Replay ended at turn ${result.turns} (${state.status}).`;
    renderHud();
  } catch (err) {
    notice = err instanceof Error ? err.message : 'Invalid replay';
    renderHud();
  }
}

function renderHud(): void {
  const quietFlag =
    state.noiseSpent <= state.noiseBudget ? 'Quiet OK' : 'Over noise budget';
  hud.innerHTML = `
    <div class="pill">
      <strong>Relay</strong>
      <span>${state.levelName}</span>
      <span>Turn ${state.turn}/${state.parTurns}</span>
      <span>Noise ${state.noiseSpent}/${state.noiseBudget} (${quietFlag})</span>
      <span>Band: ${state.selectedBand}</span>
      <span>Chamber ${chamberIndex + 1} / ${ALL_CHAMBERS.length}</span>
    </div>
  `;

  if (notice) {
    banner.hidden = false;
    banner.textContent = notice;
  } else if (state.status === 'won') {
    banner.hidden = false;
    banner.textContent = `Chamber cleared in ${state.turn} turns (${quietFlag}). Press N for next.`;
  } else if (state.status === 'caught') {
    banner.hidden = false;
    banner.textContent = 'Detected by sentinel. Press Z to undo or R to reset.';
  } else {
    banner.hidden = true;
  }

  controls.innerHTML = '';
  const selector = document.createElement('select');
  selector.className = 'level-select';
  selector.setAttribute('aria-label', 'Select chamber');
  ALL_CHAMBERS.forEach((chamber, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    const best = (JSON.parse(localStorage.getItem('relay-campaign-v1') ?? '{}') as Record<string, number>)[chamber.id];
    option.textContent = `${best ? '✓ ' : ''}${chamber.name}${best ? ` · best ${best}` : ''}`;
    option.selected = index === chamberIndex;
    selector.appendChild(option);
  });
  selector.onchange = () => loadChamber(Number(selector.value));
  controls.appendChild(selector);

  const bands: Band[] = ['low', 'mid', 'high'];
  for (const band of bands) {
    const btn = document.createElement('button');
    btn.textContent = band;
    if (state.selectedBand === band) btn.className = 'active';
    btn.onclick = () => setBand(band);
    controls.appendChild(btn);
  }

  const actions: [string, () => void][] = [
    ['Pulse (Space)', () => dispatch({ type: 'pulse', band: state.selectedBand })],
    ['Wait (.)', () => dispatch({ type: 'wait' })],
    [
      'Undo (Z)',
      () => {
        const prev = history.pop();
        if (!prev) return;
        state = prev;
        scene.syncState(state);
        renderHud();
      },
    ],
    ['Reset (R)', () => loadChamber(chamberIndex)],
    ['Next (N)', () => loadChamber(chamberIndex + 1)],
    ['Copy Replay', copyReplay],
    ['Load Replay', loadReplayPrompt],
    [
      synth.muted ? 'Unmute' : 'Mute',
      () => {
        synth.muted = !synth.muted;
        renderHud();
      },
    ],
  ];

  for (const [label, handler] of actions) {
    const btn = document.createElement('button');
    btn.textContent = label;
    btn.onclick = handler;
    controls.appendChild(btn);
  }

  touchPad.innerHTML = '';
  const moves: [string, string, number, number][] = [
    ['up', '↑', 0, -1], ['left', '←', -1, 0], ['down', '↓', 0, 1], ['right', '→', 1, 0],
  ];
  for (const [direction, label, dx, dz] of moves) {
    const button = document.createElement('button');
    button.className = `touch-${direction}`;
    button.textContent = label;
    button.setAttribute('aria-label', `Move ${direction}`);
    button.onpointerdown = (event) => { event.preventDefault(); dispatch({ type: 'move', dx, dz }); };
    touchPad.appendChild(button);
  }
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === 'w' || e.key === 'ArrowUp') dispatch({ type: 'move', dx: 0, dz: -1 });
  else if (key === 's' || e.key === 'ArrowDown') dispatch({ type: 'move', dx: 0, dz: 1 });
  else if (key === 'a' || e.key === 'ArrowLeft') dispatch({ type: 'move', dx: -1, dz: 0 });
  else if (key === 'd' || e.key === 'ArrowRight') dispatch({ type: 'move', dx: 1, dz: 0 });
  else if (key === '.') dispatch({ type: 'wait' });
  else if (key === ' ') {
    e.preventDefault();
    dispatch({ type: 'pulse', band: state.selectedBand });
  } else if (key === '1') setBand('low');
  else if (key === '2') setBand('mid');
  else if (key === '3') setBand('high');
  else if (key === 'z') {
    const prev = history.pop();
    if (prev) {
      state = prev;
      scene.syncState(state);
      renderHud();
    }
  } else if (key === 'r') loadChamber(chamberIndex);
  else if (key === 'n') loadChamber(chamberIndex + 1);
  else if (key === 'p') loadChamber(chamberIndex - 1);
});

viewport.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).tagName === 'BUTTON') return;
  if (scene.consumeCameraGesture()) return;
  const tile = scene.pickTile(e.clientX, e.clientY);
  if (!tile) return;
  if (canTossTo(state, tile)) {
    dispatch({ type: 'toss', x: tile.x, z: tile.z, band: state.selectedBand });
  }
});

window.addEventListener('resize', () => scene.resize());

loadChamber(0);

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  scene.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
