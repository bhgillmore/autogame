# STATE (read this first; update it last)

**Last updated:** 2026-12-18 (setup session, interactive with Ben)
**Current milestone:** M1 done (skeleton). Next: **M2 — Enemies** (see ROADMAP.md).
**Playable:** `index.html` (GitHub Pages). Arrows/WASD/swipe to move, space/tap to wait.

## Done
- Docs: CLAUDE.md, DESIGN.md, ROADMAP.md, DECISIONS.md.
- Core: seeded RNG, floor gen (rooms+corridors), light drain, embers, stairs, line-of-sight fog.
- Render: canvas, fog/memory shading, HUD, swipe+keyboard input, game over + restart.
- Tests: 7 passing (`npm test`) incl. stairs reachability over 200 seeds x 5 depths.

## Next task (M2)
1. Add `src/core/monsters.js`: Drip (moves toward player only while NOT in player's view; freezes when lit),
   Moth (random drift, drawn to player when within 6 tiles, steals 5 light on contact).
2. Monster turn after each player action in `act()`; spawn counts scale with depth; deterministic via rng
   (store rng state in game object so replay is deterministic).
3. Player attack: moving into a monster kills it (costs 2 extra light).
4. Render monsters only when visible. Tests: spawn determinism, Drip freezes when visible, Moth steal.
5. Update STATE.md, commit subject `MILESTONE M2: ...`.

## Milestone commits
- M1: see `git log --grep 'MILESTONE M1'`

## Render notes
- Camera follows the player, ~15 tiles across the shorter screen edge (phone-tested by Ben: swipe works). HUD is a full-width
  light bar with one text line below. Canvas uses 100dvh. Ben saw the first build on a phone and said scale/UI looked off; this is the fix (unverified on-device).

## Known issues / notes
- Visuals have never been seen by a human or screenshot-tested; Ben will look at the Pages build occasionally.
- Pages must be enabled by Ben once: repo Settings > Pages > Deploy from branch `main` / root.
- Game runs are not saved. Light balance is untuned (bot arrives in M3).

## Run log
- 2026-12-18 setup + M1 (interactive, large context).
