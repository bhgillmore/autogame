# Lanternfall

A turn-based grid roguelike where **light is your health, your clock, and your weapon**.
Carry a failing lantern down a collapsing mine and descend as deep as you can.

Play: open `index.html` via a web server (GitHub Pages serves it from `main` root; `file://` won't work because of ES modules).

## How to play
- **Move:** arrow keys / WASD, or swipe. **Wait:** space, or tap.
- Light drains 1 per turn and shrinks your sight. Light 0 = game over.
- Grab embers (+20 light) and find the stairs (+10 light) to descend.
- **Flare** (-20 light): lights a wide radius, stuns monsters in view, kills Hollows. Button on screen.
- **Lunge** (Shift+direction, or arm the LUNGE button then swipe; -5 light): dash 2 tiles, kills what you hit.
- Walk into a monster to attack it (costs 2 light).
- Enemies: Drip (moves only while unseen), Moth (steals light), Hollow (depth 4+, fast), Warden (boss every 5th floor; sleeps while your light is high).
- After each Warden, choose 1 of 3 relics (key 1-3 or tap).

## Development
- `npm test` runs the headless tests (zero dependencies, Node built-ins only).
- `node tools/bot.js [seeds] [maxTurns]` runs a headless bot and prints a depth histogram for balance.
- Game logic is in `src/core/` (pure, seeded); rendering and input are in `src/render/`.
- See `docs/` for design, roadmap, decisions and current state.
