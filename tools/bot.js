// Headless bot playtest: node tools/bot.js [nSeeds=200] [maxTurns=3000]
// Bot cheats (knows full floor) so it measures resource balance, not exploration skill.
import { newGame, act, FLARE_COST } from '../src/core/game.js';
import { isWalkable, WATER, CRYSTAL } from '../src/core/gen.js';
import { monsterAt } from '../src/core/monsters.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function bfs(g, goals) { // Dijkstra: first step dx,dy toward cheapest goal; water steps cost 2 (wade light). dist = cost
  const f = g.floor, key = (x, y) => y * f.w + x, want = new Set(goals.map(c => key(c.x, c.y)));
  const cost = new Map([[key(g.player.x, g.player.y), 0]]), prev = new Map([[key(g.player.x, g.player.y), null]]);
  const open = [{ x: g.player.x, y: g.player.y, c: 0 }], done = new Set();
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].c < open[bi].c) bi = i;
    const cur = open.splice(bi, 1)[0], ck = key(cur.x, cur.y);
    if (done.has(ck)) continue;
    done.add(ck);
    if (want.has(ck)) {
      let k = ck, x = cur.x, y = cur.y, step = null;
      while (prev.get(k)) { const p = prev.get(k); step = { dx: x - p.x, dy: y - p.y }; x = p.x; y = p.y; k = key(x, y); }
      return { ...step, dist: cur.c };
    }
    for (const [dx, dy] of DIRS) {
      const x = cur.x + dx, y = cur.y + dy, k = key(x, y);
      if (!isWalkable(f, x, y)) continue;
      const c = cur.c + (f.tiles[k] === WATER ? 2 : f.tiles[k] === CRYSTAL ? 3 : 1);
      if (!cost.has(k) || c < cost.get(k)) { cost.set(k, c); prev.set(k, { x: cur.x, y: cur.y }); open.push({ x, y, c }); }
    }
  }
  return null;
}

export function decide(g) {
  if (g.offer) return { type: 'relic', index: 0 };
  const p = g.player;
  const w = g.monsters.find(m => m.type === 'warden' && !m.asleep && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 2);
  if (w) { // fight the Warden: flare to stun, then bump it down while it rests
    const adj = Math.abs(w.x - p.x) + Math.abs(w.y - p.y) === 1;
    if (adj && w.stun > 0) return { type: 'move', dx: w.x - p.x, dy: w.y - p.y };
    if (!(w.stun > 0) && g.light > FLARE_COST + 5) return { type: 'flare' };
  }
  const leech = g.monsters.find(m => m.type === 'leech' && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1);
  if (leech) return { type: 'move', dx: leech.x - p.x, dy: leech.y - p.y }; // clinging leech: kill it (1 hp)
  const near = g.monsters.filter(m => g.visible[m.y * g.floor.w + m.x] && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 3 && !(m.stun > 0));
  if (near.length >= 2 && g.light > FLARE_COST + 25) return { type: 'flare' };
  const embers = g.embers.map(e => ({ x: e.x, y: e.y }));
  const e = embers.length && g.light < 70 ? bfs(g, embers) : null;
  const target = e && e.dist <= 12 ? e : bfs(g, [g.floor.stairs]);
  if (!target) return { type: 'wait' };
  return { type: 'move', dx: target.dx, dy: target.dy };
}

export function playBot(seed, maxTurns = 3000) {
  const g = newGame(seed);
  let guard = 0;
  while (!g.over && g.turn < maxTurns && guard++ < maxTurns * 3) {
    if (!act(g, decide(g))) act(g, { type: 'wait' });
  }
  return g;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const n = +process.argv[2] || 200, maxT = +process.argv[3] || 3000;
  const depths = [], turns = [];
  for (let s = 1; s <= n; s++) { const g = playBot(s, maxT); depths.push(g.depth); turns.push(g.turn); }
  depths.sort((a, b) => a - b);
  const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
  console.log(`seeds=${n} depth avg=${avg(depths)} median=${depths[n >> 1]} min=${depths[0]} max=${depths[n - 1]} avgTurns=${avg(turns)}`);
  const hist = {}; for (const d of depths) hist[d] = (hist[d] || 0) + 1;
  console.log('depth histogram:', JSON.stringify(hist));
}
