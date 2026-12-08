# Relay architecture

Relay separates deterministic simulation, level content, rendering, audio, and player-facing workflows.

## Runtime flow

1. `src/main.ts` loads a chamber and passes player actions to the simulation.
2. `src/sim/engine.ts` advances the player, sound propagation, relay state, doors, and sentinel AI in a deterministic turn.
3. The resulting state is synchronized into `src/render/RelayScene.ts`, which animates the player and sentinels and draws the 3D chamber.
4. `src/audio/synth.ts` plays procedural feedback from propagated bands and game outcomes.
5. The HUD reports the current band, noise budget, relay propagation, sentinel investigation, and clear grade.

## Acoustic pass

- Moss reduces effective sound range; crystal increases it.
- Low pulses do not bounce off walls; mid and high pulses reflect from the nearest orthogonal wall.
- Relays forward matching bands while their cooldown and overload state allow it.
- A relay with `rewriteLinksTo` swaps its outgoing links after firing.
- A sound-powered door opens when a linked relay emits the configured band.
- Water tiles are represented as conductive terrain in the acoustic propagation rules.

## Sentinel pass

- Sentinels filter events by hearing profile (`all`, `low`, `mid`, or `high`).
- Each sentinel keeps recent heard positions and a suspicion count for repeated decoys.
- Repeating a decoy tile three or more times makes a sentinel ignore it.
- An alerted sentinel can draw nearby sentinels into an investigation.
- Vision uses facing, distance, and a clear path; entering the sentinel tile also catches the player.

## Campaign outcomes

Reaching an exit sets the simulation status to `won`. The result grade is calculated separately: one star for exceeding the noise budget, two for staying under the noise budget but exceeding turn par, and three for meeting both limits. This keeps the exit reachable while making stealth quality visible. Grade and best-turn progress are stored locally.

Campaign field records in `src/levels/story.ts` pair authored chambers with a narrative beat and a goal. Procedural levels have a generated fallback briefing.

## Workshop and sharing

`src/levels/editor.ts` contains pure helpers for a saved draft, grid edits, validation, and versioned puzzle-link encoding. The editor UI is in `src/main.ts`; a valid puzzle can be playtested or encoded into a URL fragment. A link loads the puzzle as a custom chamber without a server or account.

## Verification

- `npm run build` runs TypeScript checking and creates the Vite production bundle.
- `npm run verify:levels` checks authored and generated chambers.
- `npm test` covers acoustic range, doors, relay overload, scoring, editor validation, and puzzle-link encoding.
