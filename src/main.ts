function formatAcousticCaption(band: unknown, relayCount: number): string {
  return `[${String(band ?? 'pulse')}] via ${relayCount} relay(s)`;
}
import { advanceVirtualCursor, createInitialPointerState, releasePointerCaptureState, selectMenuOption, setPointerLockState, shouldAllowDomControlClick, updatePointerMove } from './sim/library/pointerAndMenuGuard.ts';
import './style.css';
import { AcousticSynth } from './audio/synth.ts';
import { CHAMBERS } from './levels/chambers.ts';
import { EXPANSION_CHAMBERS } from './levels/expansion.ts';
import { WORLD_LEVELS } from './levels/world-01.ts';
import { ECHO_MANOR } from './levels/manor.ts';
import { GILDED_REACH } from './levels/gildedReach.ts';
import { dailySeed, generateChamber } from './levels/generator.ts';
import { storyForChamber } from './levels/story.ts';
import { createDraftLevel, decodePuzzleFragment, editDraftCell, encodePuzzleFragment, validateDraftLevel } from './levels/editor.ts';
import type { EditorTool } from './levels/editor.ts';
import { RelayScene } from './render/RelayScene.ts';
import { canTossTo, createInitialState, stepGame } from './sim/engine.ts';
import { buildWorldOverview, respawnAtCheckpoint } from './sim/world.ts';
import { parseReplay, ReplayTimeline, serializeReplay } from './sim/replay.ts';
import { inspectRelayNetwork } from './sim/network.ts';
import { journalProgress } from './sim/journal.ts';
import { GamepadInput } from './sim/gamepad.ts';
import { planRoute } from './sim/planner.ts';
import { decodeRelaySave, encodeRelaySave, parseDifficulty, SAVE_KEYS } from './sim/save.ts';
import { applyBeaconRecovery, DIFFICULTY_PRESETS, summarizeSurvival, type DifficultyPreset } from './sim/survival.ts';
import { consumeInventoryItem, createEmptyInventory, grantValidatedReward, purchaseShopItem, sanitizeInventory, SHOP_CATALOG, type PersistentInventoryState } from './sim/inventory.ts';
import { computeShelterBonuses, createInitialShelterState, restAtShelter, sanitizeShelterState, SHELTER_UPGRADES, upgradeShelter, type ShelterState, type ShelterUpgradeId } from './sim/shelter.ts';
import { campaignSummary } from './sim/campaign.ts';
import { gradeClear } from './sim/scoring.ts';
import { availableChallengeCount, earnedChallenges, evaluateChallenges } from './sim/challenges.ts';
import { formatTimeRemaining, levelTimeLimitSeconds, timeIsCritical } from './sim/levelTimer.ts';
import type { Band, GameState, LevelDefinition, PlayerAction } from './sim/types.ts';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app container');
}

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

let currentDifficulty: DifficultyPreset = parseDifficulty(localStorage.getItem('relay-difficulty'));
let inventoryState: PersistentInventoryState = (() => {
  try {
    return sanitizeInventory(JSON.parse(localStorage.getItem('relay-inventory-v2') ?? 'null'));
  } catch {
    return createEmptyInventory();
  }
})();
let shelterState: ShelterState = (() => {
  try {
    return sanitizeShelterState(JSON.parse(localStorage.getItem('relay-shelter-v2') ?? 'null'));
  } catch {
    return createInitialShelterState();
  }
})();

function persistInventory(): void {
  localStorage.setItem('relay-inventory-v2', JSON.stringify(inventoryState));
}

function persistShelter(): void {
  localStorage.setItem('relay-shelter-v2', JSON.stringify(shelterState));
}

function initialOptionsForCurrentProfile() {
  const bonuses = computeShelterBonuses(shelterState, inventoryState);
  return {
    difficulty: currentDifficulty,
    bonusHealth: bonuses.bonusHealth,
    bonusStamina: bonuses.bonusStamina,
    bonusLives: bonuses.bonusLives,
    bonusDecoys: bonuses.bonusDecoys,
    softSolesEquipped: (inventoryState.ownedItems['moss-soles'] ?? 0) > 0,
    beaconTunerEquipped: (inventoryState.ownedItems['beacon-tuner'] ?? 0) > 0,
  };
}

const viewport = document.createElement('div');
viewport.className = 'viewport';
root.appendChild(viewport);

const reticle = document.createElement('div');
reticle.className = 'reticle';
reticle.setAttribute('aria-hidden', 'true');
viewport.appendChild(reticle);

const lookPointer = document.createElement('div');
lookPointer.className = 'look-pointer';
lookPointer.hidden = true;
lookPointer.setAttribute('aria-hidden', 'true');
viewport.appendChild(lookPointer);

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

const tutorial = document.createElement('section');
tutorial.className = 'tutorial-card';
tutorial.setAttribute('role', 'dialog');
tutorial.setAttribute('aria-labelledby', 'tutorial-title');
tutorial.hidden = localStorage.getItem('relay-tutorial-seen') === 'true';
viewport.appendChild(tutorial);

const chapterCard = document.createElement('aside');
chapterCard.className = 'chapter-card';
chapterCard.hidden = true;
viewport.appendChild(chapterCard);
let chapterCardOpen = false;

const outcomePanel = document.createElement('section');
outcomePanel.className = 'outcome-overlay';
outcomePanel.hidden = true;
outcomePanel.setAttribute('role', 'dialog');
outcomePanel.setAttribute('aria-modal', 'true');
outcomePanel.setAttribute('aria-labelledby', 'outcome-title');
viewport.appendChild(outcomePanel);

const challengePanel = document.createElement('aside');
challengePanel.className = 'challenge-panel';
challengePanel.hidden = true;
viewport.appendChild(challengePanel);

const replayPanel = document.createElement('aside');
replayPanel.className = 'replay-panel';
replayPanel.hidden = true;
replayPanel.setAttribute('role', 'dialog');
replayPanel.setAttribute('aria-label', 'Replay theatre');
viewport.appendChild(replayPanel);

const networkPanel = document.createElement('aside');
networkPanel.className = 'network-panel';
networkPanel.hidden = true;
networkPanel.setAttribute('role', 'dialog');
networkPanel.setAttribute('aria-label', 'Relay network map');
viewport.appendChild(networkPanel);

const journalPanel = document.createElement('aside');
journalPanel.className = 'journal-panel';
journalPanel.hidden = true;
journalPanel.setAttribute('role', 'dialog');
journalPanel.setAttribute('aria-label', 'Field journal');
viewport.appendChild(journalPanel);

const plannerPanel = document.createElement('aside');
plannerPanel.className = 'planner-panel';
plannerPanel.hidden = true;
plannerPanel.setAttribute('role', 'dialog');
plannerPanel.setAttribute('aria-label', 'Route planner');
viewport.appendChild(plannerPanel);

const campaignPanel = document.createElement('aside');
campaignPanel.className = 'campaign-panel';
campaignPanel.hidden = true;
campaignPanel.setAttribute('role', 'dialog');
campaignPanel.setAttribute('aria-label', 'Campaign overview');
viewport.appendChild(campaignPanel);

const shelterPanel = document.createElement('aside');
shelterPanel.className = 'shelter-panel';
shelterPanel.hidden = true;
shelterPanel.setAttribute('role', 'dialog');
shelterPanel.setAttribute('aria-label', 'Root-Haven Shelter & Workbench');
viewport.appendChild(shelterPanel);

const tutorialSteps = [
  { title: 'Listen to the chamber', text: 'Your goal is the glowing exit. The sentinel patrols and reacts to sounds it can hear.' },
  { title: 'Move with care', text: 'Use WASD, arrow keys, or a controller. On gamepad, the left stick or D-pad moves, A pulses, B crouches, X waits, Y cycles bands, and LB/RB choose low/high. Moss muffles your footsteps; crouching is silent but costs a turn.' },
  { title: 'Choose an echo band', text: 'Low, mid, and high pulses travel differently. Relays only accept their marked band and may forward a new one.' },
  { title: 'Route the sound', text: 'Pulse with Space or click a reachable tile to toss an echo. Watch the rings and glowing relay links to see where it travels.' },
  { title: 'Read the sentinel', text: 'Amber means it is investigating; red means it has spotted you. Blue relay wardens follow routed echoes, violet blind listeners rely on sound, and green echo hunters detect farther away.' },
  { title: 'Reach the exit before time runs out', text: 'Each chamber has a visible countdown. Reach the exit before it expires; larger worlds receive more time. A wall gives a short low tone when it blocks your step.' },
  { title: 'Clear or retry', text: 'A clear shows your grade and starts the next chamber after five seconds. A caught or timed-out run shows a retry screen, and caught runs can undo the last move.' },
];
let tutorialIndex = 0;

