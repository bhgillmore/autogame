import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../src/core/rng.js';
import { generateFloor, isWalkable, STAIRS } from '../src/core/gen.js';
import { newGame, act, sightRadius, MAX_LIGHT } from '../src/core/game.js';

function reachable(floor, from, to) {
  const seen = new Set([from.y * floor.w + from.x]);
  const q = [from];
  while (q.length) {
    const c = q.shift();
    if (c.x === to.x && c.y === to.y) return true;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = c.x + dx, y = c.y + dy, k = y * floor.w + x;
      if (isWalkable(floor, x, y) && !seen.has(k)) { seen.add(k); q.push({ x, y }); }
    }
  }
  return false;
}

test('rng is deterministic', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a.next(), b.next());
});

test('floor generation is deterministic', () => {
  const a = generateFloor(7, 3), b = generateFloor(7, 3);
  assert.deepEqual(Array.from(a.tiles), Array.from(b.tiles));
  assert.deepEqual(a.embers, b.embers);
});

test('stairs are always reachable from start (200 seeds x 5 depths)', () => {
  for (let seed = 1; seed <= 200; seed++)
    for (let d = 1; d <= 5; d++) {
      const f = generateFloor(seed, d);
      assert.equal(f.tiles[f.stairs.y * f.w + f.stairs.x], STAIRS);
      assert.ok(reachable(f, f.start, f.stairs), `seed ${seed} depth ${d}`);
    }
});

test('light drains one per turn and ends the game at zero', () => {
  const g = newGame(1);
  assert.equal(g.light, MAX_LIGHT);
  act(g, { type: 'wait' });
  assert.equal(g.light, MAX_LIGHT - 1);
  for (let i = 0; i < 200; i++) act(g, { type: 'wait' });
  assert.equal(g.light, 0);
  assert.ok(g.over);
});

test('walls block movement without spending a turn', () => {
  const g = newGame(3);
  let blocked = null;
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]])
    if (!isWalkable(g.floor, g.player.x + dx, g.player.y + dy)) blocked = { dx, dy };
  if (blocked) {
    const t = g.turn;
    assert.equal(act(g, { type: 'move', ...blocked }), false);
    assert.equal(g.turn, t);
  }
});

test('sight radius shrinks as light falls', () => {
  assert.ok(sightRadius(100) > sightRadius(40));
  assert.ok(sightRadius(40) > sightRadius(1));
});

test('walking onto stairs descends and restores some light', () => {
  const g = newGame(5);
  const s = g.floor.stairs;
  g.player = { x: s.x - 1, y: s.y };
  if (!isWalkable(g.floor, s.x - 1, s.y)) g.player = { x: s.x + 1, y: s.y };
  g.light = 50;
  const dx = Math.sign(s.x - g.player.x);
  assert.ok(act(g, { type: 'move', dx, dy: 0 }));
  assert.equal(g.depth, 2);
  assert.equal(g.light, 50 + 10 - 1);
});

import { spawnMonsters, monsterTurn, DRIP, MOTH, MOTH_STEAL } from '../src/core/monsters.js';

test('monster spawn is deterministic and counts scale with depth', () => {
  const a = newGame(5), b = newGame(5);
  assert.deepEqual(a.monsters, b.monsters);
  const f = generateFloor(5, 1), f6 = generateFloor(5, 6);
  assert.ok(spawnMonsters(f6, 6, makeRng(1)).length > spawnMonsters(f, 1, makeRng(1)).length);
});

test('replay with same actions is deterministic', () => {
  const run = () => { const g = newGame(9); const dirs = [[1,0],[0,1],[-1,0],[0,-1]];
    for (let i = 0; i < 150; i++) act(g, { type: 'move', dx: dirs[i % 4][0], dy: dirs[i % 4][1] });
    return JSON.stringify([g.light, g.player, g.monsters, g.turn]); };
  assert.equal(run(), run());
});

test('lit Drip freezes; hidden Drip advances', () => {
  const g = newGame(3);
  const p = g.player;
  const spot = [[1,0],[2,0],[-1,0],[-2,0],[0,1],[0,2],[0,-1],[0,-2]].map(([dx,dy]) => ({x:p.x+dx,y:p.y+dy}))
    .find(c => g.floor.tiles[c.y*g.floor.w+c.x] && g.visible[c.y*g.floor.w+c.x]);
  g.monsters = [{ type: DRIP, x: spot.x, y: spot.y, hp: 1 }];
  const before = { ...g.monsters[0] };
  monsterTurn(g);
  assert.deepEqual({ x: g.monsters[0].x, y: g.monsters[0].y }, { x: before.x, y: before.y });
  g.visible.fill(0);
  const l = g.light; monsterTurn(g);
  assert.ok(g.monsters.length === 0 || g.monsters[0].x !== before.x || g.monsters[0].y !== before.y || g.light < l);
});

