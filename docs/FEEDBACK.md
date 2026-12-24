# FEEDBACK (from Ben; read first every session)

Format: each entry is `## [OPEN] title` until handled, then change to `## [DONE <sha>] title`
(or `[DECLINED] title` with a reason). Ben said all feedback is advisory: evaluate it, use it
or discard it, and log the reasoning in DECISIONS.md.

## [DONE this commit] 2026-12-23 Nothing explains what the colors and shapes are
Added a help overlay (`src/render/legend.js`). Opens automatically on the first run (localStorage flag
`lanternfall.seenHelp`), from the `?` button bottom-centre, or with `?`/`H`. Never spends a turn. Icons use the
same draw functions as the game, so they cannot drift. IF YOU ADD A NEW ENEMY, PICKUP OR MECHANIC,
ADD A ROW TO `LEGEND` in `src/render/legend.js` (and make sure its text fits in about 80 characters).

## [DONE this commit] 2026-12-23 On-screen directional buttons for mobile (swiping makes the thumb sore)
Evaluation: agreed, this is a real ergonomics problem, since every move is a swipe. Keep swipe working
for people who like it, and add a D-pad. Design (decide details yourself, log in DECISIONS.md):
- Show the D-pad only on touch devices: `matchMedia('(pointer: coarse)').matches`. Desktop keeps keys.
- Layout (portrait phone): D-pad (up/down/left/right, plus a centre WAIT button) in the bottom-right
  thumb zone. FLARE, LUNGE and `?` move to the bottom-left, stacked or in a row. Buttons at least 14% of
  the shorter screen edge so they are easy to hit.
- Reserve space: when the D-pad is shown, shrink the map viewport (`mapH`) so buttons never cover the
  tiles around the player; the camera still centres on the player inside the smaller area.
- Hold-to-repeat: holding a direction repeats the move every ~140 ms (use pointer events; stop on
  pointerup/pointercancel/leave). Tapping once = one step. Stop repeating if the game ends, the relic
  offer opens, or the help overlay opens.
- LUNGE keeps its arm-then-direction flow: tap LUNGE, then tap a D-pad direction (or swipe).
- Swipe on the map area still works. Taps that land on a button must not also count as a "wait".
- Optional: left-handed mirror toggle stored in localStorage (try/catch). Skip if it costs much.
- Verify with headless Chromium touch emulation at ~430x900 and ~900x430 (landscape), check screenshots,
  and confirm no JS errors. Core logic is unaffected, so `npm test` should stay green.

Handled: D-pad built as designed (see DECISIONS.md 2026-12-24). Left-handed mirror toggle skipped.