function renderTutorial(): void {
  if (tutorial.hidden) return;
  const step = tutorialSteps[tutorialIndex];
  tutorial.innerHTML = `<span class="tutorial-kicker">FIELD GUIDE · ${tutorialIndex + 1} / ${tutorialSteps.length}</span>
    <h2 id="tutorial-title">${step.title}</h2><p>${step.text}</p>
    <div class="tutorial-actions"><button data-tutorial="back" ${tutorialIndex === 0 ? 'disabled' : ''}>Back</button>
    <button class="active" data-tutorial="next">${tutorialIndex === tutorialSteps.length - 1 ? 'Start exploring' : 'Next'}</button>
    <button data-tutorial="skip">Skip guide</button></div>`;
  tutorial.querySelector('[data-tutorial="back"]')?.addEventListener('click', () => {
    tutorialIndex = Math.max(0, tutorialIndex - 1);
    renderTutorial();
  });
  tutorial.querySelector('[data-tutorial="next"]')?.addEventListener('click', () => {
    if (tutorialIndex < tutorialSteps.length - 1) tutorialIndex += 1;
    else {
      tutorial.hidden = true;
      localStorage.setItem('relay-tutorial-seen', 'true');
    }
    renderTutorial();
  });
  tutorial.querySelector('[data-tutorial="skip"]')?.addEventListener('click', () => {
    tutorial.hidden = true;
    localStorage.setItem('relay-tutorial-seen', 'true');
  });
}

const scene = new RelayScene(viewport);
const viewSettings = JSON.parse(localStorage.getItem('relay-view-settings') ?? '{"sensitivity":1,"distance":2.7}') as { sensitivity: number; distance: number };
scene.configureView(viewSettings);
let lowPowerMode = localStorage.getItem('relay-low-power') === 'true';
scene.configurePerformance(lowPowerMode);
const synth = new AcousticSynth();
synth.muted = localStorage.getItem('relay-muted') === 'true';
synth.setVolume(Number(localStorage.getItem('relay-volume') ?? '0.7'));

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
let installPrompt: InstallPromptEvent | null = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event as InstallPromptEvent;
  renderHud();
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  notice = 'Relay is installed. Your campaign is saved on this device.';
  renderHud();
});
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
      console.warn('Relay offline support could not start.', error);
    });
  });
}

const ALL_CHAMBERS: LevelDefinition[] = [
  ...CHAMBERS,
  ...EXPANSION_CHAMBERS,
  ...WORLD_LEVELS,
  ECHO_MANOR,
  GILDED_REACH,
  generateChamber(dailySeed(), CHAMBERS.length + EXPANSION_CHAMBERS.length + 1),
  generateChamber(224737, CHAMBERS.length + EXPANSION_CHAMBERS.length + 2),
];

let draftLevel = (JSON.parse(localStorage.getItem('relay-custom-draft') ?? 'null') as LevelDefinition | null) ?? createDraftLevel();
let initialChamberIndex = 0;
const linkedPuzzle = decodePuzzleFragment(window.location.hash);
if (linkedPuzzle) {
  draftLevel = linkedPuzzle;
  localStorage.setItem('relay-custom-draft', JSON.stringify(linkedPuzzle));
  ALL_CHAMBERS.push(linkedPuzzle);
  initialChamberIndex = ALL_CHAMBERS.length - 1;
}

let chamberIndex = 0;
let state: GameState = createInitialState(ALL_CHAMBERS[chamberIndex]);
let history: GameState[] = [];
let notice = '';
let replayTimeline: ReplayTimeline | null = null;
let replayTimer: number | null = null;
let roundDeadline: number | null = null;
let roundRemainingMs = 0;
let roundHasStarted = false;
let roundTimer: number | null = null;
let roundResult: 'complete' | 'failed' | null = null;
let outcomeAdvanceTimer: number | null = null;
let outcomeCountdown = 0;
let activeEditorTool: EditorTool = 'wall';
let decoyArmed = false;
const editorPanel = document.createElement('section');
editorPanel.className = 'editor-card';
editorPanel.hidden = true;
editorPanel.setAttribute('aria-labelledby', 'editor-title');
viewport.appendChild(editorPanel);

function activeLevel(): LevelDefinition {
  return ALL_CHAMBERS[chamberIndex] ?? draftLevel;
}

function clearOutcomeAdvance(): void {
  if (outcomeAdvanceTimer !== null) {
    window.clearInterval(outcomeAdvanceTimer);
    outcomeAdvanceTimer = null;
  }
}

function pauseRoundClock(): void {
  if (roundDeadline !== null) {
    roundRemainingMs = Math.max(0, roundDeadline - performance.now());
    roundDeadline = null;
  }
  if (roundTimer !== null) {
    window.clearInterval(roundTimer);
    roundTimer = null;
  }
  synth.stopMusic();
}

function startRoundClock(reset = false): void {
  if (roundTimer !== null) window.clearInterval(roundTimer);
  if (reset || roundRemainingMs <= 0) {
    roundRemainingMs = levelTimeLimitSeconds(activeLevel()) * 1000;
  }
  roundHasStarted = true;
  roundDeadline = performance.now() + roundRemainingMs;
  synth.startMusic();
  let lastShownSecond = Math.ceil(roundRemainingMs / 1000);
  roundTimer = window.setInterval(() => {
    if (roundDeadline === null || roundResult) return;
    roundRemainingMs = Math.max(0, roundDeadline - performance.now());
    if (roundRemainingMs <= 0) {
      roundDeadline = null;
      if (roundTimer !== null) window.clearInterval(roundTimer);
      roundTimer = null;
      showRoundOutcome('failed', 'The time limit expired before you reached the exit.');
      return;
    }
    const seconds = Math.ceil(roundRemainingMs / 1000);
    if (seconds !== lastShownSecond) {
      lastShownSecond = seconds;
      renderHud();
    }
  }, 200);
}

function advanceToNextChamber(): void {
  clearOutcomeAdvance();
  outcomePanel.hidden = true;
  roundResult = null;
  loadChamber(chamberIndex + 1, false);
}

function showRoundOutcome(result: 'complete' | 'failed', reason = ''): void {
  if (roundResult) return;
  pauseRoundClock();
  roundResult = result;
  clearOutcomeAdvance();

  if (result === 'complete') {
    const grade = gradeClear(state);
    outcomeCountdown = 5;
    outcomePanel.innerHTML = `<div class="outcome-card outcome-complete"><span class="outcome-kicker">RESONANCE STABILIZED</span>
      <div class="outcome-emblem" aria-hidden="true">✦</div><h2 id="outcome-title">Chamber cleared</h2>
      <p class="outcome-level">${escapeHtml(state.levelName)}</p>
      <p class="outcome-grade">${escapeHtml(grade.label)} <span>${'★'.repeat(grade.stars)}${'☆'.repeat(3 - grade.stars)}</span></p>
      <p class="outcome-detail">${grade.withinNoise ? 'Noise budget met' : 'Noise budget exceeded'} · ${grade.withinPar ? 'turn par met' : 'turn par exceeded'} · ${state.collectedRelics.length}/${state.relics.length} fragments</p>
      <p class="outcome-countdown">Next chamber starts in <strong data-advance-countdown>${outcomeCountdown}</strong></p>
      <div class="outcome-actions"><button data-outcome-retry>Replay chamber</button><button class="active" data-outcome-continue>Continue now</button></div></div>`;
    outcomePanel.querySelector('[data-outcome-continue]')?.addEventListener('click', advanceToNextChamber);
    outcomePanel.querySelector('[data-outcome-retry]')?.addEventListener('click', () => loadChamber(chamberIndex, false));
    outcomeAdvanceTimer = window.setInterval(() => {
      outcomeCountdown -= 1;
      const countdown = outcomePanel.querySelector('[data-advance-countdown]');
      if (countdown) countdown.textContent = String(Math.max(0, outcomeCountdown));
      if (outcomeCountdown <= 0) advanceToNextChamber();
    }, 1000);
  } else {
    const canUndo = history.length > 0 && state.status === 'caught';
    const canRespawn = state.isWorld && Boolean(state.activeCheckpointPos) && state.status === 'caught';
    outcomePanel.innerHTML = `<div class="outcome-card outcome-failed"><span class="outcome-kicker">SIGNAL LOST</span>
      <div class="outcome-emblem" aria-hidden="true">×</div><h2 id="outcome-title">Chamber failed</h2>
      <p class="outcome-level">${escapeHtml(state.levelName)}</p><p class="outcome-detail">${escapeHtml(reason || 'A sentinel caught your signal.')}</p>
      <p class="outcome-detail">${canUndo ? 'Undo your last move and try another route, or retry the chamber.' : canRespawn ? 'Return to your last Beacon or retry the world.' : 'Retry the chamber and try a different route.'}</p>
      <div class="outcome-actions"><button data-outcome-retry>Retry chamber</button>
      ${canUndo ? '<button data-outcome-undo>Undo last move</button>' : ''}
      ${canRespawn ? '<button data-outcome-respawn>Respawn at Beacon</button>' : ''}</div></div>`;
    outcomePanel.querySelector('[data-outcome-retry]')?.addEventListener('click', () => loadChamber(chamberIndex, false));
    outcomePanel.querySelector('[data-outcome-undo]')?.addEventListener('click', () => {
      const previous = history.pop();
      if (!previous) return;
      outcomePanel.hidden = true;
      roundResult = null;
      state = previous;
      scene.syncState(state);
      startRoundClock(false);
      renderHud();
    });
    outcomePanel.querySelector('[data-outcome-respawn]')?.addEventListener('click', () => {
      outcomePanel.hidden = true;
      roundResult = null;
      state = respawnAtCheckpoint(state);
      scene.syncState(state);
      startRoundClock(false);
      renderHud();
    });
  }

  outcomePanel.hidden = false;
  outcomePanel.querySelector<HTMLButtonElement>('button')?.focus();
}

