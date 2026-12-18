# LANTERNFALL — design

## Pitch
A turn-based grid roguelike where **light is your health, your clock, and your weapon**.
You carry a failing lantern down a flooded, collapsing mine. Light drains every turn.
The dark is full of things that only move when you can't see them. Descend as deep as you can.

## Pillars
1. **Light is the one resource.** It drains per turn; it shrinks your sight radius; it is spent
   to act (lunge, flare). Dying = light hits 0 (or a monster snuffs you).
2. **Information vs. safety.** Bright = you see far but burn fast? No — brightness is
   not a choice; instead *actions* cost light. Every decision is "what is this worth in light?"
3. **Short runs, fast turns.** A run is 10–20 minutes. One input = one turn. Playable on
   phone (swipe/tap) and keyboard.
4. **Deterministic and testable.** Seeded runs; the core sim is headless so a bot can play it.

## Core loop
Explore floor -> collect embers (light) and relics -> find stairs -> descend (floors get larger,
darker, deadlier). Score = depth * 100 + embers collected + relics bonus.

## Rules (v1)
- Grid map (40x28), rooms-and-corridors. Tiles: wall, floor, stairs.
- Light starts at 100. -1 per turn. Sight radius = 2 + ceil(light / 20) (so 7 at full, 2 near empty).
- Ember pickup: +15 light (cap 100). Descending: +10 light.
- Moving into a monster attacks it (costs 2 light, see enemies).
- Light 0 = game over.
- Fog of war: tiles remembered once seen, drawn dim; monsters only drawn if currently visible.

## Enemies (added from M2)
- **Drip** (slow, 1 hp): moves toward you only when out of your sight; freezes when lit.
- **Moth** (erratic, 1 hp): attracted to light, steals 5 light on contact.
- **Hollow** (2 hp, from depth 4): moves every turn, dies to a flare.
- **Warden** (boss, every 5th floor): sleeps until light < 30.

## Player actions
- Move (4 dirs), wait, **Flare** (from M3: costs 20 light, lights radius 8 for 1 turn, stuns monsters in view),
  **Lunge** (from M3: dash 2 tiles, costs 5 light).

## Relics (M4+)
Passive modifiers chosen 1-of-3 after each boss: e.g. "Slow Burn" (drain every other turn),
"Magnet" (embers pull from 3 tiles), "Glass Lantern" (bigger radius, lose 2 per hit).

## Presentation
- Canvas, 16px-ish tiles scaled to fit, code-drawn art, warm lantern gradient, near-black dark.
- Input: arrows/WASD/swipe; tap-on-adjacent-tile moves. HUD: light bar, depth, score.
- No audio dependency (optional tiny WebAudio blips from M5).

## Out of scope
Multiplayer, saves to a server, external assets, any dependency.
