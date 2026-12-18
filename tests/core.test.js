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