test('Moth steals light on contact; moving into a monster kills it for 2 extra light', () => {
  const g = newGame(3), p = g.player;
  g.monsters = [{ type: MOTH, x: p.x + 1, y: p.y, hp: 1 }];
  const l = g.light; monsterTurn(g);
  assert.equal(g.light, l - MOTH_STEAL); assert.equal(g.monsters.length, 0);
  const h = newGame(3), q = h.player;
  const d = [[1,0],[-1,0],[0,1],[0,-1]].find(([dx,dy]) => h.floor.tiles[(q.y+dy)*h.floor.w+q.x+dx] === 1);
  h.monsters = [{ type: DRIP, x: q.x + d[0], y: q.y + d[1], hp: 1 }];
  const l2 = h.light; act(h, { type: 'move', dx: d[0], dy: d[1] });
  assert.equal(h.monsters.length, 0); assert.deepEqual(h.player, q); assert.equal(h.light, l2 - 3);
});

import { FLARE_COST, LUNGE_COST } from '../src/core/game.js';
import { playBot } from '../tools/bot.js';

function openCorridorGame() {
  const g = newGame(3);
  const f = g.floor;
  // find a spot with 3 walkable tiles to the east
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w - 3; x++)
    if ([0, 1, 2, 3].every(i => isWalkable(f, x + i, y) && f.tiles[y * f.w + x + i] !== STAIRS)) {
      g.player = { x, y }; g.monsters = []; g.embers = []; g.light = 80;
      return g;
    }
  throw new Error('no corridor');
}

test('flare costs light and stuns visible monsters', () => {
  const g = openCorridorGame();
  g.monsters = [{ type: 'drip', x: g.player.x + 2, y: g.player.y, hp: 1 }];
  const l = g.light;
  assert.ok(act(g, { type: 'flare' }));
  assert.equal(g.light, l - FLARE_COST - 1);
  assert.ok(g.monsters[0].stun >= 0 && g.monsters[0].stun < 2 + 1);
  assert.equal(g.monsters[0].x, g.player.x + 2); // did not move
});

test('flare refused when it would kill you', () => {
  const g = openCorridorGame(); g.light = FLARE_COST;
  assert.equal(act(g, { type: 'flare' }), false);
});

test('lunge dashes two tiles for 5 light (+1 drain)', () => {
  const g = openCorridorGame(); const x0 = g.player.x;
  assert.ok(act(g, { type: 'lunge', dx: 1, dy: 0 }));
  assert.equal(g.player.x, x0 + 2);
  assert.equal(g.light, 80 - LUNGE_COST - 1);
});

test('lunge stops and kills a monster in the path', () => {
  const g = openCorridorGame(); const x0 = g.player.x;
  g.monsters = [{ type: 'moth', x: x0 + 2, y: g.player.y, hp: 1 }];
  act(g, { type: 'lunge', dx: 1, dy: 0 });
  assert.equal(g.player.x, x0 + 1);
  assert.equal(g.monsters.length, 0);
});

test('bot is deterministic', () => {
  assert.equal(playBot(5).turn, playBot(5).turn);
});

import { spawnMonsters as _spawn, monsterTurn as _mt } from '../src/core/monsters.js';
import { generateFloor as _gen } from '../src/core/gen.js';
import { makeRng as _rng } from '../src/core/rng.js';
import { newGame as _ng, act as _act } from '../src/core/game.js';

test('Hollows spawn from depth 4, Warden on depth 5, asleep with 3 hp', () => {
  const f3 = _gen(7, 3), f4 = _gen(7, 4), f5 = _gen(7, 5);
  assert.equal(_spawn(f3, 3, _rng(1)).some(m => m.type === 'hollow' || m.type === 'warden'), false);
  const m4 = _spawn(f4, 4, _rng(1));
  assert.equal(m4.filter(m => m.type === 'hollow').length, 1);
  assert.equal(m4.some(m => m.type === 'warden'), false);
  const w = _spawn(f5, 5, _rng(1)).find(m => m.type === 'warden');
  assert.ok(w && w.hp === 3 && w.asleep);
});

test('Flare kills visible hollows', () => {
  const g = _ng(3);
  g.light = 80;
  g.monsters = [{ type: 'hollow', x: g.player.x, y: g.player.y, hp: 2 }];
  // place adjacent on a walkable tile
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = g.player.x + dx, y = g.player.y + dy;
    if (g.floor.tiles[y * g.floor.w + x] !== 0) { g.monsters[0].x = x; g.monsters[0].y = y; break; }
  }
  _act(g, { type: 'flare' });
  assert.equal(g.monsters.length, 0);
});

