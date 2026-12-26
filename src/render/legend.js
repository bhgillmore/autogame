// Shared glyph drawing + the in-game legend. One source of truth for how things look,
// so the legend can never drift from what the game actually draws.

const MONSTER_COLOR = { drip: '#5aa9e6', hollow: '#8a8a99', leech: '#7bc47f', moth: '#d9d4ff' };

export function drawMonster(ctx, type, cx, cy, ts, asleep = false) {
  ctx.fillStyle = type === 'warden' ? (asleep ? '#7a3b3b' : '#ff4d4d') : (MONSTER_COLOR[type] || '#d9d4ff');
  ctx.beginPath();
  if (type === 'drip') ctx.arc(cx, cy, ts * 0.3, 0, 7);
  else if (type === 'leech') ctx.ellipse(cx, cy, ts * 0.38, ts * 0.22, 0, 0, 7);
  else if (type === 'hollow' || type === 'warden') { const r = ts * (type === 'warden' ? 0.46 : 0.34); ctx.rect(cx - r, cy - r, 2 * r, 2 * r); }
  else { const r = ts * 0.34; ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy + r * 0.6); ctx.lineTo(cx - r, cy + r * 0.6); ctx.closePath(); }
  ctx.fill();
}

export function drawPlayer(ctx, cx, cy, ts) {
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(cx, cy, ts * 0.32, 0, 7); ctx.fill();
}

export function drawEmber(ctx, cx, cy, ts) {
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(cx, cy, ts * 0.22, 0, 7); ctx.fill();
}

function swatch(ctx, cx, cy, s, fill) {
  const h = s * 0.36;
  ctx.fillStyle = fill; ctx.fillRect(cx - h, cy - h, 2 * h, 2 * h);
  ctx.strokeStyle = 'rgba(232,223,200,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(cx - h, cy - h, 2 * h, 2 * h);
}

function drawIcon(ctx, icon, cx, cy, s) {
  if (icon === 'player') drawPlayer(ctx, cx, cy, s);
  else if (icon === 'ember') drawEmber(ctx, cx, cy, s);
  else if (icon === 'stairs') swatch(ctx, cx, cy, s, 'rgb(120,200,220)');
  else if (icon === 'floor') swatch(ctx, cx, cy, s, 'rgb(120,95,70)');
  else if (icon === 'water') swatch(ctx, cx, cy, s, 'rgb(40,85,150)');
  else if (icon === 'crystal') swatch(ctx, cx, cy, s, 'rgb(150,110,210)');
  else if (icon === 'fungus') swatch(ctx, cx, cy, s, 'rgb(70,170,110)');
  else if (icon === 'wall') swatch(ctx, cx, cy, s, 'rgb(50,42,58)');
  else if (icon === 'memory') swatch(ctx, cx, cy, s, 'rgb(30,24,18)');
  else if (icon === 'warden') drawMonster(ctx, 'warden', cx, cy, s * 0.75, false);
  else if (icon === 'flare' || icon === 'lunge') {
    const h = s * 0.36; ctx.fillStyle = 'rgba(42,36,51,0.9)'; ctx.fillRect(cx - h, cy - h, 2 * h, 2 * h);
    ctx.strokeStyle = 'rgba(232,223,200,0.5)'; ctx.strokeRect(cx - h, cy - h, 2 * h, 2 * h);
    ctx.fillStyle = '#e8dfc8'; ctx.textAlign = 'center'; ctx.font = `${Math.floor(s * 0.4)}px monospace`;
    ctx.fillText(icon === 'flare' ? 'F' : 'L', cx, cy + s * 0.02); ctx.textAlign = 'left';
  }
  else if (icon) drawMonster(ctx, icon, cx, cy, s);
}

