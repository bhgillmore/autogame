import { isWalkable, STAIRS } from './gen.js';

export const DRIP = 'drip', MOTH = 'moth';
export const DRIP_DOUSE = 6;   // light lost when a Drip reaches you
export const MOTH_STEAL = 5;   // light stolen by a Moth on contact
export const ATTACK_COST = 2;  // extra light spent killing something
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function spawnMonsters(floor, depth, rng) {
  const drips = Math.min(2 + depth, 10), moths = Math.min(1 + (depth >> 1), 6);
  const taken = new Set(floor.embers.map(e => e.y * floor.w + e.x));
  const cells = [];
  for (let y = 0; y < floor.h; y++) for (let x = 0; x < floor.w; x++) {
    if (floor.tiles[y * floor.w + x] === 0 || floor.tiles[y * floor.w + x] === STAIRS) continue;
    if (taken.has(y * floor.w + x)) continue;
    if (Math.abs(x - floor.start.x) + Math.abs(y - floor.start.y) < 8) continue;
    cells.push({ x, y });
  }
  const out = [];
  const place = (type, n) => {
    for (let i = 0; i < n && cells.length; i++) {
      const c = cells.splice(rng.int(0, cells.length - 1), 1)[0];
      out.push({ type, x: c.x, y: c.y, hp: 1 });
    }
  };
  place(DRIP, drips); place(MOTH, moths);
  return out;
}

export function monsterAt(g, x, y) { return g.monsters.findIndex(m => m.x === x && m.y === y); }

function stepToward(g, m, tx, ty) {
  let best = null, bd = Math.abs(m.x - tx) + Math.abs(m.y - ty);
  for (const [dx, dy] of DIRS) {
    const x = m.x + dx, y = m.y + dy;
    if (!isWalkable(g.floor, x, y) || monsterAt(g, x, y) >= 0) continue;
    const d = Math.abs(x - tx) + Math.abs(y - ty);
    if (d < bd) { bd = d; best = { x, y }; }
  }
  if (best) { m.x = best.x; m.y = best.y; }
}

// Runs after each player action. Mutates g (light, monsters, rng). Dead monsters are removed.
export function monsterTurn(g) {
  const p = g.player, dead = new Set();
  for (const m of g.monsters) {
    if (dead.has(m)) continue;
    if (m.stun > 0) { m.stun--; continue; }
    if (m.type === DRIP) {
      if (g.visible[m.y * g.floor.w + m.x]) continue; // lit: frozen
      stepToward(g, m, p.x, p.y);
      if (Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 1) {
        g.light -= DRIP_DOUSE; dead.add(m); g.log.push('A drip douses you.');
      }
    } else if (m.type === MOTH) {
      const d = Math.abs(m.x - p.x) + Math.abs(m.y - p.y);
      if (d <= 6) stepToward(g, m, p.x, p.y);
      else {
        const [dx, dy] = rng_pick(g);
        const x = m.x + dx, y = m.y + dy;
        if (isWalkable(g.floor, x, y) && monsterAt(g, x, y) < 0) { m.x = x; m.y = y; }
      }
      if (Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 1) {
        g.light -= MOTH_STEAL; dead.add(m); g.log.push('A moth steals your light.');
      }
    }
  }
  if (dead.size) g.monsters = g.monsters.filter(m => !dead.has(m));
}

function rng_pick(g) { return g.rng.pick(DIRS); }
