import { newGame, act, MAX_LIGHT } from '../core/game.js';
import { dailySeed, dailyKey } from '../core/daily.js';
import { WALL, STAIRS } from '../core/gen.js';
import { RELICS } from '../core/relics.js';
import { drawMonster, drawPlayer, drawEmber, drawHelp } from './legend.js';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let lungeArmed = false;
let cards = [];
let btns = []; // touch buttons {id,x,y,w,h}, canvas px
let title = true;
let shake = 0; // frames of hit feedback remaining
let best = 0;
let help = false; // legend overlay; opening it never spends a turn
let seenHelp = false;
try { seenHelp = localStorage.getItem('lanternfall.seenHelp') === '1'; } catch (e) { /* storage unavailable */ }
function openHelp() { help = true; seenHelp = true; try { localStorage.setItem('lanternfall.seenHelp', '1'); } catch (e) { /* ignore */ } draw(); }
let parts = []; // particles in tile coords {x,y,vx,vy,life,max}
let clock = 0; // seconds, renderer-only (flicker/particles; core stays deterministic)
try { best = +localStorage.getItem('lanternfall.best') || 0; } catch (e) { /* storage unavailable */ }
function saveBest() {
  if (daily && game.score > dailyBest) { dailyBest = game.score; try { localStorage.setItem('lanternfall.daily.' + dailyKey(...todayParts()), String(dailyBest)); } catch (e) { /* ignore */ } }
  if (game.score > best) { best = game.score; try { localStorage.setItem('lanternfall.best', String(best)); } catch (e) { /* ignore */ } }
}
let daily = false;
function todayParts() { const n = new Date(); return [n.getFullYear(), n.getMonth() + 1, n.getDate()]; }
function freshGame() { return newGame(daily ? dailySeed(...todayParts()) : (Date.now() >>> 0) % 100000 + 1); }
let game = freshGame();
let dailyBest = 0;
function loadDailyBest() { dailyBest = 0; try { dailyBest = +localStorage.getItem('lanternfall.daily.' + dailyKey(...todayParts())) || 0; } catch (e) { /* ignore */ } }
function startMode(isDaily) { daily = isDaily; loadDailyBest(); game = freshGame(); title = false; if (!seenHelp) openHelp(); else draw(); }
loadDailyBest();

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
  const hud = Math.floor(Math.min(H * 0.1, W * 0.16));
  const mapH = H - hud;
  // Zoomed camera: ~15 tiles across the shorter screen edge, following the player.
  const ts = Math.max(8, Math.floor(Math.min(W, mapH) / 15));
  const viewCols = Math.floor(W / ts), viewRows = Math.floor(mapH / ts);
  const pl = g.player;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const cx0 = viewCols >= f.w ? 0 : clamp(pl.x - (viewCols >> 1), 0, f.w - viewCols);
  const cy0 = viewRows >= f.h ? 0 : clamp(pl.y - (viewRows >> 1), 0, f.h - viewRows);
  const shownCols = Math.min(viewCols, f.w), shownRows = Math.min(viewRows, f.h);
  const ox = Math.floor((W - shownCols * ts) / 2) - cx0 * ts;
  const oy = hud + Math.floor((mapH - shownRows * ts) / 2) - cy0 * ts;
  // Flicker: gentle always, jittery when the light runs low.
  const low = 1 - Math.min(1, g.light / 40);
  const flick = 1 + Math.sin(clock * 9) * 0.03 + Math.sin(clock * 23.7) * (0.02 + 0.07 * low);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, hud, W, mapH); ctx.clip();
  if (shake > 0) ctx.translate(Math.sin(shake * 7) * shake * 0.6 * (W / 400), Math.cos(shake * 5) * shake * 0.6 * (W / 400));
  for (let y = cy0; y < Math.min(f.h, cy0 + shownRows + 1); y++) for (let x = cx0; x < Math.min(f.w, cx0 + shownCols + 1); x++) {
    const i = y * f.w + x;
    if (!g.seen[i]) continue;
    const lit = g.visible[i];
    const t = f.tiles[i];
    let shade = 1;
    if (lit) shade = Math.max(0.35, 1 - Math.hypot(x - pl.x, y - pl.y) / 9) * flick;
    else shade = 0.18;
    if (t === WALL) ctx.fillStyle = `rgb(${50 * shade | 0},${42 * shade | 0},${58 * shade | 0})`;
    else if (t === STAIRS) ctx.fillStyle = `rgb(${120 * shade | 0},${200 * shade | 0},${220 * shade | 0})`;
    else ctx.fillStyle = `rgb(${120 * shade | 0},${95 * shade | 0},${70 * shade | 0})`;
    ctx.fillRect(ox + x * ts, oy + y * ts, ts - 1, ts - 1);
  }
  for (const e of g.embers) {
    if (!g.visible[e.y * f.w + e.x]) continue;
    drawEmber(ctx, ox + (e.x + 0.5) * ts, oy + (e.y + 0.5) * ts, ts);
  }
  for (const p of parts) {
    const a = Math.max(0, p.life / p.max);
    ctx.fillStyle = `rgba(255,${160 + 80 * a | 0},71,${a})`;
    ctx.fillRect(ox + p.x * ts, oy + p.y * ts, Math.max(2, ts * 0.1), Math.max(2, ts * 0.1));
  }
  for (const m of g.monsters) {
    if (!g.visible[m.y * f.w + m.x]) continue;
    drawMonster(ctx, m.type, ox + (m.x + 0.5) * ts, oy + (m.y + 0.5) * ts, ts, m.asleep);
  }
  drawPlayer(ctx, ox + (pl.x + 0.5) * ts, oy + (pl.y + 0.5) * ts, ts);
  ctx.restore();
  if (shake > 0) { ctx.fillStyle = `rgba(200,30,30,${shake * 0.03})`; ctx.fillRect(0, hud, W, mapH); }
  // HUD: full-width light bar on top, one line of text beneath, sized to fit.
  const bx = W * 0.04, bw = W * 0.92, bh = hud * 0.26, by = hud * 0.14;
  ctx.fillStyle = '#2a2433'; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(bx, by, bw * g.light / MAX_LIGHT, bh);
  const line = `Light ${g.light}  Depth ${g.depth}  Score ${g.score}`;
  let fs = Math.floor(hud * 0.3);
  ctx.font = `${fs}px monospace`;
  while (ctx.measureText(line).width > bw && fs > 8) { fs--; ctx.font = `${fs}px monospace`; }
  ctx.fillStyle = '#e8dfc8';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText(line, bx, hud * 0.68);
  // Touch buttons (bottom corners): Flare, Lunge (arm, then swipe).
  const bs = Math.floor(Math.min(W, H) * 0.14), pad = Math.floor(bs * 0.2);
  const hs = Math.floor(bs * 0.6);
  btns = [{ id: 'flare', x: pad, y: H - bs - pad, w: bs, h: bs }, { id: 'lunge', x: W - bs - pad, y: H - bs - pad, w: bs, h: bs }, { id: 'help', x: Math.floor((W - hs) / 2), y: H - bs - pad + Math.floor((bs - hs) / 2), w: hs, h: hs }];
  for (const b of btns) {
    const on = b.id === 'lunge' && lungeArmed;
    ctx.fillStyle = on ? 'rgba(255,179,71,0.85)' : 'rgba(42,36,51,0.7)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = on ? '#07060a' : '#e8dfc8'; ctx.textAlign = 'center';
    ctx.font = `${Math.floor(bs * 0.26)}px monospace`;
    if (b.id === 'help') { ctx.font = `${Math.floor(b.h * 0.6)}px monospace`; ctx.fillText('?', b.x + b.w / 2, b.y + b.h / 2); }
    else ctx.fillText(b.id === 'flare' ? 'FLARE' : 'LUNGE', b.x + b.w / 2, b.y + b.h / 2);
    ctx.textAlign = 'left';
  }
  if (g.relics.length) {
    ctx.fillStyle = '#e8dfc8'; ctx.font = `${Math.max(9, Math.floor(hud * 0.22))}px monospace`;
    ctx.fillText(g.relics.map(r => RELICS[r].name).join(' · '), bx, hud * 0.92);
  }
  cards = [];
  if (g.offer) {
    ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffb347'; ctx.textAlign = 'center';
    ctx.font = `${Math.floor(H * 0.04)}px monospace`;
    ctx.fillText('The Warden falls. Choose a relic:', W / 2, H * 0.1);
    const ch = Math.floor(H * 0.2), cw = Math.floor(W * 0.9);
    g.offer.forEach((id, i) => {
      const c = { index: i, x: (W - cw) / 2, y: H * 0.18 + i * (ch + H * 0.03), w: cw, h: ch };
      cards.push(c);
      ctx.fillStyle = '#2a2433'; ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = '#ffb347'; ctx.font = `${Math.floor(ch * 0.26)}px monospace`;
      ctx.fillText(`${i + 1}. ${RELICS[id].name}`, W / 2, c.y + ch * 0.32);
      ctx.fillStyle = '#e8dfc8'; let f2 = Math.floor(ch * 0.16); ctx.font = `${f2}px monospace`;
      while (ctx.measureText(RELICS[id].desc).width > cw * 0.95 && f2 > 8) { f2--; ctx.font = `${f2}px monospace`; }
      ctx.fillText(RELICS[id].desc, W / 2, c.y + ch * 0.7);
    });
    ctx.textAlign = 'left';
  }
  if (help && !title) drawHelp(ctx, W, H);
  if (title) {
    ctx.fillStyle = '#07060a'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffb347';
    ctx.font = `${Math.floor(Math.min(W * 0.12, H * 0.08))}px monospace`;
    ctx.fillText('LANTERNFALL', W / 2, H * 0.35);
    ctx.fillStyle = '#e8dfc8'; ctx.font = `${Math.floor(Math.min(W * 0.033, H * 0.03))}px monospace`;
    ctx.fillText('Your light is your life. Embers refuel it.', W / 2, H * 0.45);
    ctx.fillText('Swipe/arrows move · tap/space wait · F flare', W / 2, H * 0.5);
    ctx.fillText('The ? button (or H) in a run explains everything on screen.', W / 2, H * 0.54);
    if (best) ctx.fillText(`Best score ${best}`, W / 2, H * 0.58);
    ctx.fillStyle = '#ffb347'; ctx.fillText('Tap or press any key to begin', W / 2, H * 0.68);
    ctx.fillStyle = '#9fd3ff'; ctx.fillText(`Daily run ${dailyKey(...todayParts())}: press D or tap here` + (dailyBest ? ` (best ${dailyBest})` : ''), W / 2, H * 0.82);
    ctx.textAlign = 'left';
    return;
  }
  if (g.over) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffb347'; ctx.textAlign = 'center';
    ctx.font = `${Math.floor(H * 0.07)}px monospace`;
    ctx.fillText('The light goes out.', W / 2, H * 0.42);
    ctx.font = `${Math.floor(H * 0.04)}px monospace`;
    ctx.fillStyle = '#e8dfc8';
    ctx.fillText(`Depth ${g.depth}  Score ${g.score}  Best ${best}`, W / 2, H * 0.52);
    ctx.fillText('Tap or press any key to restart', W / 2, H * 0.6);
    ctx.textAlign = 'left';
  }
}

