import { generateFloor, isWalkable, STAIRS } from './gen.js';
import { makeRng } from './rng.js';
import { spawnMonsters, monsterTurn, monsterAt, ATTACK_COST } from './monsters.js';

export const MAX_LIGHT = 100;
export const EMBER_LIGHT = 15;
export const STAIRS_LIGHT = 10;

export function sightRadius(light) { return 2 + Math.ceil(light / 20); }

export function newGame(seed = 1) {
  const floor = generateFloor(seed, 1);
  const rng = makeRng((seed ^ 0x9e3779b9) >>> 0);
  const g = {
    seed, depth: 1, floor, rng, monsters: spawnMonsters(floor, 1, rng),
    player: { ...floor.start },
    light: MAX_LIGHT, turn: 0, score: 0, embersTaken: 0,
    embers: floor.embers.map(e => ({ ...e })),
    seen: new Uint8Array(floor.w * floor.h),
    visible: new Uint8Array(floor.w * floor.h),
    over: false, log: [],
  };
  computeVisibility(g);
  return g;
}

// Bresenham line-of-sight (walls block).
function los(floor, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  while (!(x === x1 && y === y1)) {
    if (!(x === x0 && y === y0) && !isWalkable(floor, x, y)) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

export function computeVisibility(g) {
  const { floor, player } = g;
  const r = sightRadius(g.light);
  g.visible.fill(0);
  for (let y = Math.max(0, player.y - r); y <= Math.min(floor.h - 1, player.y + r); y++)
    for (let x = Math.max(0, player.x - r); x <= Math.min(floor.w - 1, player.x + r); x++) {
      const d2 = (x - player.x) ** 2 + (y - player.y) ** 2;
      if (d2 > r * r + 1) continue;
      if (los(floor, player.x, player.y, x, y)) {
        g.visible[y * floor.w + x] = 1;
        g.seen[y * floor.w + x] = 1;
      }
    }
}

export function score(g) { return g.depth * 100 + g.embersTaken; }

// actions: {type:'move', dx, dy} | {type:'wait'}. Returns true if a turn was spent.
export function act(g, action) {
  if (g.over) return false;
  if (action.type === 'move') {
    const nx = g.player.x + action.dx, ny = g.player.y + action.dy;
    if (Math.abs(action.dx) + Math.abs(action.dy) !== 1) return false;
    if (!isWalkable(g.floor, nx, ny)) return false;
    const mi = monsterAt(g, nx, ny);
    if (mi >= 0) { // attack: kill it, stay in place, pay extra light
      g.monsters.splice(mi, 1);
      g.light -= ATTACK_COST;
    } else {
    g.player.x = nx; g.player.y = ny;
    const ei = g.embers.findIndex(e => e.x === nx && e.y === ny);
    if (ei >= 0) {
      g.embers.splice(ei, 1);
      g.light = Math.min(MAX_LIGHT, g.light + EMBER_LIGHT);
      g.embersTaken++;
    }
    if (g.floor.tiles[ny * g.floor.w + nx] === STAIRS) descend(g);
    }
  } else if (action.type !== 'wait') {
    return false;
  }
  g.turn++;
  g.light -= 1;
  computeVisibility(g);
  if (g.light > 0) monsterTurn(g);
  if (g.light <= 0) { g.light = 0; g.over = true; }
  g.score = score(g);
  computeVisibility(g);
  return true;
}

function descend(g) {
  g.depth++;
  g.floor = generateFloor(g.seed, g.depth);
  g.player = { ...g.floor.start };
  g.embers = g.floor.embers.map(e => ({ ...e }));
  g.monsters = spawnMonsters(g.floor, g.depth, g.rng);
  g.seen = new Uint8Array(g.floor.w * g.floor.h);
  g.visible = new Uint8Array(g.floor.w * g.floor.h);
  g.light = Math.min(MAX_LIGHT, g.light + STAIRS_LIGHT);
}