function drawEditor(): void {
  const tools: [EditorTool, string][] = [
    ['wall', 'Wall'], ['floor', 'Floor'], ['moss', 'Moss'], ['crystal', 'Crystal'],
    ['water', 'Water'], ['fragile', 'Brittle'], ['relic', 'Fragment'], ['exit', 'Exit'], ['player', 'Player'], ['relay', 'Relay'],
    ['sentinel', 'Listener'], ['warden', 'Relay Warden'], ['blind', 'Blind'], ['hunter', 'Echo Hunter'],
  ];
  editorPanel.innerHTML = `<div class="editor-heading"><div><span>PUZZLE WORKSHOP</span><h2 id="editor-title">Build a chamber</h2></div><button data-editor="close" aria-label="Close workshop">×</button></div>
    <label class="editor-name">Chamber name <input id="editor-name" maxlength="48" value="${escapeHtml(draftLevel.name)}" /></label>
    <p class="editor-help">Choose a brush, then tap a tile. Place a player, relay, one sentinel archetype and exactly one exit. Listeners hear direct echoes, wardens hear routed echoes, blind listeners use sound only, and hunters detect at longer range. Fragments are optional.</p>
    <div class="editor-tools">${tools.map(([id, label]) => `<button data-tool="${id}" class="${activeEditorTool === id ? 'active' : ''}">${label}</button>`).join('')}</div>
    <div class="editor-grid" style="--editor-columns:${draftLevel.width}">${draftLevel.rows.map((row, z) => [...row].map((cell, x) => {
      const mark = draftLevel.playerStart.x === x && draftLevel.playerStart.z === z ? 'P'
        : draftLevel.relays.some((relay) => relay.x === x && relay.z === z) ? 'R'
          : draftLevel.sentinels.some((sentinel) => sentinel.patrol[0]?.x === x && sentinel.patrol[0]?.z === z)
            ? draftLevel.sentinels.find((sentinel) => sentinel.patrol[0]?.x === x && sentinel.patrol[0]?.z === z)?.archetype?.slice(0, 1).toUpperCase() ?? 'S'
            : draftLevel.relics?.some((point) => point.x === x && point.z === z) ? '✦' : cell;
      return `<button data-cell="${x},${z}" aria-label="Row ${z + 1}, column ${x + 1}: ${mark}">${mark}</button>`;
    }).join('')).join('')}</div>
    <div class="editor-footer"><button data-editor="reset">Reset draft</button><button data-editor="share">Copy share link</button><button data-editor="play" class="active">Save & playtest</button></div>
    <div class="editor-errors" aria-live="polite"></div>`;
  editorPanel.querySelector<HTMLInputElement>('#editor-name')?.addEventListener('change', (event) => {
    draftLevel.name = (event.currentTarget as HTMLInputElement).value.trim() || 'Mycelium Workshop';
    localStorage.setItem('relay-custom-draft', JSON.stringify(draftLevel));
  });
  editorPanel.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((button) => button.addEventListener('click', () => {
    activeEditorTool = button.dataset.tool as EditorTool;
    drawEditor();
  }));
  editorPanel.querySelectorAll<HTMLButtonElement>('[data-cell]').forEach((button) => button.addEventListener('click', () => {
    const [x, z] = (button.dataset.cell ?? '').split(',').map(Number);
    draftLevel = editDraftCell(draftLevel, x, z, activeEditorTool);
    localStorage.setItem('relay-custom-draft', JSON.stringify(draftLevel));
    drawEditor();
  }));
  editorPanel.querySelector('[data-editor="close"]')?.addEventListener('click', () => { editorPanel.hidden = true; });
  editorPanel.querySelector('[data-editor="reset"]')?.addEventListener('click', () => {
    draftLevel = createDraftLevel();
    localStorage.setItem('relay-custom-draft', JSON.stringify(draftLevel));
    drawEditor();
  });
  editorPanel.querySelector('[data-editor="share"]')?.addEventListener('click', async () => {
    const errors = validateDraftLevel(draftLevel);
    const errorsNode = editorPanel.querySelector('.editor-errors');
    if (errors.length) {
      if (errorsNode) errorsNode.textContent = errors.join(' ');
      return;
    }
    const link = `${window.location.origin}${window.location.pathname}${encodePuzzleFragment(draftLevel)}`;
    try {
      await navigator.clipboard.writeText(link);
      notice = 'Puzzle link copied. Anyone opening it can play this chamber.';
      renderHud();
    } catch {
      if (errorsNode) errorsNode.textContent = `Copy this link: ${link}`;
    }
  });
  editorPanel.querySelector('[data-editor="play"]')?.addEventListener('click', () => {
    const errors = validateDraftLevel(draftLevel);
    const errorsNode = editorPanel.querySelector('.editor-errors');
    if (errors.length) {
      if (errorsNode) errorsNode.textContent = errors.join(' ');
      return;
    }
    const custom = { ...draftLevel, id: 'custom-workshop' };
    const existing = ALL_CHAMBERS.findIndex((chamber) => chamber.id === custom.id);
    if (existing >= 0) ALL_CHAMBERS[existing] = custom;
    else ALL_CHAMBERS.push(custom);
    editorPanel.hidden = true;
    loadChamber(ALL_CHAMBERS.findIndex((chamber) => chamber.id === custom.id));
  });
}
drawEditor();
const settingsPanel = document.createElement('section');
settingsPanel.className = 'settings-card';
settingsPanel.hidden = true;
settingsPanel.setAttribute('aria-labelledby', 'settings-title');
settingsPanel.innerHTML = `<div class="settings-heading"><h2 id="settings-title">View & touch settings</h2><button aria-label="Close settings">×</button></div>
  <label for="look-sensitivity">Look sensitivity <output>${viewSettings.sensitivity.toFixed(1)}×</output></label>
  <input id="look-sensitivity" type="range" min="0.4" max="2.2" step="0.1" value="${viewSettings.sensitivity}" />
  <label for="camera-distance">Camera distance <output>${viewSettings.distance.toFixed(1)}</output></label>
  <input id="camera-distance" type="range" min="2.1" max="5.2" step="0.1" value="${viewSettings.distance}" />
  <label for="audio-volume">Sound volume <output>${Math.round(synth.volume * 100)}%</output></label>
  <input id="audio-volume" type="range" min="0" max="1" step="0.05" value="${synth.volume}" />
  <label for="difficulty-select">Survival difficulty</label>
  <select id="difficulty-select" aria-label="Survival difficulty">
    <option value="explorer" ${currentDifficulty === 'explorer' ? 'selected' : ''}>Explorer (Story · 4 HP · No permanent loss)</option>
    <option value="surveyor" ${currentDifficulty === 'surveyor' ? 'selected' : ''}>Surveyor (Standard · 3 HP · 3 Lives)</option>
    <option value="ironroot" ${currentDifficulty === 'ironroot' ? 'selected' : ''}>Ironroot (Hardcore · 2 HP · 2 Lives)</option>
  </select>
  <label class="settings-toggle" for="low-power-mode"><span>Low-power graphics</span><input id="low-power-mode" type="checkbox" ${lowPowerMode ? 'checked' : ''} /></label>
  <p class="settings-hint">Reduces render resolution and disables dynamic shadows for slower devices.</p>
  <div class="settings-backups"><button id="export-save">Copy save backup</button><button id="import-save">Import save backup</button></div>
  <p id="save-backup-status">Backups include campaign records, challenges, fragments, and device preferences.</p>
  <p>On mobile, drag to look, pinch to zoom, and use the directional pad to move.</p>`;
