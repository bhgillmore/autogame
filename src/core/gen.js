import { makeRng } from './rng.js';

export const WALL = 0, FLOOR = 1, STAIRS = 2, WATER = 3, FUNGUS = 4, CRYSTAL = 5;
export const isFlooded = depth => depth % 4 === 3;   // biome: depths 3, 7, 11...
export const isFungal = depth => depth % 4 === 0;    // biome: depths 4, 8, 12...
export const isCrystal = depth => depth % 4 === 2;   // biome: depths 2, 6, 10...
export const W = 40, H = 28;

// Rooms-and-corridors floor generator. Deterministic for (seed, depth).
export function generateFloor(seed, depth) {
  const rng = makeRng((seed * 7919 + depth * 104729) >>> 0);
  const tiles = new Uint8Array(W * H); // all WALL
  const rooms = [];
  const tries = 40;
  for (let i = 0; i < tries && rooms.length < 9; i++) {
    const w = rng.int(4, 9), h = rng.int(3, 6);
    const x = rng.int(1, W - w - 2), y = rng.int(1, H - h - 2);
    if (rooms.some(r => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y)) continue;
    rooms.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
  }
  if (rooms.length < 2) { // extremely unlikely; fall back to two fixed rooms
    rooms.length = 0;
    rooms.push({ x: 2, y: 2, w: 6, h: 4, cx: 5, cy: 4 }, { x: 28, y: 18, w: 6, h: 4, cx: 31, cy: 20 });
  }
  for (const r of rooms)
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) tiles[y * W + x] = FLOOR;
  const carve = (x, y) => { tiles[y * W + x] = FLOOR; };
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1], b = rooms[i];
    let x = a.cx, y = a.cy;
    const horizFirst = rng.next() < 0.5;
    const hLine = () => { while (x !== b.cx) { x += Math.sign(b.cx - x); carve(x, y); } };
    const vLine = () => { while (y !== b.cy) { y += Math.sign(b.cy - y); carve(x, y); } };
    if (horizFirst) { hLine(); vLine(); } else { vLine(); hLine(); }
  }
  const start = { x: rooms[0].cx, y: rooms[0].cy };
  const last = rooms[rooms.length - 1];
  const stairs = { x: last.cx, y: last.cy };
  tiles[stairs.y * W + stairs.x] = STAIRS;

  // Embers: scattered on floor tiles away from start/stairs. Fewer as depth rises.
  const floorCells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (tiles[y * W + x] === FLOOR && !(x === start.x && y === start.y)) floorCells.push({ x, y });
  const count = Math.max(5, 14 - depth);
  const embers = [];
  for (let i = 0; i < count && floorCells.length; i++) {
    const idx = rng.int(0, floorCells.length - 1);
    embers.push(floorCells.splice(idx, 1)[0]);
  }
  // Flooded biome: ~30% of plain floor becomes shallow water (walkable, costs extra light to wade).
  // Done after embers so ember placement is identical to a dry floor.
  const flooded = isFlooded(depth);
  if (flooded) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (tiles[y * W + x] === FLOOR && !(x === start.x && y === start.y) && rng.next() < 0.3) tiles[y * W + x] = WATER;
  // Fungal biome: ~20% of plain floor becomes glowmoss (walkable, +light once). Drawn last so
  // earlier layout/RNG on non-fungal floors is untouched.
  const fungal = isFungal(depth);
  if (fungal) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (tiles[y * W + x] === FLOOR && !(x === start.x && y === start.y) && rng.next() < 0.2) tiles[y * W + x] = FUNGUS;
  // Crystal biome: ~8% of plain floor becomes crystal (opaque to sight, walkable; stepping shatters it).
  // Drawn last so earlier layout/RNG on other floors is untouched.
  const crystal = isCrystal(depth);
  if (crystal) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
    if (tiles[y * W + x] === FLOOR && !(x === start.x && y === start.y) && rng.next() < 0.08) tiles[y * W + x] = CRYSTAL;
  return { w: W, h: H, tiles, start, stairs, embers, rooms, flooded, fungal, crystal };
}

export function isWalkable(floor, x, y) {
  return x >= 0 && y >= 0 && x < floor.w && y < floor.h && floor.tiles[y * floor.w + x] !== WALL;
}