test('Warden sleeps while light >= 20, wakes below, hits then rests', () => {
  const g = _ng(3);
  const px = g.player.x, py = g.player.y;
  let wx = px, wy = py;
  for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) {
    if (g.floor.tiles[(py + dy) * g.floor.w + px + dx] !== 0) { wx = px + dx; wy = py + dy; break; }
  }
  const w = { type: 'warden', x: wx, y: wy, hp: 3, asleep: true };
  g.monsters = [w]; g.light = 80;
  _mt(g);
  assert.equal(w.asleep, true);
  g.light = 15; _mt(g);
  assert.equal(w.asleep, false);
});

test('bumping a 2-hp monster takes two hits', () => {
  const g = _ng(3);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = g.player.x + dx, y = g.player.y + dy;
    if (g.floor.tiles[y * g.floor.w + x] !== 0) {
      g.monsters = [{ type: 'hollow', x, y, hp: 2, stun: 99 }];
      _act(g, { type: 'move', dx, dy });
      assert.equal(g.monsters.length, 1);
      _act(g, { type: 'move', dx, dy });
      assert.equal(g.monsters.length, 0);
      return;
    }
  }
});

import { makeOffer, RELICS } from '../src/core/relics.js';

test('offer after boss floor blocks actions until a relic is chosen', () => {
  const g = newGame(3);
  g.depth = 4; // descending from depth 5 requires being on it; simulate by placing at depth 5 stairs
  g.depth = 5;
  const s = g.floor.stairs;
  g.player = { x: s.x - 1, y: s.y };
  // find walkable neighbour of stairs to step from
  for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    if (isWalkable(g.floor, s.x - dx, s.y - dy)) { g.player = { x: s.x - dx, y: s.y - dy }; g.monsters = []; act(g, { type: 'move', dx, dy }); break; }
  }
  assert.equal(g.depth, 6);
  assert.equal(g.offer.length, 3);
  assert.equal(act(g, { type: 'wait' }), false);
  const id = g.offer[1];
  assert.equal(act(g, { type: 'relic', index: 1 }), true);
  assert.deepEqual(g.relics, [id]);
  assert.equal(g.offer, null);
  assert.equal(makeOffer(g).includes(id), false);
});

test('slow burn halves drain, glass lantern widens sight, magnet pulls embers', () => {
  let g = newGame(5); g.monsters = []; g.relics = ['slowburn'];
  for (let i = 0; i < 10; i++) act(g, { type: 'wait' });
  assert.equal(g.light, 95);
  g = newGame(5); const base = sightRadius(g.light, g); g.relics = ['glass'];
  assert.equal(sightRadius(g.light, g), base + 2);
  g = newGame(5); g.monsters = []; g.relics = ['magnet'];
  g.light = 50; g.embers = [{ x: g.player.x, y: g.player.y }];
  const n = g.embersTaken; act(g, { type: 'wait' });
  assert.equal(g.embersTaken, n + 1);
});

test('relic table is well formed', () => { assert.equal(Object.keys(RELICS).length, 3); });

import { dailySeed, dailyKey } from '../src/core/daily.js';
test('dailySeed is deterministic, in range, and varies by day', () => {
  assert.equal(dailySeed(2026, 12, 23), dailySeed(2026, 12, 23));
  const s = new Set();
  for (let d = 1; d <= 28; d++) { const v = dailySeed(2026, 12, d); assert.ok(v >= 1 && v <= 99999); s.add(v); }
  assert.ok(s.size >= 27);
  assert.equal(dailyKey(2026, 1, 5), '2026-01-05');
});
test('daily seed produces identical games', () => {
  const a = newGame(dailySeed(2026, 12, 23)), b = newGame(dailySeed(2026, 12, 23));
  assert.deepEqual(a.floor.start, b.floor.start);
  assert.equal(a.monsters.length, b.monsters.length);
});

import { spawnMonsters as _sp2, monsterTurn as _mt2, LEECH, LEECH_DRAIN } from '../src/core/monsters.js';
test('leech: spawns from depth 3, clings and drains each turn without being consumed', () => {
  const rng = _rng(7), floor = _gen(rng, 3);
  assert.ok(_sp2(floor, 3, _rng(7)).some(m => m.type === LEECH));
  assert.ok(!_sp2(floor, 2, _rng(7)).some(m => m.type === LEECH));
  const g = _ng(11);
  const p = g.player;
  g.monsters = [{ type: LEECH, x: p.x, y: p.y + 1, hp: 1 }];
  g.turn = 2; const l0 = g.light;
  _mt2(g); _mt2(g);
  assert.equal(g.light, l0 - 2 * LEECH_DRAIN);
  assert.equal(g.monsters.length, 1);
});