viewport.appendChild(settingsPanel);
settingsPanel.querySelector('button')?.addEventListener('click', () => { settingsPanel.hidden = true; });
settingsPanel.querySelector<HTMLInputElement>('#look-sensitivity')?.addEventListener('input', (event) => {
  viewSettings.sensitivity = Number((event.currentTarget as HTMLInputElement).value);
  scene.configureView({ sensitivity: viewSettings.sensitivity });
  localStorage.setItem('relay-view-settings', JSON.stringify(viewSettings));
  settingsPanel.querySelector('label[for="look-sensitivity"] output')!.textContent = `${viewSettings.sensitivity.toFixed(1)}×`;
});
settingsPanel.querySelector<HTMLInputElement>('#camera-distance')?.addEventListener('input', (event) => {
  viewSettings.distance = Number((event.currentTarget as HTMLInputElement).value);
  scene.configureView({ distance: viewSettings.distance });
  localStorage.setItem('relay-view-settings', JSON.stringify(viewSettings));
  settingsPanel.querySelector('label[for="camera-distance"] output')!.textContent = viewSettings.distance.toFixed(1);
});
settingsPanel.querySelector<HTMLInputElement>('#audio-volume')?.addEventListener('input', (event) => {
  synth.setVolume(Number((event.currentTarget as HTMLInputElement).value));
  localStorage.setItem('relay-volume', String(synth.volume));
  settingsPanel.querySelector('label[for="audio-volume"] output')!.textContent = `${Math.round(synth.volume * 100)}%`;
});
settingsPanel.querySelector<HTMLSelectElement>('#difficulty-select')?.addEventListener('change', (event) => {
  currentDifficulty = parseDifficulty((event.currentTarget as HTMLSelectElement).value);
  localStorage.setItem('relay-difficulty', currentDifficulty);
  notice = `Difficulty set to ${DIFFICULTY_PRESETS[currentDifficulty].label}.`;
  loadChamber(chamberIndex, false);
});
settingsPanel.querySelector<HTMLInputElement>('#low-power-mode')?.addEventListener('change', (event) => {
  lowPowerMode = (event.currentTarget as HTMLInputElement).checked;
  localStorage.setItem('relay-low-power', String(lowPowerMode));
  scene.configurePerformance(lowPowerMode);
});
settingsPanel.querySelector<HTMLButtonElement>('#export-save')?.addEventListener('click', async () => {
  const values = Object.fromEntries(SAVE_KEYS.map((key) => [key, localStorage.getItem(key)]));
  try {
    const raw = encodeRelaySave(values);
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(raw);
      settingsPanel.querySelector('#save-backup-status')!.textContent = 'Save backup copied to clipboard.';
    } else {
      window.prompt('Copy your Relay save backup:', raw);
    }
  } catch (error) {
    settingsPanel.querySelector('#save-backup-status')!.textContent = error instanceof Error ? error.message : 'Could not create backup.';
  }
});
settingsPanel.querySelector<HTMLButtonElement>('#import-save')?.addEventListener('click', () => {
  const raw = window.prompt('Paste a Relay save backup:');
  if (!raw) return;
  try {
    const backup = decodeRelaySave(raw);
    if (!window.confirm('Replace this device’s Relay progress and view settings with the backup?')) return;
    for (const key of SAVE_KEYS) {
      const value = backup.records[key];
      if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    }
    window.location.reload();
  } catch (error) {
    settingsPanel.querySelector('#save-backup-status')!.textContent = error instanceof Error ? error.message : 'Invalid save backup.';
  }
});

function stopReplayTheatre(close = true): void {
  if (replayTimer !== null) window.clearInterval(replayTimer);
  replayTimer = null;
  if (close) {
    replayTimeline = null;
    replayPanel.hidden = true;
  }
}

function seekReplayFrame(index: number): void {
  if (!replayTimeline) return;
  state = replayTimeline.seek(index);
  history = [];
  scene.syncState(state);
  notice = `Replay frame ${replayTimeline.index}/${replayTimeline.total}${state.status === 'won' ? ' · chamber cleared' : state.status === 'caught' ? ' · detected' : ''}.`;
  renderHud();
}

function startReplayTheatre(level: LevelDefinition, actions: PlayerAction[]): void {
  stopReplayTheatre();
  replayTimeline = new ReplayTimeline(level, actions);
  state = replayTimeline.state;
  history = [];
  scene.buildBoard(state);
  scene.syncState(state);
  replayPanel.hidden = false;
  notice = `Replay ready · ${actions.length} actions.`;
  renderHud();
}

function renderReplayTheatre(): void {
  if (!replayTimeline) {
    replayPanel.hidden = true;
    return;
  }
  replayPanel.hidden = false;
  const timeline = replayTimeline;
  const finished = timeline.index >= timeline.total;
  replayPanel.innerHTML = `<div class="replay-heading"><div><span>REPLAY THEATRE</span><h2>${escapeHtml(timeline.level.name)}</h2></div><button data-replay-close aria-label="Close replay">×</button></div>
    <p>Inspect every move and echo from this deterministic run.</p>
    <label class="replay-range">Action <output>${timeline.index}</output> / ${timeline.total}<input data-replay-range type="range" min="0" max="${timeline.total}" value="${timeline.index}" aria-label="Replay action frame" /></label>
    <div class="replay-controls"><button data-replay-prev ${timeline.index === 0 ? 'disabled' : ''}>◀ Back</button><button class="active" data-replay-play>${replayTimer === null ? (finished ? '↺ Replay' : '▶ Play') : 'Ⅱ Pause'}</button><button data-replay-next ${finished ? 'disabled' : ''}>Next ▶</button></div>
    <small>Frame ${timeline.index} of ${timeline.total} · ${state.status}</small>`;
  replayPanel.querySelector<HTMLButtonElement>('[data-replay-close]')?.addEventListener('click', () => {
    stopReplayTheatre();
    notice = 'Replay theatre closed.';
    renderHud();
  });
  replayPanel.querySelector<HTMLInputElement>('[data-replay-range]')?.addEventListener('change', (event) => {
    seekReplayFrame(Number((event.currentTarget as HTMLInputElement).value));
  });
  replayPanel.querySelector<HTMLButtonElement>('[data-replay-prev]')?.addEventListener('click', () => seekReplayFrame(timeline.index - 1));
  replayPanel.querySelector<HTMLButtonElement>('[data-replay-next]')?.addEventListener('click', () => seekReplayFrame(timeline.index + 1));
  replayPanel.querySelector<HTMLButtonElement>('[data-replay-play]')?.addEventListener('click', () => {
    if (replayTimer !== null) {
      stopReplayTheatre(false);
      renderHud();
      return;
    }
    if (timeline.index >= timeline.total) seekReplayFrame(0);
    replayTimer = window.setInterval(() => {
      if (!replayTimeline || replayTimeline.index >= replayTimeline.total) {
        stopReplayTheatre(false);
        renderHud();
        return;
      }
      seekReplayFrame(replayTimeline.index + 1);
      if (replayTimeline.index >= replayTimeline.total) {
        stopReplayTheatre(false);
        renderHud();
      }
    }, 520);
    renderHud();
  });
}

function loadChamber(idx: number, showFieldRecord = true): void {
  clearOutcomeAdvance();
  pauseRoundClock();
  roundResult = null;
  outcomePanel.hidden = true;
  stopReplayTheatre();
  chamberIndex = (idx + ALL_CHAMBERS.length) % ALL_CHAMBERS.length;
  state = createInitialState(ALL_CHAMBERS[chamberIndex], initialOptionsForCurrentProfile());
  history = [];
  notice = '';
  roundHasStarted = false;
  chapterCardOpen = showFieldRecord;
  if (showFieldRecord) {
    const story = storyForChamber(state.levelId, state.levelName);
    chapterCard.innerHTML = `<span>FIELD RECORD · CHAMBER ${String(chamberIndex + 1).padStart(2, '0')}</span>
      <h2>${escapeHtml(story.title)}</h2><p>${escapeHtml(story.logline)}</p><strong>OBJECTIVE</strong><p>${escapeHtml(story.objective)}</p>
      <button class="active" aria-label="Dismiss field record">Enter chamber</button>`;
    chapterCard.querySelector('button')?.addEventListener('click', () => {
      chapterCardOpen = false;
      chapterCard.hidden = true;
      startRoundClock(false);
    });
  }
  scene.buildBoard(state);
  scene.syncState(state);
  roundRemainingMs = levelTimeLimitSeconds(activeLevel()) * 1000;
  if (!showFieldRecord) startRoundClock(false);
  renderHud();
}

