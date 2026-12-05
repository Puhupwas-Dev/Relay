# Relay

Isometric acoustic stealth-puzzle built with TypeScript, Three.js, and Vite.

Every movement or pulse emits a frequency band (`low`, `mid`, `high`). Limestone walls block direct sound and reflect echoes; fungal relay nodes forward matching bands along linked edges. Sentinels investigate the tile where an echo arrives, not where you stood.

## Controls

- `WASD` / Arrow keys: step (emits a quiet `low` footstep)
- `1` / `2` / `3`: select `low` / `mid` / `high` pulse band
- `Space`: emit pulse on current tile
- `Q` / `E`: throw pebble north/south or click any adjacent/visible floor tile to toss a decoy
- `Z`: undo last turn
- `R`: reset chamber
- `N` / `P`: next / previous chamber

## Run locally

```bash
npm install
npm run dev
```

## Build & verify

```bash
npm run build
npm run verify:levels
```
