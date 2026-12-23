# CLAUDE.md — standing rules for every session

You are continuing an autonomous, multi-session game build. You have NO memory of earlier
sessions. The repo is your memory. Follow this file exactly.

## Session protocol (every session, in order)
1. Read `docs/STATE.md` (current status + next task), then `docs/DESIGN.md` and `docs/DECISIONS.md`.
2. If `docs/FEEDBACK.md` has `[OPEN]` entries, handle them first (they are advisory: evaluate, then use or decline, and log why).
   Any new enemy/pickup/mechanic must also get a row in `LEGEND` (`src/render/legend.js`).
3. Do ONE milestone (or part of one) from `docs/ROADMAP.md`. Keep runs small: tokens are limited.
4. Run `npm test` (node --test). Never commit with failing tests.
5. Update `docs/STATE.md` (what changed, what is next, known bugs, rough cost of the run).
   Log any non-obvious choice in `docs/DECISIONS.md`.
6. Commit to `main` with a clear message. Finished milestones get a commit subject starting
   `MILESTONE Mn:` and their SHA recorded in `docs/STATE.md`. Then `git push origin main`.
   (Do NOT push git tags: the session's git proxy rejects them with HTTP 403. If a push fails
   with 403 on main, retry once with `git -c push.negotiate=true push origin main`, then stop.)
7. If you are out of budget or blocked, still write STATE.md and push whatever is green. Stop.

## Hard rules
- ZERO runtime or dev dependencies. Node built-ins + browser APIs only. No npm installs,
  no CDN scripts, no third-party assets. (Supply-chain safety is a project requirement.)
- Game logic lives in `src/core/` and must be pure, deterministic (seeded RNG), and DOM-free,
  so it is testable headless. Rendering/input live in `src/render/`.
- Never use `Math.random` in `src/core/`. Use `src/core/rng.js`.
- All art is drawn in code (canvas shapes/text). No external images or fonts.
- The playable build is `index.html` at repo root (served by GitHub Pages). Keep it working.
- Do not rewrite DESIGN.md's core concept; extend it. Record changes in DECISIONS.md.
- Ben (the owner) is a passive observer. Do not ask him questions mid-run; decide, and log it.

## Commands
- `npm test` — run all tests
- `node tools/bot.js` — (from M3) headless bot playtest / balance report