function dispatch(action: PlayerAction): void {
  if (replayTimeline || roundResult || chapterCardOpen) return;
  if (roundDeadline === null) startRoundClock(false);
  const currentLevel = ALL_CHAMBERS[chamberIndex] ?? draftLevel;
  const next = stepGame(state, action, currentLevel);
  if (next === state) {
    if (action.type === 'move') {
      const destination = state.tiles[state.player.z + action.dz]?.[state.player.x + action.dx];
      if (destination === undefined || destination === 'wall' || destination === 'void') {
        synth.playBlocked();
        notice = 'A wall blocks that step.';
        renderHud();
      }
    }
    return;
  }
  const foundFragment = next.collectedRelics.length > state.collectedRelics.length;
  if (foundFragment) {
    const latestKey = next.collectedRelics[next.collectedRelics.length - 1];
    const fragReward = grantValidatedReward(inventoryState, `relic:${next.levelId}:${latestKey}`, 8);
    if (fragReward.granted) {
      inventoryState = fragReward.inventory;
      persistInventory();
    }
  }
  history.push(state);
  state = next;
  notice = '';
  scene.syncState(state);

  for (const ev of state.lastEvents) {
    synth.playBand(ev.band, ev.viaRelayIds.length > 0, ev.viaRelayIds.length);
  let lastAcousticCaption = '';
    lastAcousticCaption = formatAcousticCaption(ev.band, ev.viaRelayIds.length);
    void lastAcousticCaption;
  }
  if (state.status === 'won' || state.status === 'caught') {
    synth.playOutcome(state.status);
  }
  if (state.status === 'won') {
    const key = 'relay-campaign-v1';
    const progress = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, number>;
    progress[state.levelId] = Math.min(progress[state.levelId] ?? Infinity, state.turn);
    localStorage.setItem(key, JSON.stringify(progress));
    const grades = JSON.parse(localStorage.getItem('relay-campaign-grades') ?? '{}') as Record<string, number>;
    grades[state.levelId] = Math.max(grades[state.levelId] ?? 0, gradeClear(state).stars);
    localStorage.setItem('relay-campaign-grades', JSON.stringify(grades));
    const fragments = JSON.parse(localStorage.getItem('relay-fragment-records') ?? '{}') as Record<string, number>;
    fragments[state.levelId] = Math.max(fragments[state.levelId] ?? 0, state.collectedRelics.length);
    localStorage.setItem('relay-fragment-records', JSON.stringify(fragments));
    const challengeRecords = JSON.parse(localStorage.getItem('relay-challenge-records') ?? '{}') as Record<string, string[]>;
    challengeRecords[state.levelId] = [...new Set([...(challengeRecords[state.levelId] ?? []), ...earnedChallenges(state)])];
    localStorage.setItem('relay-challenge-records', JSON.stringify(challengeRecords));
    const bonuses = computeShelterBonuses(shelterState, inventoryState);
    const clearYield = (state.isWorld ? 30 : 12) + gradeClear(state).stars * 3 + bonuses.clearShardBonus;
    const clearReward = grantValidatedReward(inventoryState, `clear:${state.levelId}`, clearYield);
    if (clearReward.granted) {
      inventoryState = clearReward.inventory;
      persistInventory();
    }
  } else if (state.lastEvents.length > 0) {
    const relayNames = state.lastEvents.flatMap((event) => event.viaRelayIds);
    const investigating = state.sentinels.some((sentinel) => sentinel.mode === 'investigate');
    notice = relayNames.length > 0
      ? `Echo forwarded by ${[...new Set(relayNames)].join(', ')}${investigating ? ' · sentinel investigating' : ''}.`
      : `Pulse travelled ${state.lastEvents.length} sound path${state.lastEvents.length === 1 ? '' : 's'}${investigating ? ' · sentinel investigating' : ''}.`;
  }
  if (next.isWorld && next.currentRegionId && next.currentRegionId !== state.currentRegionId) {
    const region = currentLevel.regions?.find((r) => r.id === next.currentRegionId);
    if (region) { notice = `Entered ${region.name} · ${region.summary}`; synth.playDiscovery(); }
  }
  if (next.isWorld && next.activatedCheckpointIds.length > state.activatedCheckpointIds.length) {
    notice = 'Resonance Beacon attuned · regional checkpoint saved.';
    synth.playBeacon();
  }
  if (foundFragment) notice = `Resonance fragment recovered · ${state.collectedRelics.length}/${state.relics.length} found in this chamber.`;
  if (action.type === 'crouch' && state.status !== 'caught') notice = state.playerCrouched ? 'Crouched · movement is quiet and harder to spot.' : 'Standing · full movement speed and visibility.';
  if (state.status === 'won') showRoundOutcome('complete');
  else if (state.status === 'caught') showRoundOutcome('failed', 'A sentinel detected and caught you.');
  renderHud();
}

function renderChallenges(): void {
  if (challengePanel.hidden) return;
  const results = evaluateChallenges(state);
  const saved = JSON.parse(localStorage.getItem('relay-challenge-records') ?? '{}') as Record<string, string[]>;
  const best = new Set(saved[state.levelId] ?? []);
  const available = results.filter((challenge) => challenge.target > 0 || !['full-chorus', 'field-archivist'].includes(challenge.id));
  challengePanel.innerHTML = `<div class="challenge-heading"><div><span>FIELD CHALLENGES</span><h2>Chamber mastery</h2></div><button data-challenge-close aria-label="Close challenges">×</button></div>
    <p class="challenge-intro">Earn permanent marks by clearing this chamber with a different route or restraint.</p>
    <div class="challenge-list">${available.map((challenge) => {
      const recorded = best.has(challenge.id);
      const earnedNow = state.status === 'won' && challenge.met;
      const status = recorded || earnedNow ? 'Earned' : challenge.met ? 'Ready' : 'In progress';
      return `<article class="challenge-item ${recorded || earnedNow ? 'challenge-earned' : ''}"><div><strong>${escapeHtml(challenge.title)}</strong><span>${escapeHtml(status)}</span></div><p>${escapeHtml(challenge.description)}</p><small>${escapeHtml(challenge.progressLabel)}</small></article>`;
    }).join('')}</div>`;
  challengePanel.querySelector('[data-challenge-close]')?.addEventListener('click', () => { challengePanel.hidden = true; });
}

function renderNetwork(): void {
  if (networkPanel.hidden) return;
  const graph = inspectRelayNetwork(state);
  const positions = new Map(graph.nodes.map((node) => [node.id, { x: 92 + node.depth * 170, y: 54 + node.row * 96 }]));
  const status = (node: typeof graph.nodes[number]) => node.overloaded ? 'Overloaded' : node.cooldown > 0 ? `Cooling ${node.cooldown}` : node.active ? 'Echo active' : 'Listening';
  const warnings = [
    graph.cycles.length ? `${graph.cycles.length} relay${graph.cycles.length === 1 ? '' : 's'} in a feedback loop` : '',
    graph.disconnected.length ? `${graph.disconnected.length} relay${graph.disconnected.length === 1 ? '' : 's'} unreachable from a source` : '',
  ].filter(Boolean);
  networkPanel.innerHTML = `<div class="network-heading"><div><span>ACOUSTIC ROUTING</span><h2>Relay network</h2></div><button data-network-close aria-label="Close relay network">×</button></div>
    <p class="network-intro">Selected input: <strong>${state.selectedBand}</strong>. Choose a relay to tune its accepted band.</p>
    ${graph.nodes.length ? `<div class="network-canvas"><svg viewBox="0 0 ${graph.width} ${graph.height}" role="img" aria-label="Relay links for ${escapeHtml(state.levelName)}">
      ${graph.edges.map((edge) => { const from = positions.get(edge.from)!; const to = positions.get(edge.to)!; return `<line class="network-edge ${edge.compatible ? 'compatible' : 'mismatch'} ${edge.active ? 'active' : ''}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" />`; }).join('')}
      ${graph.nodes.map((node) => { const point = positions.get(node.id)!; return `<g class="network-node ${node.selectedInput ? 'selected' : ''} ${node.overloaded ? 'overloaded' : ''}" transform="translate(${point.x - 62},${point.y - 28})" tabindex="0" role="button" data-relay-band="${node.accepts}" aria-label="${escapeHtml(node.id)} accepts ${node.accepts}, emits ${node.emits}. ${status(node)}">
        <rect width="124" height="56" rx="11" /><text class="node-id" x="10" y="17">${escapeHtml(node.id)}</text><text x="10" y="34">${node.accepts} → ${node.emits}</text><text class="node-status" x="10" y="48">${status(node)}</text></g>`; }).join('')}
    </svg></div>` : '<p class="network-empty">No relays are present in this chamber.</p>'}
    ${warnings.length ? `<p class="network-warning">${warnings.map(escapeHtml).join(' · ')}</p>` : '<p class="network-legend">Solid mint links match the outgoing and accepted bands. Dashed links change bands.</p>'}`;
  networkPanel.querySelector('[data-network-close]')?.addEventListener('click', () => { networkPanel.hidden = true; });
  networkPanel.querySelectorAll<SVGGElement>('[data-relay-band]').forEach((node) => {
    const tune = () => setBand(node.dataset.relayBand as Band);
    node.addEventListener('click', tune);
    node.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); tune(); } });
  });
}

function renderJournal(): void {
  if (journalPanel.hidden) return;
  const records = JSON.parse(localStorage.getItem('relay-fragment-records') ?? '{}') as Record<string, number>;
  const progress = journalProgress(Object.values(records).reduce((total, count) => total + (Number.isFinite(count) ? count : 0), 0));
  journalPanel.innerHTML = `<div class="journal-heading"><div><span>RECOVERED ARCHIVE</span><h2>Field journal</h2></div><button data-journal-close aria-label="Close field journal">×</button></div>
    <div class="journal-progress"><strong>${progress.unlocked.length} / ${progress.total}</strong><span>${progress.next ? `${progress.remaining} more fragment${progress.remaining === 1 ? '' : 's'} to recover` : 'Archive complete'}</span></div>
    <div class="journal-entries">${Array.from({ length: progress.total }, (_, index) => {
      const entry = progress.unlocked[index];
      return entry ? `<article class="journal-entry"><span>${escapeHtml(entry.source)}</span><h3>${escapeHtml(entry.title)}</h3><p>${escapeHtml(entry.text)}</p></article>`
        : `<article class="journal-entry journal-locked" aria-label="Undiscovered note"><span>UNRECOVERED · ${String(index + 1).padStart(2, '0')}</span><h3>Signal incomplete</h3><p>Collect more resonance fragments to restore this field note.</p></article>`;
    }).join('')}</div>`;
  journalPanel.querySelector('[data-journal-close]')?.addEventListener('click', () => { journalPanel.hidden = true; });
}

