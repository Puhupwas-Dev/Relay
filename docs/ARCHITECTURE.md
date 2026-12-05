# Relay Architecture

`Relay` separates deterministic turn simulation (`src/sim`) from chamber data (`src/levels`), procedural audio (`src/audio`), and Three.js rendering (`src/render`).

## Acoustic pass

1. Standing on `moss` (`~`) dampens range by 1; standing on `crystal` (`*`) amplifies range by 1.
2. `low` pulses do not bounce off walls; `mid` and `high` reflect off the nearest orthogonal wall.
3. Fungal relays forward matching bands if `cooldown === 0` and `overload < 2`.
4. Relays with `rewriteLinksTo` rewire their outgoing links after firing (growing network).
5. Sound-powered doors (`#` tiles bound to a relay id and band) open into `floor` once triggered.

## Sentinel pass

1. Sentinels filter events by their hearing profile (`all`, `low`, `mid`, `high`).
2. Each sentinel keeps a short memory queue of heard tiles and a suspicion counter per tile.
3. Repeating the same decoy tile 3+ times causes the sentinel to ignore that tile.
4. Entering `alert` notifies other sentinels within Manhattan distance 4.
