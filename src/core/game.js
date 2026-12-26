import { generateFloor, isWalkable, STAIRS, WATER, FUNGUS, FLOOR, CRYSTAL } from './gen.js';
import { makeRng } from './rng.js';
import { spawnMonsters, monsterTurn, monsterAt, ATTACK_COST } from './monsters.js';
import { has, makeOffer, MAGNET_RANGE, GLASS_SIGHT, GLASS_EXTRA_HIT } from './relics.js';

export const MAX_LIGHT = 100;
export const EMBER_LIGHT = 20;
export const STAIRS_LIGHT = 10, BOSS_ARRIVAL_LIGHT = 30;
export const FUNGUS_LIGHT = 2; // light from stepping on glowmoss (consumed, fungal floors)
export const CRYSTAL_COST = 2; // extra light to shatter a crystal by stepping on it (crystal floors)
export const WADE_COST = 1;   // extra light per step onto a water tile (flooded floors)
export const FLARE_COST = 20, FLARE_RADIUS = 8, LUNGE_COST = 5, STUN_TURNS = 2;

export function sightRadius(light, g) { return 2 + Math.ceil(light / 20) + (g && has(g, 'glass') ? GLASS_SIGHT : 0); }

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
    over: false, log: [], relics: [], offer: null,
  };
  computeVisibility(g);
  return g;
}

// Bresenham line-of-sight (walls and crystals block; a blocker itself is still seen).
function los(floor, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  while (!(x === x1 && y === y1)) {
    if (!(x === x0 && y === y0) && (!isWalkable(floor, x, y) || floor.tiles[y * floor.w + x] === CRYSTAL)) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

export function computeVisibility(g, radius) {
  const { floor, player } = g;
  const r = radius ?? sightRadius(g.light, g);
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
  if (g.offer) { // a relic choice blocks all other actions and costs no turn
    if (action.type !== 'relic' || !(action.index >= 0 && action.index < g.offer.length)) return false;
    g.relics.push(g.offer[action.index]); g.offer = null;
    computeVisibility(g);
    return true;
  }
  if (action.type === 'move') {
    if (Math.abs(action.dx) + Math.abs(action.dy) !== 1) return false;
    if (!isWalkable(g.floor, g.player.x + action.dx, g.player.y + action.dy)) return false;
    stepOrAttack(g, action.dx, action.dy);
  } else if (action.type === 'flare') {
    if (g.light <= FLARE_COST) return false; // never allow suicide by flare
    g.light -= FLARE_COST;
    computeVisibility(g, FLARE_RADIUS);
    for (const m of g.monsters) if (g.visible[m.y * g.floor.w + m.x]) {
      if (m.type === 'hollow') m.hp = 0; else m.stun = STUN_TURNS;
    }
    g.monsters = g.monsters.filter(m => m.hp > 0);
    g.log.push('Flare! Monsters in view are stunned.');
  } else if (action.type === 'lunge') {
    if (Math.abs(action.dx) + Math.abs(action.dy) !== 1) return false;
    if (g.light <= LUNGE_COST) return false;
    if (!isWalkable(g.floor, g.player.x + action.dx, g.player.y + action.dy)) return false;
    g.light -= LUNGE_COST;
    const d0 = g.depth;
    for (let i = 0; i < 2; i++) {
      const nx = g.player.x + action.dx, ny = g.player.y + action.dy;
      if (!isWalkable(g.floor, nx, ny)) break;
      const hit = monsterAt(g, nx, ny) >= 0;
      stepOrAttack(g, action.dx, action.dy);
      if (hit || g.depth !== d0) break;
    }
  } else if (action.type !== 'wait') {
    return false;
  }
  g.turn++;
  if (!(has(g, 'slowburn') && g.turn % 2 === 0)) g.light -= 1;
  if (has(g, 'magnet')) magnet(g);
  computeVisibility(g);
  if (g.light > 0) monsterTurn(g);
  if (g.light <= 0) { g.light = 0; g.over = true; }
  g.score = score(g);
  computeVisibility(g);
  return true;
}

// Move one tile, or attack a monster standing there (player stays put).
function stepOrAttack(g, dx, dy) {
  const nx = g.player.x + dx, ny = g.player.y + dy;
  const mi = monsterAt(g, nx, ny);
  if (mi >= 0) {
    if (--g.monsters[mi].hp <= 0) g.monsters.splice(mi, 1);
    g.light -= ATTACK_COST + hitExtra(g); return;
  }
  g.player.x = nx; g.player.y = ny;
  if (g.floor.tiles[ny * g.floor.w + nx] === WATER) g.light -= WADE_COST;
  if (g.floor.tiles[ny * g.floor.w + nx] === CRYSTAL) {
    g.floor.tiles[ny * g.floor.w + nx] = FLOOR;
    g.light -= CRYSTAL_COST + hitExtra(g);
  }
  if (g.floor.tiles[ny * g.floor.w + nx] === FUNGUS) {
    g.floor.tiles[ny * g.floor.w + nx] = FLOOR;
    g.light = Math.min(MAX_LIGHT, g.light + FUNGUS_LIGHT);
  }
  const ei = g.embers.findIndex(e => e.x === nx && e.y === ny);
  if (ei >= 0) takeEmber(g, ei);
  if (g.floor.tiles[ny * g.floor.w + nx] === STAIRS) descend(g);
}

export function hitExtra(g) { return has(g, 'glass') ? GLASS_EXTRA_HIT : 0; }

function takeEmber(g, i) {
  g.embers.splice(i, 1);
  g.light = Math.min(MAX_LIGHT, g.light + EMBER_LIGHT);
  g.embersTaken++;
}

function magnet(g) {
  for (let i = g.embers.length - 1; i >= 0; i--)
    if (Math.abs(g.embers[i].x - g.player.x) + Math.abs(g.embers[i].y - g.player.y) <= MAGNET_RANGE) takeEmber(g, i);
}

function descend(g) {
  const fromBoss = g.depth % 5 === 0;
  g.depth++;
  g.floor = generateFloor(g.seed, g.depth);
  g.player = { ...g.floor.start };
  g.embers = g.floor.embers.map(e => ({ ...e }));
  g.monsters = spawnMonsters(g.floor, g.depth, g.rng);
  g.seen = new Uint8Array(g.floor.w * g.floor.h);
  g.visible = new Uint8Array(g.floor.w * g.floor.h);
  g.light = Math.min(MAX_LIGHT, g.light + STAIRS_LIGHT);
  if (g.depth % 5 === 0) g.light = Math.min(MAX_LIGHT, g.light + BOSS_ARRIVAL_LIGHT); // brazier before the Warden
  if (fromBoss) { const o = makeOffer(g); if (o.length) g.offer = o; }
}
