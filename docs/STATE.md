# STATE (read this first; update it last)

**Last updated:** 2026-12-26 (autonomous run, crystal biome)
**Current milestone:** M6 done (1000-seed bot balance, README). All roadmap milestones complete. Next: see 'Later' items in ROADMAP.md.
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

## Done in M4 part 2
- `src/core/relics.js`: Slow Burn (no drain on even turns), Magnet (embers within 3 manhattan taken each turn), Glass Lantern (sight +2, every light loss from hits +2). After descending from a boss floor (depth %5==0) `g.offer` holds up to 3 unowned relics; only `{type:'relic', index}` is accepted until chosen (no turn spent). `sightRadius(light, g)` now takes g.
- Render: relic choice screen (tap card or press 1-3), on-screen FLARE and LUNGE buttons (LUNGE arms; next swipe lunges), relic names in HUD. Headless-browser load check showed no JS errors; relic screen not yet seen visually.
- Tests: 23 passing. Bot auto-picks relic 0; bot median depth still 5.

## Done in M4 part 3
- Balance: EMBER_LIGHT 15->20, ember count max(5,14-depth), +30 light on arriving at a boss floor (BOSS_ARRIVAL_LIGHT). Bot now flares then bumps an awake Warden. Bot (200 seeds): median depth 5->6, avg 4.8->6.7, avg turns 242->339. Depth 5 still the biggest wall (61/200 die there, crowd of moths/hollows + Warden).
- 23 tests passing.