function restart() { game = freshGame(); draw(); }
function burst(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + clock, sp = 1.2 + (i % 3) * 0.5;
    parts.push({ x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.8, life: 0.7, max: 0.7 });
  }
}
let last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; clock += dt;
  if (!title) {
    for (const e of game.embers) {
      if (game.visible[e.y * game.floor.w + e.x] && ((clock * 60 + e.x * 7 + e.y * 13) | 0) % 40 === 0 && parts.length < 150)
        parts.push({ x: e.x + 0.5, y: e.y + 0.3, vx: Math.sin(clock + e.x) * 0.15, vy: -0.6, life: 0.8, max: 0.8 });
    }
  }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 1.5 * dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0);
  if (shake > 0 && ((clock * 60) | 0) % 2 === 0) shake--;
  draw();
  requestAnimationFrame(frame);
}
function doAct(a) {
  lungeArmed = false;
  if (game.over) { restart(); return; }
  const before = game.light;
  act(game, a);
  if (game.light > before && !game.over && a.type !== 'flare') burst(game.player.x, game.player.y, 10);
  if (game.light <= before - 4 && a.type !== 'flare' && a.type !== 'lunge') shake = 10;
  saveBest();
  draw();
}

const KEYS = {
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
};
addEventListener('keydown', (e) => {
  if (title) { startMode(e.key === 'd' || e.key === 'D'); return; }
  if (help) { help = false; e.preventDefault(); draw(); return; }
  if (game.over) { restart(); return; }
  if (e.key === '?' || e.key === 'h' || e.key === 'H') { openHelp(); e.preventDefault(); return; }
  if (game.offer) { const i = +e.key - 1; if (i >= 0 && i < game.offer.length) doAct({ type: 'relic', index: i }); return; }
  if (e.key === ' ' || e.key === '.') { doAct({ type: 'wait' }); e.preventDefault(); return; }
  if (e.key === 'f' || e.key === 'F') { doAct({ type: 'flare' }); e.preventDefault(); return; }
  const d = KEYS[e.key] || KEYS[e.key.toLowerCase()];
  if (d && e.shiftKey) { doAct({ type: 'lunge', dx: d[0], dy: d[1] }); e.preventDefault(); return; }
  if (d) { doAct({ type: 'move', dx: d[0], dy: d[1] }); e.preventDefault(); }
});