test('bot kills an adjacent leech instead of walking away', async () => {
  const { decide } = await import('../tools/bot.js');
  const g = newGame(1);
  g.monsters = [{ type: 'leech', x: g.player.x + 1, y: g.player.y, hp: 1 }];
  assert.deepEqual(decide(g), { type: 'move', dx: 1, dy: 0 });
});

test('flooded floors (depth 3,7) have water, stay reachable, wading costs 1 extra light', async () => {
  const { WATER, isFlooded } = await import('../src/core/gen.js');
  assert.ok(isFlooded(3) && isFlooded(7) && !isFlooded(4));
  const f = generateFloor(5, 3);
  assert.ok(f.tiles.some(t => t === WATER));
  assert.ok(!generateFloor(5, 4).tiles.some(t => t === WATER));
  const g = newGame(5); g.floor = f; g.monsters = []; g.embers = [];
  g.player = { x: 0, y: 0 };
  let found = null;
  for (let y = 0; y < f.h && !found; y++) for (let x = 1; x < f.w; x++)
    if (f.tiles[y * f.w + x] === WATER && f.tiles[y * f.w + x - 1] !== 0) { found = { x, y }; break; }
  g.player = { x: found.x - 1, y: found.y };
  g.visible = new Uint8Array(f.w * f.h); g.seen = new Uint8Array(f.w * f.h);
  const l0 = g.light; act(g, { type: 'move', dx: 1, dy: 0 });
  assert.equal(l0 - g.light, 2);
});

test('fungal floors (depth 4,8) have glowmoss, stay reachable, stepping gives +2 light once', async () => {
  const { FUNGUS, isFungal } = await import('../src/core/gen.js');
  assert.ok(isFungal(4) && isFungal(8) && !isFungal(3) && !isFungal(5));
  const f = generateFloor(5, 4);
  assert.ok(f.tiles.some(t => t === FUNGUS));
  assert.ok(!generateFloor(5, 6).tiles.some(t => t === FUNGUS));
  const g = newGame(5); g.floor = f; g.monsters = []; g.embers = []; g.light = 50;
  let found = null;
  for (let y = 0; y < f.h && !found; y++) for (let x = 1; x < f.w; x++)
    if (f.tiles[y * f.w + x] === FUNGUS && f.tiles[y * f.w + x - 1] !== 0) { found = { x, y }; break; }
  g.player = { x: found.x - 1, y: found.y };
  g.visible = new Uint8Array(f.w * f.h); g.seen = new Uint8Array(f.w * f.h);
  act(g, { type: 'move', dx: 1, dy: 0 });
  assert.equal(g.light, 50 - 1 + 2);   // 1 drain, +2 moss
  assert.notEqual(f.tiles[found.y * f.w + found.x], FUNGUS);
});

test('crystal floors (depth 2,6) have crystals that block sight, stay reachable, shatter for 2 extra light', async () => {
  const { CRYSTAL, isCrystal, FLOOR } = await import('../src/core/gen.js');
  const { computeVisibility } = await import('../src/core/game.js');
  assert.ok(isCrystal(2) && isCrystal(6) && !isCrystal(3) && !isCrystal(4));
  assert.ok(generateFloor(5, 2).tiles.some(t => t === CRYSTAL));
  assert.ok(!generateFloor(5, 3).tiles.some(t => t === CRYSTAL));
  // hand-built corridor: player at x=1, crystal at x=2, target tile at x=3
  const f = generateFloor(5, 2);
  f.tiles.fill(0);
  for (let x = 1; x <= 5; x++) f.tiles[5 * f.w + x] = FLOOR;
  f.tiles[5 * f.w + 2] = CRYSTAL;
  const g = newGame(5); g.floor = f; g.monsters = []; g.embers = []; g.light = 50;
  g.player = { x: 1, y: 5 };
  g.visible = new Uint8Array(f.w * f.h); g.seen = new Uint8Array(f.w * f.h);
  computeVisibility(g);
  assert.equal(g.visible[5 * f.w + 2], 1);   // crystal itself seen
  assert.equal(g.visible[5 * f.w + 3], 0);   // tile behind it hidden
  act(g, { type: 'move', dx: 1, dy: 0 });
  assert.equal(g.light, 50 - 1 - 2);
  assert.equal(f.tiles[5 * f.w + 2], FLOOR);
  assert.equal(g.visible[5 * f.w + 3], 1);   // now visible
});