function renderPlanner(): void {
  if (plannerPanel.hidden) return;
  if (state.isWorld) {
    const level = ALL_CHAMBERS[chamberIndex] ?? draftLevel;
    const overview = buildWorldOverview(level, state);
    plannerPanel.innerHTML = `<div class="planner-heading"><div><span>WORLD ATLAS · ${overview.totalTiles} TILES (${overview.activeChunksCount}/${overview.totalChunks} CHUNKS)</span><h2>${escapeHtml(state.levelName)}</h2></div><button data-planner-close aria-label="Close world atlas">×</button></div>
      <p class="planner-summary">Region: <strong>${escapeHtml(overview.currentRegion?.name ?? 'Unknown')}</strong> · Discovered <strong>${overview.discoveredCount}/${overview.totalRegions}</strong> districts${overview.nextWaypoint ? ` · Waypoint: <strong>${escapeHtml(overview.nextWaypoint.label)}</strong> (${overview.nextWaypoint.distance} tiles)` : ''}</p>
      <div class="challenge-list">
        ${overview.regions.map((entry) => `<article class="challenge-item ${entry.current ? 'challenge-earned' : ''}">
          <div><strong>${escapeHtml(entry.region.name)}</strong><span>${entry.current ? 'Current' : entry.discovered ? 'Discovered' : 'Uncharted'}</span></div>
          <p>${escapeHtml(entry.region.summary)}</p>
          <small>Recommended band: ${entry.region.recommendedBand.toUpperCase()} · Landmarks: ${entry.landmarksTotal}</small>
        </article>`).join('')}
      </div>
      <p class="planner-legend"><span>Objectives: ${overview.objectives.filter((o) => o.completed).length}/${overview.objectives.length} complete</span><span>Checkpoints: ${state.activatedCheckpointIds.length}/${overview.checkpoints.length}</span></p>`;
    plannerPanel.querySelector('[data-planner-close]')?.addEventListener('click', () => { plannerPanel.hidden = true; });
    return;
  }
  const plan = planRoute(state);
  const pathKeys = new Set(plan.path.map(({ x, z }) => `${x},${z}`));
  const sentinelKeys = new Set(state.sentinels.map(({ x, z }) => `${x},${z}`));
  plannerPanel.innerHTML = `<div class="planner-heading"><div><span>TACTICAL OVERVIEW</span><h2>Quiet route</h2></div><button data-planner-close aria-label="Close route planner">×</button></div>
    ${plan.blocked ? '<p class="planner-summary planner-blocked">No traversable path to the exit in this chamber.</p>' : `<p class="planner-summary">Suggested route: <strong>${plan.turns} turns</strong> · ${plan.risk ? `<span class="route-risk">${plan.risk} sentinel-risk tiles</span>` : 'no nearby sentinel tiles'} · ${plan.fragileTiles} brittle tiles.</p>`}
    <div class="planner-map" style="--map-columns:${state.width}" role="img" aria-label="Chamber map with suggested route">${state.tiles.map((row, z) => row.map((tile, x) => {
      const cellKey = `${x},${z}`;
      const player = state.player.x === x && state.player.z === z;
      const sentinel = sentinelKeys.has(cellKey);
      const marker = player ? 'P' : sentinel ? 'S' : tile === 'exit' ? 'E' : pathKeys.has(cellKey) ? '·' : tile === 'wall' ? '■' : tile === 'water' ? '≈' : tile === 'fragile' ? '◇' : tile === 'crystal' ? '✦' : tile === 'moss' ? 'm' : '';
      const classes = ['planner-cell', tile, pathKeys.has(cellKey) ? 'on-route' : '', sentinel ? 'sentinel' : '', player ? 'player' : ''].filter(Boolean).join(' ');
      return `<span class="${classes}" aria-hidden="true">${marker}</span>`;
    }).join('')).join('')}</div>
    <p class="planner-legend"><span>P you</span><span>E exit</span><span>S sentinel</span><span>◇ brittle floor</span><span>Mint path is suggested</span></p>`;
  plannerPanel.querySelector('[data-planner-close]')?.addEventListener('click', () => { plannerPanel.hidden = true; });
}

function readRecord<T extends Record<string, unknown>>(key: string): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as T : {} as T;
  } catch { return {} as T; }
}

function renderCampaign(): void {
  if (campaignPanel.hidden) return;
  const summary = campaignSummary(ALL_CHAMBERS, {
    clears: readRecord<Record<string, number>>('relay-campaign-v1'),
    grades: readRecord<Record<string, number>>('relay-campaign-grades'),
    fragments: readRecord<Record<string, number>>('relay-fragment-records'),
    challenges: readRecord<Record<string, string[]>>('relay-challenge-records'),
    challengeTargets: Object.fromEntries(ALL_CHAMBERS.map((level) => [level.id, availableChallengeCount(createInitialState(level))])),
  });
  campaignPanel.innerHTML = `<div class="campaign-heading"><div><span>EXPEDITION RECORD</span><h2>Campaign overview</h2></div><button data-campaign-close aria-label="Close campaign overview">×</button></div>
    <div class="campaign-progress"><strong>${summary.cleared} / ${summary.totalStages}</strong><span>chambers cleared</span><div class="campaign-track"><i style="width:${summary.completionPercent}%"></i></div></div>
    <div class="campaign-metrics"><div><strong>${summary.stars}/${summary.maxStars}</strong><span>stars</span></div><div><strong>${summary.fragmentsFound}/${summary.fragmentsTotal}</strong><span>fragments</span></div><div><strong>${summary.medals}/${summary.medalsTotal}</strong><span>challenge marks</span></div></div>
    <div class="campaign-stage-list" aria-label="Campaign chambers">${summary.stages.map((stage, index) => `<button class="campaign-stage ${stage.cleared ? 'cleared' : ''}" data-stage-index="${index}" aria-label="Open ${escapeHtml(stage.name)}${stage.cleared ? ', cleared' : ', not cleared'}">
      <span class="campaign-stage-index">${String(index + 1).padStart(2, '0')}</span><span class="campaign-stage-name">${escapeHtml(stage.name)}</span><span class="campaign-stage-score">${'★'.repeat(stage.stars)}${'☆'.repeat(3 - stage.stars)} · ✦ ${stage.fragmentsFound}/${stage.fragmentsTotal} · ◈ ${stage.medals}/${stage.medalsTotal}</span></button>`).join('')}</div>`;
  campaignPanel.querySelector('[data-campaign-close]')?.addEventListener('click', () => { campaignPanel.hidden = true; });
  campaignPanel.querySelectorAll<HTMLButtonElement>('[data-stage-index]').forEach((button) => button.addEventListener('click', () => {
    campaignPanel.hidden = true;
    loadChamber(Number(button.dataset.stageIndex));
  }));
}