## Done in M5 part 1
- Title screen (any key/tap), best score in localStorage (try/catch, shown on title + game over), screen shake + red flash when a non-flare/lunge action costs >=4 light. Checked with headless Chromium over http (file:// blanks because of ES modules; Pages is fine): title and map screenshots OK, no JS errors. 23 tests pass.

## Done in M5 part 2
- Renderer-only: continuous rAF loop (`frame`), light flicker on tile shading (stronger when light < 40), sparks drifting up from visible embers, 10-spark burst on light gain (ember pickup). Particles/clock are renderer state; core untouched. Headless Chromium over http: no JS errors. 23 tests pass.

## Done in M6
- Ran bot over 1000 seeds: baseline median 6, avg 6.35, 333/1000 died at depth 5. Tried BOSS_ARRIVAL_LIGHT 45 (no effect), Warden wake light 20 (depth-5 deaths 333->249, avg 6.62) and 12 (170, avg 6.82, but Warden then almost never wakes). Chose 20. README written. 23 tests pass.

## Done in Later: daily seed
- `src/core/daily.js` (`dailySeed`, `dailyKey`, pure). Title: press D or tap lower quarter = daily run (same seed all day, local date); any other input = random run. Restart repeats the mode. Daily best saved per date in localStorage. 25 tests pass; headless Chromium smoke OK (no JS errors), not eyeballed.

## Done in Later: Leech
- New enemy `leech` (`src/core/monsters.js`): depth 3+, count min(depth-2,2), 1 hp, moves only on odd turns, once adjacent it clings and drains 2 light EVERY turn (not consumed; bump to kill, -2 light). Green ellipse in renderer (not eyeballed). Bot doesn't hunt leeches, so bot avg depth fell 6.62->6.09 (200 seeds); left as is, humans can kill them. 26 tests pass.

## Done: legend / help overlay (Ben feedback)
- `src/render/legend.js` holds shared glyph drawing (`drawMonster`, `drawPlayer`, `drawEmber`) and the `LEGEND` rows + `drawHelp`. Help opens on first run, via `?` button or `?`/`H` key; no turn spent. Checked in headless Chromium at 430x900 and 1280x720 (screenshots looked good, no JS errors). RULE: any new enemy/pickup/mechanic needs a LEGEND row.

## Done: touch D-pad (Ben feedback)
- Renderer-only. On coarse-pointer devices: D-pad + WAIT bottom-right, ?/FLARE/LUNGE bottom-left, map viewport shrinks (portrait: bottom strip; landscape: side columns). Hold-to-repeat 260ms/140ms. Verified with headless Chromium touch emulation at 430x900 and 900x430, screenshots looked right, no JS errors. Not tried on a real device. Left-handed mirror skipped. 26 tests pass.

## Done: bot bumps adjacent leeches
- `tools/bot.js` `decide` (now exported) kills an adjacent leech before pathing. Bot 200 seeds: avg 6.09->6.21; 1000 seeds: avg 6.06, median 6. Core untouched. 27 tests pass.

## Done: flooded biome
- Depths 3,7,11... (`isFlooded`) turn ~30% of plain floor into WATER tiles (walkable, -1 extra light per step onto water, `WADE_COST`). Placed after embers so ember layout is unchanged. Water drawn blue, LEGEND row added. Bot 200 seeds avg 6.21->5.79 (bot doesn't avoid water). 28 tests pass. Renderer colour not eyeballed.

## Done: bot paths around water
- `tools/bot.js` BFS replaced by Dijkstra (water step cost 2). Bot 200 seeds avg 5.79->5.83 (marginal; water costs are small). Core untouched. 28 tests pass.
- NOTE: the previous run's flooded-biome commit (2c64a78) sat on a detached HEAD and was never on origin/main; this run fast-forwarded main to it and pushed. Check `git branch --show-current` at session start.

## Done: fungal biome
- Depths 4,8,12... (`isFungal`): ~20% of plain floor becomes FUNGUS (glowmoss, green). Walkable; first step on it gives +2 light (`FUNGUS_LIGHT`) and it reverts to floor. Generated last, so other floors' layouts are unchanged. LEGEND row added. Bot 200 seeds avg 5.83->6.22 (bot walks over moss incidentally). 29 tests pass. Renderer colour not eyeballed.

## Done: crystal biome
- Depths 2,6,10... (`isCrystal`): ~8% of plain floor becomes CRYSTAL (purple). Walkable but opaque to line of sight (the crystal itself is seen, tiles behind are hidden); stepping on it shatters it to floor for 2 extra light (`CRYSTAL_COST`). Generated last (other floors unchanged). Bot Dijkstra cost 3 for crystal. LEGEND row added. Bot 200 seeds avg 6.21 (unchanged vs fungal run). 30 tests pass. Renderer colour not eyeballed.

## Next task
Feedback queue is empty. All four planned biomes done. Pick from ROADMAP 'Later': new enemy type, eyeball flooded/fungal/crystal floors in headless Chromium (renderer colours never seen), or tune biome stacking. Optional WebAudio skipped. Session start: run `git checkout main` (HEAD starts detached).

## Milestone commits
- M1: see `git log --grep 'MILESTONE M1'`
- M2: 46aa781
- M3: 73d3af9
- M4 part 1: 63b0cf8
- M4 part 2: 479ec90
- M4 part 3: 089c402
- M5 part 1: 2c5df90
- M5 part 2: 9bbc22c
- M6: 35ba097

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
- 2026-12-20 M4 part 2 (~15 tool calls). Relics + touch buttons; checked with headless Chromium.
- 2026-12-21 M4 part 3 (~10 tool calls). Balance only; no render changes.
- 2026-12-21 M5 part 1 (~12 tool calls). Title/best/shake; verified with screenshots.
- 2026-12-22 M5 part 2 (~8 tool calls). Flicker + particles; smoke-tested headless, screenshot not eyeballed.

- 2026-12-22 M6 (~12 tool calls). Balance (Warden wake 30->20) + README.
- 2026-12-23 Daily seed (~10 tool calls). Date uses player's local time, so the seed rolls over at local midnight.
- 2026-12-23 Leech (~10 tool calls). Renderer shape unverified visually.
- 2026-12-24 Touch D-pad (~8 tool calls). Verified via screenshots in both orientations.
- 2026-12-24 Bot leech bump (~10 tool calls). Tools-only change.
- 2026-12-25 Flooded biome (~8 tool calls). Core + tiny renderer/legend change.
- 2026-12-25 Bot water pathing (~8 tool calls). Tools-only; also rescued unpushed flooded commit.
- 2026-12-26 Fungal biome (~10 tool calls). Started on detached HEAD again; reset main to origin/main first.
- 2026-12-26 Crystal biome (~8 tool calls). Started on detached HEAD; checked out main (already == origin/main).