// Touch: swipe to move, tap to wait.
let t0 = null;
canvas.addEventListener('pointerdown', (e) => { t0 = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!t0) return;
  const dx = e.clientX - t0.x, dy = e.clientY - t0.y;
  t0 = null;
  if (title) { const rr = canvas.getBoundingClientRect(); startMode((e.clientY - rr.top) / rr.height > 0.75); return; }
  if (help) { help = false; draw(); return; }
  if (game.over) { restart(); return; }
  const r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
  const px = (e.clientX - r.left) * k, py = (e.clientY - r.top) * k;
  const inside = b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
  if (game.offer) { const c = cards.find(inside); if (c) doAct({ type: 'relic', index: c.index }); return; }
  if (Math.hypot(dx, dy) < 20) {
    const b = btns.find(inside);
    if (b && b.id === 'flare') { doAct({ type: 'flare' }); return; }
    if (b && b.id === 'lunge') { lungeArmed = !lungeArmed; draw(); return; }
    if (b && b.id === 'help') { openHelp(); return; }
    doAct({ type: 'wait' }); return;
  }
  const type = lungeArmed ? 'lunge' : 'move';
  if (Math.abs(dx) > Math.abs(dy)) doAct({ type, dx: Math.sign(dx), dy: 0 });
  else doAct({ type, dx: 0, dy: Math.sign(dy) });
});

addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