export const LEGEND = [
  { icon: 'player', name: 'You', text: 'Your lantern. Light drains 1 per turn and shrinks your sight. At 0 you are gone.' },
  { icon: 'ember', name: 'Ember', text: 'Walk over it: +20 light.' },
  { icon: 'stairs', name: 'Stairs', text: 'Cyan tile. Descend for +10 light. Deeper is harder.' },
  { icon: 'floor', name: 'Floor and walls', text: 'Brown floor, purple walls. Very dim tiles are remembered, not in view.' },
  { icon: 'crystal', name: 'Crystal', text: 'Purple tile on crystal floors (depth 2, 6, 10...). Blocks your sight; walk into it to shatter it for 2 extra light.' },
  { icon: 'fungus', name: 'Glowmoss', text: 'Green tile on fungal floors (depth 4, 8, 12...). Step on it once for +2 light; it then fades.' },
  { icon: 'water', name: 'Water', text: 'Blue tile on flooded floors (depth 3, 7, 11...). Wading costs 1 extra light per step.' },
  { icon: 'drip', name: 'Drip', text: 'Blue circle. Creeps toward you only unseen; freezes in light. -6 on contact.' },
  { icon: 'moth', name: 'Moth', text: 'Pale triangle. Drawn to your light. Steals 5 light on contact.' },
  { icon: 'leech', name: 'Leech', text: 'Green oval, depth 3+. Clings and drains 2 light per turn. Bump it to kill.' },
  { icon: 'hollow', name: 'Hollow', text: 'Grey square, depth 4+. Fast. -8 on contact. Any in view dies to a Flare.' },
  { icon: 'warden', name: 'Warden', text: 'Boss red square, every 5th floor. Dark = asleep; wakes at low light. -12 per hit.' },
  { icon: 'flare', name: 'FLARE button', text: 'Costs 20 light. Stuns what you can see and kills Hollows. Key: F.' },
  { icon: 'lunge', name: 'LUNGE button', text: 'Costs 5 light. Tap LUNGE, then swipe to dash 2 tiles. Key: Shift + arrow.' },
];

function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(7,6,10,0.98)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb347'; ctx.font = `${Math.floor(Math.min(W * 0.06, H * 0.035))}px monospace`;
  ctx.fillText('WHAT YOU ARE LOOKING AT', W / 2, H * 0.04);
  const cw = Math.min(W * 0.94, H * 1.3), x0 = (W - cw) / 2;
  const top = H * 0.08, bottom = H * 0.93, rowH = (bottom - top) / LEGEND.length;
  const iconW = Math.min(rowH * 0.9, cw * 0.13), textX = x0 + iconW + cw * 0.025, textW = x0 + cw - textX;
  ctx.textAlign = 'left';
  LEGEND.forEach((row, i) => {
    const y = top + i * rowH, cy = y + rowH / 2;
    if (row.icon) drawIcon(ctx, row.icon, x0 + iconW / 2, cy, Math.min(rowH * 0.85, iconW));
    ctx.fillStyle = '#ffb347';
    const nameFs = Math.max(9, Math.floor(rowH * 0.2));
    ctx.font = `bold ${nameFs}px monospace`;
    ctx.fillText(row.name, textX, y + rowH * 0.18);
    let fs = Math.max(8, Math.floor(rowH * 0.19)), lines;
    const tx = textX, tw = textW;
    const budget = rowH * 0.96 - (rowH * 0.18 + nameFs * 0.9);
    for (;;) {
      ctx.font = `${fs}px monospace`;
      lines = wrap(ctx, row.text, tw);
      if (lines.length * fs * 1.18 <= budget || fs <= 8) break;
      fs--;
    }
    ctx.fillStyle = '#e8dfc8';
    lines.forEach((ln, k) => ctx.fillText(ln, tx, y + rowH * 0.18 + nameFs * 0.9 + k * fs * 1.18));
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fd3ff';
  ctx.font = `${Math.floor(Math.min(W * 0.04, H * 0.025))}px monospace`;
  ctx.fillText('Tap or press any key to close', W / 2, H * 0.965);
  ctx.textAlign = 'left';
}
