# STATE (read this first; update it last)

**Last updated:** 2026-12-19 (autonomous run, M3)
**Current milestone:** M3 done (Flare, Lunge, bot). Next: **M4 — Depth content** (Hollow, Warden, relics; see ROADMAP.md).
**Playable:** `index.html` (GitHub Pages). Arrows/WASD/swipe to move, space/tap to wait.

## Done
- Docs: CLAUDE.md, DESIGN.md, ROADMAP.md, DECISIONS.md.
- Core: seeded RNG, floor gen (rooms+corridors), light drain, embers, stairs, line-of-sight fog.
- Render: canvas, fog/memory shading, HUD, swipe+keyboard input, game over + restart.
- M2: `src/core/monsters.js` (Drip, Moth, spawn, monsterTurn), seeded `g.rng`, bump-attack, monsters drawn only when visible.
- M3: Flare (-20 light, radius 8 view, stuns visible monsters 2 turns, refused if it would kill you), Lunge (Shift+dir, -5 light, 2 tiles, stops at/kills a monster), `tools/bot.js` (cheating-pathing bot; flares when >=2 monsters near).
- Tests: 16 passing (was 11) (`npm test`) incl. stairs reachability over 200 seeds x 5 depths.

## Next task (M4)
1. Hollow (2 hp, depth 4+, moves every turn, dies to a flare) and Warden boss every 5th floor (sleeps until light < 30).
2. Relics 1-of-3 after each boss (Slow Burn, Magnet, Glass Lantern).
3. Tap-UI buttons for Flare/Lunge on touch (currently keyboard only: F = flare, Shift+dir = lunge).
4. Balance: bot (`node tools/bot.js 200`) gets median depth 5, ~280 turns/run (~maybe short vs 10-20 min goal); tune drip/moth costs once Hollow exists.

## Milestone commits
- M1: see `git log --grep 'MILESTONE M1'`
- M2: 46aa781
- M3: see `git log --grep 'MILESTONE M3'`

## Render notes
- Camera follows the player, ~15 tiles across the shorter screen edge (phone-tested by Ben: swipe works). HUD is a full-width
  light bar with one text line below. Canvas uses 100dvh. Ben saw the first build on a phone and said scale/UI looked off; this is the fix (unverified on-device).

## Known issues / notes
- Visuals have never been seen by a human or screenshot-tested; Ben will look at the Pages build occasionally.
- Pages must be enabled by Ben once: repo Settings > Pages > Deploy from branch `main` / root.
- Game runs are not saved. Light balance is untuned (bot arrives in M3).

## Run log
- 2026-12-18 setup + M1 (interactive, large context).
- 2026-12-19 M2, small run (~30 tool calls). Renderer monsters unverified visually.
- 2026-12-19 M3 (~25 tool calls). Flare/Lunge are keyboard-only; renderer untested visually.
