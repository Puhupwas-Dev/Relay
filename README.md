# Relay: Echoes in the Mycelium

Relay is a browser-playable 3D acoustic stealth puzzle. Explore a fungal underworld in a close third-person view, route echoes through living relays, and slip past sentinels that investigate the bands they can hear.

[![CI](https://github.com/Puhupwas-Dev/Relay/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Puhupwas-Dev/Relay/actions/workflows/ci.yml)

## Play

```sh
npm install
npm run dev
```

The first-run field guide introduces movement, sound bands, relays, sentinels, and the exit objective. Crouching costs a turn, silences footsteps, and shortens sentinel vision. Use the **How to play** button to reopen the guide at any time.

Every chamber has a real-time countdown shown in the HUD. Authored levels can set `timeLimitSeconds`; otherwise small chambers receive at least three minutes and large worlds receive a longer budget based on their area and turn par. A quiet procedural ambient score begins after the player enters the chamber, follows the saved mute and volume settings, and fades when a run ends or the tab is hidden. Walking into a wall plays a short low blocked-step cue. Clearing a chamber opens a results card and automatically begins the next chamber after five seconds; caught and timed-out runs show retry options, with undo or Beacon respawn available when appropriate.

| Action | Keyboard / pointer | Touch |
| --- | --- | --- |
| Move | `WASD` or arrow keys | Direction pad |
| Look around | Click the scene and move the mouse; drag if pointer lock is unavailable | Drag on the scene |
| Change view | Mouse wheel | Pinch |
| Adjust look sensitivity and camera distance | Settings panel | Settings panel |
| Select low / mid / high echo | `1` / `2` / `3` | Band buttons |
| Emit a pulse | `Space` | Pulse button |
| Crouch / stand | `C` | On-screen button |
| Toss an echo | Click a reachable floor tile | Tap a reachable tile |
| Arm / deploy acoustic decoy | `X` then click a reachable tile | Arm Decoy button |
| Wait / undo / reset | `.` / `Z` / `R` | On-screen buttons |
| Change chamber | `N` / `P` | Chamber selector |

Use **Watch Replay** to scrub and play the current run frame by frame. **Load Replay** opens a validated replay in the same theatre; imported files are limited to 1,000 actions.

## Campaign and stealth scoring

The campaign includes 24 authored chambers, 3 expansive multi-district 1,728-tile worlds (*The Sunken Causeway*, *The Crystal Resonator*, and *The Abyssal Root-Spire*), and two seeded drift chambers. Relays forward matching sound bands, some walls reflect mid and high echoes, moss dampens sound, crystal amplifies it, connected water pools carry echoes around corners, and tidal basins cycle through four phases that change echo range. Brittle violet tiles collapse after an actor leaves, and sound-powered doors react to linked relays. Resonance fragments can be recovered for the field archive. Listener, relay warden, blind, and echo hunter sentinels use different hearing and sight rules; they patrol, investigate sound, remember recent decoys, and can alert nearby sentinels.

Reaching the exit always clears the chamber. The result grades distinguish a noisy clear, a quiet clear, and a perfect clear (within both the noise budget and turn par). The **Challenges** panel tracks quiet routing, turn par, full relay activation, fragment recovery, and action-restriction marks. Challenge awards, best turn counts, fragment records, and chamber grades are saved in local storage on the device.

## Puzzle workshop

Open **Level Lab** to edit a saved local draft. Choose a tile brush to place walls, floor, moss, crystal, water, brittle ground, optional resonance fragments, the exit, the player start, a relay, or a sentinel archetype and patrol. The workshop checks for a valid grid, player start, relay, sentinel patrol, fragment placement, and exactly one exit before playtesting. **Copy share link** encodes the chamber into a URL fragment; opening that URL loads the linked puzzle in the game.

## Install and offline use

Relay includes a web app manifest and service worker. After a successful production visit, supported browsers can install the app and launch the cached app shell offline. Campaign progress and the workshop draft stay on the current device.

## Development and checks

```sh
npm run build
npm run verify:levels
npm test
```

GitHub Actions runs all three checks on pushes to `main` and on pull requests.

## Stack and structure

- TypeScript and Vite for the app and build.
- Three.js for the real-time scene, third-person camera, character, sentinels, and echo effects.
- Web Audio API for procedural sound feedback.
- `src/sim/` contains deterministic acoustic propagation, sentinel behavior, pathfinding, replay timelines, clear grading, and campaign challenge evaluation.
- `src/levels/` contains campaign chambers, seeded generation, field-record story text, and workshop editing/sharing.
- `src/render/` contains the Three.js presentation and camera controls.

## Project status

Relay is a work-in-progress game prototype. GitHub marks the private repository as not a fork. Confirm source and asset ownership before distributing or licensing the project, and add the license terms you intend to offer.


## Milestone 1: Shelter, Survival & Inventory
- **Survival & Difficulty (`src/sim/survival.ts`):** Configurable difficulty presets (`Explorer`, `Surveyor`, `Ironroot`), sprint stamina (`Shift` + movement), multi-hit health protection, Resonance Beacon checkpoint restoration, and accessible condition indicators.
- **Economy & Inventory (`src/sim/inventory.ts`):** Duplicate-protected *Spore Shards* earned from chamber clears and archive fragments, persistent workbench crafting, consumables (*Mycelial Field Patch*), upgrades (*Bryophyte Soft-Soles*, *Capacitor Stamina Coil*, *Harmonic Beacon Tuner*), and cosmetic cloaks.
- **Root-Haven Shelter (`src/sim/shelter.ts`):** Hub panel to rest and restore vitals, display collected archive relics, upgrade safehouse facilities (*Resonance Hearth*, *Cartographer Lectern*, *Subterranean Supply Cache*), and migrate `v1` saves to `v2` (`src/sim/save.ts`).
