# Relay: Echoes in the Mycelium

Relay is a browser-playable 3D acoustic stealth puzzle. Route echoes through fungal relays, use wet terrain to carry sound, and avoid sentinels while staying within each chamber's noise budget.

## Play

- Click the game view and move the mouse to orbit the close third-person camera through a full 360°; press `Esc` to release pointer lock. Drag with the mouse if pointer lock is unavailable.
- On touch screens, swipe to look and use the on-screen directional pad to move. Pinch or use the mouse wheel to adjust the field of view.
- Move with `WASD` or the arrow keys. Movement is relative to the camera direction.
- Choose an echo band with `1`, `2`, or `3`, then press `Space` to emit a pulse. Click or tap a reachable floor tile to toss an echo there.
- Press `.` to wait, `Z` to undo, `R` to reset, `N`/`P` to change chambers, and use the buttons to copy or load a replay.

The campaign includes authored chambers and seeded generated chambers. Completed chamber turn counts are saved in local storage. The production build can be installed as a PWA and caches the app shell for offline launch after the first successful visit.

## Development

```sh
npm install
npm run dev
```

Create and validate the production bundle with `npm run build`. Run the existing simulation tests with `npm test` and validate authored/generated levels with `npm run verify:levels`.

## Stack

- TypeScript and Vite
- Three.js for the real-time 3D scene and camera controls
- Web Audio API for procedural acoustic feedback
- Web app manifest and service worker for install/offline support