function renderShelter(): void {
  if (shelterPanel.hidden) return;
  const summary = campaignSummary(ALL_CHAMBERS, {
    clears: readRecord<Record<string, number>>('relay-campaign-v1'),
    grades: readRecord<Record<string, number>>('relay-campaign-grades'),
    fragments: readRecord<Record<string, number>>('relay-fragment-records'),
    challenges: readRecord<Record<string, string[]>>('relay-challenge-records'),
    challengeTargets: Object.fromEntries(ALL_CHAMBERS.map((level) => [level.id, availableChallengeCount(createInitialState(level))])),
  });
  const patchesOwned = inventoryState.ownedItems['field-patch'] ?? 0;

  shelterPanel.innerHTML = `<div class="shelter-heading">
      <div><span>ROOT-HAVEN SAFEHOUSE</span><h2>Surveyor Shelter & Workbench</h2></div>
      <button data-shelter-close aria-label="Close shelter">×</button>
    </div>
    <div class="shelter-summary">
      <div><strong>${inventoryState.shards}</strong><span>Spore Shards</span></div>
      <div><strong>${summary.fragmentsFound}/${summary.fragmentsTotal}</strong><span>Archive Relics</span></div>
      <div><strong>${shelterState.restCount}</strong><span>Expedition Rests</span></div>
      <div><strong>${DIFFICULTY_PRESETS[currentDifficulty].label.split(' ')[0]}</strong><span>Difficulty</span></div>
    </div>
    <div class="shelter-actions">
      <button class="active" data-shelter-rest>Rest & Restore Vitals</button>
      <button data-use-patch ${patchesOwned <= 0 || (state.health >= state.maxHealth && state.stamina >= state.maxStamina) ? 'disabled' : ''}>Use Field Patch (${patchesOwned})</button>
      <button data-shelter-leave>Return to Expedition</button>
    </div>
    <h3>Shelter Upgrades</h3>
    <div class="shelter-grid">
      ${SHELTER_UPGRADES.map((upg) => {
        const lvl = shelterState.upgrades[upg.id] ?? 0;
        const maxed = lvl >= upg.maxLevel;
        const nextCost = maxed ? 0 : upg.costs[lvl];
        return `<div class="shelter-card">
          <div class="shelter-card-top"><strong>${escapeHtml(upg.name)}</strong><span>Lv ${lvl}/${upg.maxLevel}</span></div>
          <p>${escapeHtml(upg.description)}</p>
          <small>${escapeHtml(upg.benefitSummary)}</small>
          <button data-upgrade-id="${upg.id}" ${maxed || inventoryState.shards < nextCost ? 'disabled' : ''}>
            ${maxed ? 'Maxed' : `Upgrade (${nextCost} Shards)`}
          </button>
        </div>`;
      }).join('')}
    </div>
    <h3>Workbench & Equipment</h3>
    <div class="shelter-grid">
      ${SHOP_CATALOG.map((item) => {
        const owned = inventoryState.ownedItems[item.id] ?? 0;
        const maxed = owned >= item.maxOwned;
        const isCosmetic = item.category === 'cosmetic';
        const equipped = isCosmetic && inventoryState.equippedCosmeticId === item.id;
        return `<div class="shelter-card">
          <div class="shelter-card-top"><strong>${escapeHtml(item.name)}</strong><span>${owned}/${item.maxOwned}</span></div>
          <p>${escapeHtml(item.description)}</p>
          <small>${escapeHtml(item.effectSummary)}</small>
          <div class="shelter-card-btns">
            <button data-buy-id="${item.id}" ${maxed || inventoryState.shards < item.cost ? 'disabled' : ''}>
              ${maxed ? 'Owned' : `Craft (${item.cost} Shards)`}
            </button>
            ${isCosmetic && owned > 0 ? `<button data-equip-id="${item.id}" class="${equipped ? 'active' : ''}">${equipped ? 'Equipped' : 'Equip'}</button>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
    ${inventoryState.transactions.length > 0 ? `<div class="shelter-ledger"><strong>Recent Ledger:</strong> ${inventoryState.transactions.slice(-3).reverse().map((tx) => `${escapeHtml(tx.itemName)} (-${tx.cost})`).join(' · ')}</div>` : ''}`;

  shelterPanel.querySelector('[data-shelter-close]')?.addEventListener('click', () => { shelterPanel.hidden = true; });
  shelterPanel.querySelector('[data-shelter-leave]')?.addEventListener('click', () => {
    shelterPanel.hidden = true;
    notice = 'Departed Root-Haven Shelter.';
    renderHud();
  });
  shelterPanel.querySelector('[data-shelter-rest]')?.addEventListener('click', () => {
    shelterState = restAtShelter(shelterState, summary, state.levelId);
    persistShelter();
    if (state.status === 'caught' && state.activeCheckpointPos) {
      state = applyBeaconRecovery(state, state.activeCheckpointPos);
    } else {
      state = { ...state, health: state.maxHealth, stamina: state.maxStamina };
    }
    scene.syncState(state);
    notice = 'Rested at Root-Haven Shelter: Health & Stamina fully restored.';
    renderShelter();
    renderHud();
  });
  shelterPanel.querySelector('[data-use-patch]')?.addEventListener('click', () => {
    const consumed = consumeInventoryItem(inventoryState, 'field-patch');
    if (!consumed.consumed) return;
    inventoryState = consumed.inventory;
    persistInventory();
    dispatch({ type: 'use-patch' });
    notice = 'Applied Mycelial Field Patch (+1 HP, +2 Stamina).';
    renderShelter();
    renderHud();
  });
  shelterPanel.querySelectorAll<HTMLButtonElement>('[data-upgrade-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.upgradeId as ShelterUpgradeId;
      const res = upgradeShelter(shelterState, inventoryState, id);
      notice = res.message;
      if (res.ok) {
        shelterState = res.shelter;
        inventoryState = res.inventory;
        persistShelter();
        persistInventory();
      }
      renderShelter();
      renderHud();
    });
  });
  shelterPanel.querySelectorAll<HTMLButtonElement>('[data-buy-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.buyId ?? '';
      const res = purchaseShopItem(inventoryState, id);
      notice = res.message;
      if (res.ok) {
        inventoryState = res.inventory;
        persistInventory();
      }
      renderShelter();
      renderHud();
    });
  });
  shelterPanel.querySelectorAll<HTMLButtonElement>('[data-equip-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.equipId ?? 'cloak-default';
      inventoryState = { ...inventoryState, equippedCosmeticId: id };
      persistInventory();
      notice = `Equipped ${id}.`;
      renderShelter();
      renderHud();
    });
  });
}

function moveRelative(direction: 'forward' | 'back' | 'left' | 'right', sprint = false): void {
  const vector = scene.relativeMove(direction);
  dispatch({ type: 'move', dx: vector.x, dz: vector.z, sprint });
}

