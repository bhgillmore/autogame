# STATE (read this first; update it last)

**Last updated:** 2026-12-20 (autonomous run, M4 part 1)
**Current milestone:** M4 part 1 done (Hollow, Warden). Next: M4 part 2 — relics, touch buttons, balance.
**Playable:** `index.html` (GitHub Pages). Arrows/WASD/swipe to move, space/tap to wait.

## Done
- Docs: CLAUDE.md, DESIGN.md, ROADMAP.md, DECISIONS.md.
- Core: seeded RNG, floor gen (rooms+corridors), light drain, embers, stairs, line-of-sight fog.
- Render: canvas, fog/memory shading, HUD, swipe+keyboard input, game over + restart.
- M2: `src/core/monsters.js` (Drip, Moth, spawn, monsterTurn), seeded `g.rng`, bump-attack, monsters drawn only when visible.
- M3: Flare (-20 light, radius 8 view, stuns visible monsters 2 turns, refused if it would kill you), Lunge (Shift+dir, -5 light, 2 tiles, stops at/kills a monster), `tools/bot.js` (cheating-pathing bot; flares when >=2 monsters near).
- Tests: 16 passing (was 11) (`npm test`) incl. stairs reachability over 200 seeds x 5 depths.

## Done in M4 part 1
- Hollow (2 hp, depth 4+, count depth-3 max 4, moves every turn, -8 light on contact and consumed, any visible one dies to Flare). Warden (3 hp, every 5th floor, asleep until light < 30, -12 light per hit then rests 2 turns, not consumed; flare only stuns it). Bump attack now respects hp. Renderer draws squares (hollow grey, warden dark red asleep/bright red awake). 20 tests passing.

## Next task (M4 part 2)
1. Relics 1-of-3 after each boss (Slow Burn, Magnet, Glass Lantern).
3. Tap-UI buttons for Flare/Lunge on touch (currently keyboard only: F = flare, Shift+dir = lunge).
3. Balance: bot (`node tools/bot.js 200`) now median depth 5, avg 4.7, ~239 turns/run (most die at the depth-5 Warden; the bot never uses flare against it or fights). Runs are short vs the 10-20 min goal; consider lowering drain or raising ember count. Relics will change this.

## Milestone commits
- M1: see `git log --grep 'MILESTONE M1'`
- M2: 46aa781
- M3: 73d3af9
- M4 part 1: see git log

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
- 2026-12-20 M4 part 1 (~12 tool calls). Hollow + Warden; renderer shapes unverified visually.
