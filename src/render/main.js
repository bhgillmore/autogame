import { newGame, act, MAX_LIGHT } from '../core/game.js';
import { WALL, STAIRS } from '../core/gen.js';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let game = newGame((Date.now() >>> 0) % 100000 + 1);

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  draw();
}

function draw() {
  const g = game, f = g.floor;
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#07060a';
  ctx.fillRect(0, 0, W, H);
  const hud = Math.floor(H * 0.07);
  const ts = Math.floor(Math.min(W / f.w, (H - hud) / f.h));
  const ox = Math.floor((W - ts * f.w) / 2), oy = hud + Math.floor((H - hud - ts * f.h) / 2);
  const pl = g.player;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const i = y * f.w + x;
    if (!g.seen[i]) continue;
    const lit = g.visible[i];
    const t = f.tiles[i];
    let shade = 1;
    if (lit) shade = Math.max(0.35, 1 - Math.hypot(x - pl.x, y - pl.y) / 9);
    else shade = 0.18;
    if (t === WALL) ctx.fillStyle = `rgb(${50 * shade | 0},${42 * shade | 0},${58 * shade | 0})`;
    else if (t === STAIRS) ctx.fillStyle = `rgb(${120 * shade | 0},${200 * shade | 0},${220 * shade | 0})`;
    else ctx.fillStyle = `rgb(${120 * shade | 0},${95 * shade | 0},${70 * shade | 0})`;
    ctx.fillRect(ox + x * ts, oy + y * ts, ts - 1, ts - 1);
  }
  for (const e of g.embers) {
    if (!g.visible[e.y * f.w + e.x]) continue;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(ox + (e.x + 0.5) * ts, oy + (e.y + 0.5) * ts, ts * 0.22, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(ox + (pl.x + 0.5) * ts, oy + (pl.y + 0.5) * ts, ts * 0.32, 0, 7);
  ctx.fill();
  // HUD
  const bw = W * 0.5, bh = hud * 0.35, bx = W * 0.04, by = hud * 0.3;
  ctx.fillStyle = '#2a2433'; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(bx, by, bw * g.light / MAX_LIGHT, bh);
  ctx.fillStyle = '#e8dfc8';
  ctx.font = `${Math.floor(hud * 0.45)}px monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText(`Depth ${g.depth}   Score ${g.score}`, bx + bw + W * 0.03, hud * 0.47);
  if (g.over) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffb347'; ctx.textAlign = 'center';
    ctx.font = `${Math.floor(H * 0.07)}px monospace`;
    ctx.fillText('The light goes out.', W / 2, H * 0.42);
    ctx.font = `${Math.floor(H * 0.04)}px monospace`;
    ctx.fillStyle = '#e8dfc8';
    ctx.fillText(`Depth ${g.depth}  Score ${g.score}`, W / 2, H * 0.52);
    ctx.fillText('Tap or press any key to restart', W / 2, H * 0.6);
    ctx.textAlign = 'left';
  }
}

function restart() { game = newGame((Date.now() >>> 0) % 100000 + 1); draw(); }
function doAct(a) { if (game.over) { restart(); return; } act(game, a); draw(); }

const KEYS = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
addEventListener('keydown', (e) => {
  if (game.over) { restart(); return; }
  if (e.key === ' ' || e.key === '.') { doAct({ type: 'wait' }); e.preventDefault(); return; }
  const d = KEYS[e.key];
  if (d) { doAct({ type: 'move', dx: d[0], dy: d[1] }); e.preventDefault(); }
});

// Touch: swipe to move, tap to wait.
let t0 = null;
canvas.addEventListener('pointerdown', (e) => { t0 = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!t0) return;
  const dx = e.clientX - t0.x, dy = e.clientY - t0.y;
  t0 = null;
  if (game.over) { restart(); return; }
  if (Math.hypot(dx, dy) < 20) { doAct({ type: 'wait' }); return; }
  if (Math.abs(dx) > Math.abs(dy)) doAct({ type: 'move', dx: Math.sign(dx), dy: 0 });
  else doAct({ type: 'move', dx: 0, dy: Math.sign(dy) });
});

addEventListener('resize', resize);
resize();