function setBand(band: Band): void {
  if (replayTimeline) return;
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

function watchCurrentReplay(): void {
  const level = ALL_CHAMBERS.find((chamber) => chamber.id === state.levelId) ?? draftLevel;
  if (state.actions.length === 0) {
    notice = 'Take at least one action before opening the replay theatre.';
    renderHud();
    return;
  }
  startReplayTheatre(level, state.actions);
}

function loadReplayPrompt(): void {
  const raw = window.prompt('Paste Relay replay JSON:');
  if (!raw) return;
  try {
    const parsed = parseReplay(raw);
    const targetIdx = ALL_CHAMBERS.findIndex((chamber) => chamber.id === parsed.levelId);
    const level = targetIdx >= 0 ? ALL_CHAMBERS[targetIdx] : { ...draftLevel, id: parsed.levelId };
    if (targetIdx >= 0) loadChamber(targetIdx, false);
    startReplayTheatre(level, parsed.actions);
  } catch (err) {
    notice = err instanceof Error ? err.message : 'Invalid replay';
    renderHud();
  }
}

function renderHud(): void {
  chapterCard.hidden = !chapterCardOpen;
  const quietFlag =
    state.noiseSpent <= state.noiseBudget ? 'Quiet OK' : 'Over noise budget';
  const grade = state.status === 'won' ? gradeClear(state) : null;
  const survival = summarizeSurvival(state);
  const timeLimit = levelTimeLimitSeconds(activeLevel()) * 1000;
  const timeLeft = roundDeadline === null
    ? roundHasStarted ? roundRemainingMs : timeLimit
    : Math.max(0, roundDeadline - performance.now());
  renderShelter();
  hud.innerHTML = `
    <div class="pill">
      <strong>Relay</strong>
      <span>${escapeHtml(state.levelName)}</span>
      <span>Turn ${state.turn}/${state.parTurns}</span>
      <span class="round-clock ${timeIsCritical(timeLeft) ? 'round-clock-critical' : ''}" role="timer" aria-label="Time remaining ${formatTimeRemaining(timeLeft)}">Time ${formatTimeRemaining(timeLeft)}</span>
      <span class="survival-badge condition-${survival.conditionLabel.toLowerCase()}" aria-label="Health, stamina, and lives">${survival.healthText} · ${survival.staminaText} · ${survival.livesText} [${survival.conditionLabel}]</span>
      <span>Shards: ${inventoryState.shards}</span>
      <span>Noise ${state.noiseSpent}/${state.noiseBudget} (${quietFlag})</span>
      <span>Fragments ${state.collectedRelics.length}/${state.relics.length}</span>
      <span>Stance: ${state.playerCrouched ? 'crouched' : 'standing'}</span>
      ${state.tideCycle ? `<span>Tide: ${state.tidePhase}</span>` : ''}
      ${state.isWorld ? `<span>Region: ${escapeHtml((ALL_CHAMBERS[chamberIndex]?.regions?.find((r) => r.id === state.currentRegionId)?.name) ?? 'Frontier')}</span>` : ''}
      <span>Band: ${state.selectedBand}</span>
      <span>Decoys: ${state.decoyCharges}/${state.maxDecoyCharges}${decoyArmed ? ' (ARMED)' : ''}</span>
      ${state.longestRelayChain > 1 ? `<span>Max Chain: ${state.longestRelayChain}</span>` : ''}
      <span>Chamber ${chamberIndex + 1} / ${ALL_CHAMBERS.length}</span>
      <span class="view-hint">Click scene, then move mouse to look · Esc releases</span>
    </div>
  `;

  if (notice) {
    banner.hidden = false;
    banner.textContent = notice;
  } else if (state.status === 'won') {
    banner.hidden = false;
    banner.textContent = `${grade?.label}: ${'★'.repeat(grade?.stars ?? 1)}${'☆'.repeat(3 - (grade?.stars ?? 1))}. ${grade?.withinNoise ? 'Noise budget met' : 'Noise budget exceeded'}${grade?.withinPar ? ' · par met' : ' · over par'}. Press N for next or R to improve.`;
  } else if (state.status === 'caught') {
    banner.hidden = false;
    banner.textContent = state.isWorld && state.activeCheckpointPos
      ? 'Detected by sentinel. Press B to respawn at last Beacon, Z to undo, or R to reset.'
      : 'Detected by sentinel. Press Z to undo or R to reset.';
  } else {
    banner.hidden = true;
  }

  const levelSelectorFocused = controls.querySelector('.level-select') === document.activeElement;
  if (!levelSelectorFocused) {
  controls.innerHTML = '';
  const grades = JSON.parse(localStorage.getItem('relay-campaign-grades') ?? '{}') as Record<string, number>;
  const fragmentRecords = JSON.parse(localStorage.getItem('relay-fragment-records') ?? '{}') as Record<string, number>;
  const challengeRecords = JSON.parse(localStorage.getItem('relay-challenge-records') ?? '{}') as Record<string, string[]>;
  const selector = document.createElement('select');
  selector.className = 'level-select';
  selector.setAttribute('aria-label', 'Select chamber');
  ALL_CHAMBERS.forEach((chamber, index) => {
    const option = document.createElement('option');
    option.value = String(index);
    const best = (JSON.parse(localStorage.getItem('relay-campaign-v1') ?? '{}') as Record<string, number>)[chamber.id];
    const stars = grades[chamber.id] ? ` · ${'★'.repeat(grades[chamber.id])}` : '';
    const relicsFound = fragmentRecords[chamber.id] ?? 0;
    const relicCount = chamber.relics?.length ?? 0;
    const relicScore = relicCount ? ` · ✦ ${relicsFound}/${relicCount}` : '';
    const challengeState = createInitialState(chamber);
    const medalTotal = availableChallengeCount(challengeState);
    const medalCount = new Set(challengeRecords[chamber.id] ?? []).size;
    const medalScore = ` · ◈ ${medalCount}/${medalTotal}`;
    option.textContent = `${best ? '✓ ' : ''}${chamber.name}${best ? ` · best ${best}` : ''}${stars}${relicScore}${medalScore}`;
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
    ['How to play', () => { tutorialIndex = 0; tutorial.hidden = false; renderTutorial(); }],
    ['Challenges', () => { challengePanel.hidden = !challengePanel.hidden; renderChallenges(); }],
    ['Network Map', () => { networkPanel.hidden = !networkPanel.hidden; renderNetwork(); }],
    ['Field Journal', () => { journalPanel.hidden = !journalPanel.hidden; renderJournal(); }],
    ['Quiet Route', () => { plannerPanel.hidden = !plannerPanel.hidden; renderPlanner(); }],
    ['Campaign', () => { campaignPanel.hidden = !campaignPanel.hidden; renderCampaign(); }],
    ['Shelter', () => { shelterPanel.hidden = !shelterPanel.hidden; renderShelter(); }],
    ['Settings', () => { editorPanel.hidden = true; settingsPanel.hidden = !settingsPanel.hidden; }],
    ['Level Lab', () => { settingsPanel.hidden = true; editorPanel.hidden = !editorPanel.hidden; if (!editorPanel.hidden) drawEditor(); }],
    ['Pulse (Space)', () => dispatch({ type: 'pulse', band: state.selectedBand })],
    [state.playerCrouched ? 'Stand (C)' : 'Crouch (C)', () => dispatch({ type: 'crouch' })],
    [decoyArmed ? 'Cancel Decoy (X)' : `Arm Decoy (${state.decoyCharges})`, () => { decoyArmed = !decoyArmed; notice = decoyArmed ? 'Click a reachable tile within 4 steps to deploy a 2-turn acoustic decoy.' : 'Decoy disarmed.'; renderHud(); }],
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
    ['Reset (R)', () => loadChamber(chamberIndex, false)],
    ['Next (N)', () => loadChamber(chamberIndex + 1)],
    ['Copy Replay', copyReplay],
    ['Watch Replay', watchCurrentReplay],
    ['Load Replay', loadReplayPrompt],
    [
      synth.muted ? 'Unmute' : 'Mute',
      () => {
        synth.setMuted(!synth.muted);
        if (!synth.muted && roundDeadline !== null && !roundResult) synth.startMusic();
        localStorage.setItem('relay-muted', String(synth.muted));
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
  if (installPrompt) {
    const install = document.createElement('button');
    install.textContent = 'Install Relay';
    install.onclick = async () => {
      const prompt = installPrompt;
      if (!prompt) return;
      await prompt.prompt();
      await prompt.userChoice;
      installPrompt = null;
      renderHud();
    };
    controls.appendChild(install);
  }
  }
  renderNetwork();
  renderJournal();
  renderPlanner();
  renderCampaign();
  renderChallenges();
  renderReplayTheatre();

  touchPad.innerHTML = '';
  const moves: [string, string, 'forward' | 'back' | 'left' | 'right'][] = [
    ['up', '↑', 'forward'], ['left', '←', 'left'], ['down', '↓', 'back'], ['right', '→', 'right'],
  ];
  for (const [direction, label, movement] of moves) {
    const button = document.createElement('button');
    button.className = `touch-${direction}`;
    button.textContent = label;
    button.setAttribute('aria-label', `Move ${direction}`);
    button.onpointerdown = (event) => {
      event.preventDefault();
      moveRelative(movement);
    };
    touchPad.appendChild(button);
  }
}

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (roundResult && !['r', 'n', 'p'].includes(key)) return;
  if (key === 'w' || e.key === 'ArrowUp') moveRelative('forward', e.shiftKey);
  else if (key === 's' || e.key === 'ArrowDown') moveRelative('back', e.shiftKey);
  else if (key === 'a' || e.key === 'ArrowLeft') moveRelative('left', e.shiftKey);
  else if (key === 'd' || e.key === 'ArrowRight') moveRelative('right', e.shiftKey);
  else if (key === '.') dispatch({ type: 'wait' });
  else if (key === 'c') dispatch({ type: 'crouch' });
  else if (key === 'x') { decoyArmed = !decoyArmed; notice = decoyArmed ? 'Click a reachable tile within 4 steps to deploy a 2-turn acoustic decoy.' : 'Decoy disarmed.'; renderHud(); }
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
  } else if (key === 'b' && state.isWorld && state.status === 'caught') {
    state = respawnAtCheckpoint(state);
    notice = 'Restored at last Resonance Beacon.';
    scene.syncState(state);
    renderHud();
  } else if (key === 'r') loadChamber(chamberIndex, false);
  else if (key === 'n') loadChamber(chamberIndex + 1);
  else if (key === 'p') loadChamber(chamberIndex - 1);
});

viewport.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).tagName === 'BUTTON') return;
  if (scene.consumeLookActivation()) return;
  if (scene.consumeCameraGesture()) return;
  const tile = scene.pickTile(e.clientX, e.clientY);
  if (!tile) return;
  if (canTossTo(state, tile)) {
    if (decoyArmed && state.decoyCharges > 0) {
      decoyArmed = false;
      dispatch({ type: 'decoy', x: tile.x, z: tile.z, band: state.selectedBand });
    } else {
      dispatch({ type: 'toss', x: tile.x, z: tile.z, band: state.selectedBand });
    }
  }
});

window.addEventListener('resize', () => scene.resize());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) synth.stopMusic();
  else if (roundDeadline !== null && roundResult === null && state.status === 'playing') synth.startMusic();
});

const gamepadInput = new GamepadInput();
window.addEventListener('gamepadconnected', () => { notice = 'Controller connected · left stick or D-pad to move.'; renderHud(); });
window.addEventListener('gamepaddisconnected', () => { notice = 'Controller disconnected.'; renderHud(); });

function pollGamepad(now: number): void {
  if (!navigator.getGamepads) return;
  const pad = Array.from(navigator.getGamepads()).find((item) => item?.connected);
  if (!pad) return;
  for (const command of gamepadInput.poll(pad, now)) {
    if (command.type === 'move') moveRelative(command.direction);
    else if (command.type === 'pulse') dispatch({ type: 'pulse', band: state.selectedBand });
    else if (command.type === 'crouch') dispatch({ type: 'crouch' });
    else if (command.type === 'wait') dispatch({ type: 'wait' });
    else if (command.type === 'band') {
      if (command.band) setBand(command.band);
      else setBand(({ low: 'mid', mid: 'high', high: 'low' } as const)[state.selectedBand]);
    }
  }
}

loadChamber(initialChamberIndex);
renderTutorial();

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  pollGamepad(now);
  scene.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


// Keep the real cursor available for menus and show a movable screen cursor during pointer-locked look.
if (typeof document !== 'undefined') {
  const ensureCursorVisible = () => {
    if (!document.pointerLockElement && document.body) {
      document.body.style.cursor = 'default';
    }
  };
  let pointerState = createInitialPointerState(
    typeof window !== 'undefined' ? window.innerWidth : 1280,
    typeof window !== 'undefined' ? window.innerHeight : 720,
  );
  window.addEventListener('pointermove', (ev) => {
    if (!document.pointerLockElement) {
      ensureCursorVisible();
      pointerState = updatePointerMove(pointerState, ev.clientX, ev.clientY);
    }
  });
  window.addEventListener('mousemove', (ev) => {
    if (document.pointerLockElement) {
      const position = advanceVirtualCursor(
        pointerState.cursorX,
        pointerState.cursorY,
        ev.movementX,
        ev.movementY,
        window.innerWidth,
        window.innerHeight,
      );
      pointerState = { ...pointerState, cursorX: position.x, cursorY: position.y };
      lookPointer.style.left = `${position.x}px`;
      lookPointer.style.top = `${position.y}px`;
    } else {
      ensureCursorVisible();
      pointerState = updatePointerMove(pointerState, ev.clientX, ev.clientY);
    }
  });
  document.addEventListener('pointerlockchange', () => {
    const locked = Boolean(document.pointerLockElement);
    pointerState = locked
      ? setPointerLockState(pointerState, true)
      : releasePointerCaptureState(pointerState);
    lookPointer.hidden = !locked;
    if (locked) {
      lookPointer.style.left = `${pointerState.cursorX}px`;
      lookPointer.style.top = `${pointerState.cursorY}px`;
    } else {
      ensureCursorVisible();
    }
  });
  document.addEventListener('click', (ev) => {
    const el = ev.target as HTMLElement | null;
    if (el && shouldAllowDomControlClick(el.tagName, Boolean(document.pointerLockElement))) {
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      ensureCursorVisible();
      if (el.id) {
        const res = selectMenuOption([{ id: el.id, label: el.textContent ?? el.id, enabled: true, selected: false }], el.id);
        void res;
      }
    }
  }, true);
}

