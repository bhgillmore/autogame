# STATE (read this first; update it last)

**Last updated:** 2026-12-19 (autonomous run, M2)
**Current milestone:** M2 done (Drip + Moth). Next: **M3 — Actions + bot** (see ROADMAP.md).
**Playable:** `index.html` (GitHub Pages). Arrows/WASD/swipe to move, space/tap to wait.

## Done
- Docs: CLAUDE.md, DESIGN.md, ROADMAP.md, DECISIONS.md.
- Core: seeded RNG, floor gen (rooms+corridors), light drain, embers, stairs, line-of-sight fog.
- Render: canvas, fog/memory shading, HUD, swipe+keyboard input, game over + restart.
- M2: `src/core/monsters.js` (Drip, Moth, spawn, monsterTurn), seeded `g.rng`, bump-attack, monsters drawn only when visible.
- Tests: 11 passing (`npm test`) incl. stairs reachability over 200 seeds x 5 depths.

## Next task (M3)
1. Add Flare (costs 20 light, lights radius 8 for 1 turn, stuns monsters in view) and Lunge (dash 2 tiles, 5 light) to `act()`; keys F / L, tap-UI later.
2. `tools/bot.js`: headless bot over N seeds, prints depth/survival stats; use it to balance light costs (drip douse 6, moth steal 5, attack 2 are untuned).
3. Tests for flare/lunge; STATE + commit `MILESTONE M3: ...`.

## Milestone commits
- M1: see `git log --grep 'MILESTONE M1'`
- M2: see `git log --grep 'MILESTONE M2'`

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
