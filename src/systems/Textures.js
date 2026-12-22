import { W, H, PITCH, GOAL } from '../config.js';
import { rng, shade } from '../util.js';

// All art is drawn procedurally to canvas textures at 2x resolution (crisp on big screens).
export const S = 2;
export const FRAME_W = 56;
export const FRAME_H = 72;
export const CHAR_SCALE = 0.8 / S;   // sprites shown ~58px tall

function canvasTex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w * S, h * S);
  const ctx = tex.getContext();
  ctx.scale(S, S);
  draw(ctx, w, h);
  tex.refresh();
}

const circle = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); };
const line = (ctx, x1, y1, x2, y2, w, c) => {
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
};

export function createBaseTextures(scene) {
  canvasTex(scene, 'dot', 8, 8, (c) => { c.fillStyle = '#fff'; circle(c, 4, 4, 4); });

  canvasTex(scene, 'shadow', 40, 16, (c) => {
    const g = c.createRadialGradient(20, 8, 1, 20, 8, 20);
    g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.save(); c.scale(1, 0.4); c.beginPath(); c.arc(20, 20, 20, 0, 6.3); c.fill(); c.restore();
  });

  canvasTex(scene, 'ball', 26, 26, (c) => {
    c.translate(13, 13);
    c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); c.save(); c.clip();
    const g = c.createRadialGradient(-4, -4, 1, 0, 0, 13);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#cfd3d8');
    c.fillStyle = g; c.fillRect(-13, -13, 26, 26);
    c.fillStyle = '#1a1a1a';
    const pent = (r, rot, cx = 0, cy = 0) => {
      c.beginPath();
      for (let i = 0; i < 5; i++) { const a = rot + i * 2 * Math.PI / 5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      c.closePath(); c.fill();
    };
    pent(4.8, -Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * 2 * Math.PI / 5 + Math.PI / 5;
      line(c, Math.cos(a - 0.63) * 4.8, Math.sin(a - 0.63) * 4.8, Math.cos(a - 0.63) * 8.5, Math.sin(a - 0.63) * 8.5, 1.1, '#2a2a2a');
      pent(4.2, a + Math.PI, Math.cos(a - 0.63) * 12.2, Math.sin(a - 0.63) * 12.2);
    }
    c.restore();
    c.strokeStyle = '#222'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 11.6, 0, Math.PI * 2); c.stroke();
  });

  canvasTex(scene, 'marker', 30, 34, (c) => {
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(15, 31); c.lineTo(3, 10); c.lineTo(27, 10); c.closePath();
    c.fillStyle = '#ffd60a'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = '#111'; c.stroke();
    c.fillStyle = '#fff6a8'; c.beginPath(); c.moveTo(15, 12); c.lineTo(8, 12); c.lineTo(15, 22); c.fill();
  });

  canvasTex(scene, 'coin', 22, 22, (c) => {
    c.fillStyle = '#b8860b'; circle(c, 11, 11, 10.5);
    c.fillStyle = '#ffd60a'; circle(c, 11, 11, 8.8);
    c.fillStyle = '#ffec7a'; circle(c, 9.5, 9.5, 5);
    c.fillStyle = '#b8860b'; c.font = 'bold 12px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('K', 11, 12);
  });

  canvasTex(scene, 'crown', 90, 60, (c) => {
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(8, 52); c.lineTo(2, 14); c.lineTo(24, 30); c.lineTo(45, 4); c.lineTo(66, 30); c.lineTo(88, 14); c.lineTo(82, 52); c.closePath();
    const g = c.createLinearGradient(0, 4, 0, 52); g.addColorStop(0, '#ffe66d'); g.addColorStop(1, '#f59e0b');
    c.fillStyle = g; c.fill(); c.lineWidth = 4; c.strokeStyle = '#1a1a1a'; c.stroke();
    ['#ce1126', '#1b9e4b', '#ce1126'].forEach((col, i) => { c.fillStyle = col; circle(c, 24 + i * 21, 42, 5); });
    [[2, 14], [45, 4], [88, 14]].forEach(([x, y]) => { c.fillStyle = '#fff'; circle(c, x, y, 4); c.strokeStyle = '#111'; c.lineWidth = 2; c.stroke(); });
  });

  canvasTex(scene, 'stripes', 64, 64, (c) => {
    c.fillStyle = '#fff'; c.beginPath();
    c.moveTo(0, 32); c.lineTo(32, 0); c.lineTo(64, 0); c.lineTo(0, 64); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(64, 32); c.lineTo(32, 64); c.lineTo(64, 64); c.closePath(); c.fill();
  });

  canvasTex(scene, 'palm', 100, 170, drawPalm);
  canvasTex(scene, 'bg', W, H, drawBackground);
}

// ---------------------------------------------------------------- characters

export function buildLook(jersey, boots, hair, skin, hairCol) {
  return {
    jersey: jersey.main, trim: jersey.trim, pattern: jersey.pattern, shorts: jersey.shorts, sock: jersey.sock,
    boots: boots.color, hair: hair.id, skin, hairCol,
  };
}

export function charKey(look) {
  return 'char_' + [look.jersey, look.trim, look.pattern, look.shorts, look.sock, look.boots, look.hair, look.skin, look.hairCol].join('_').replace(/#/g, '');
}

export function ensureCharTexture(scene, look) {
  const key = charKey(look);
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, FRAME_W * S * 7, FRAME_H * S);
  const ctx = tex.getContext();
  ctx.scale(S, S);
  for (let i = 0; i < 7; i++) drawCharFrame(ctx, i * FRAME_W, look, POSES[i]);
  tex.refresh();
  for (let i = 0; i < 7; i++) tex.add(i, 0, i * FRAME_W * S, 0, FRAME_W * S, FRAME_H * S);
  return key;
}

// Leg/arm swing poses: [nearLegAngle, nearKnee, farLegAngle, farKnee, lean, dropY]
const POSES = [
  { an: 0.08, ak: 0.2, fn: -0.12, fk: 0.2, lean: 0, drop: 0 },      // idle
  { an: 0.85, ak: 0.1, fn: -0.7, fk: 0.9, lean: 0.06, drop: 0 },    // run contact
  { an: 0.1, ak: 0.5, fn: 0.25, fk: 1.5, lean: 0.06, drop: 1 },     // run pass
  { an: -0.7, ak: 0.9, fn: 0.85, fk: 0.1, lean: 0.06, drop: 0 },    // run contact 2
  { an: 0.25, ak: 1.5, fn: 0.1, fk: 0.5, lean: 0.06, drop: 1 },     // run pass 2
  { an: 1.25, ak: 0.1, fn: -0.25, fk: 0.5, lean: -0.08, drop: 0 },  // kick
  { an: 0.75, ak: 0.1, fn: 0.35, fk: 1.2, lean: -0.95, drop: 12 },  // slide tackle
];

function drawCharFrame(ctx, ox, look, p) {
  const cx = ox + 28, hipY = 45;
  const { jersey, trim, pattern, shorts, sock, boots, skin, hair, hairCol } = look;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(0, p.drop);
  // clip each frame to its own cell to avoid bleeding
  ctx.translate(cx, hipY); ctx.rotate(p.lean); ctx.translate(-cx, -hipY);

  const leg = (a, k, dark) => {
    const kx = cx + Math.sin(a) * 10, ky = hipY + Math.cos(a) * 10;
    const fa = a - k, fx = kx + Math.sin(fa) * 12, fy = ky + Math.cos(fa) * 12;
    const sh = (c) => (dark ? shade(c, -0.28) : c);
    line(ctx, cx, hipY, kx, ky, 9.5, sh(shorts));
    line(ctx, kx, ky, fx, fy, 6, sh(sock));
    ctx.fillStyle = sh(boots);
    ctx.save(); ctx.translate(fx + 3, fy + 1); ctx.rotate(-fa * 0.3);
    ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 3.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };
  const arm = (b, dark) => {
    const sx = cx, sy = 31;
    const ex = sx + Math.sin(b) * 8, ey = sy + Math.cos(b) * 8;
    const hx = ex + Math.sin(b + 0.55) * 7, hy = ey + Math.cos(b + 0.55) * 7;
    line(ctx, ex, ey, hx, hy, 4.6, dark ? shade(skin, -0.25) : skin);
    line(ctx, sx, sy, ex, ey, 6.4, dark ? shade(jersey, -0.28) : jersey);
  };

  // far limbs
  leg(p.fn, p.fk, true);
  arm(-p.an * 0.8, true);

  // hair behind head (afro / dreads / braids)
  const hx = cx + 1, hy = 15;
  if (hair === 'afro') { ctx.fillStyle = hairCol; circle(ctx, hx - 1, hy - 3, 12); }
  if (hair === 'dreads' || hair === 'braids') {
    ctx.strokeStyle = hairCol; ctx.lineWidth = hair === 'dreads' ? 3.2 : 2.6;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(hx - 3 - i * 1.6, hy - 5 + i * 2);
      ctx.quadraticCurveTo(hx - 9 - i, hy + 4, hx - 8 - i * 1.3 + (hair === 'braids' ? 2 : 0), hy + 15 + i);
      ctx.stroke();
      if (hair === 'dreads') { ctx.fillStyle = ['#ffd60a', '#ce1126', '#1b9e4b', '#ffd60a'][i]; circle(ctx, hx - 8 - i * 1.3, hy + 15 + i, 1.4); }
    }
  }

  // torso
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - 8, 28); ctx.quadraticCurveTo(cx, 25, cx + 8, 28);
  ctx.lineTo(cx + 7.5, 46); ctx.lineTo(cx - 7.5, 46); ctx.closePath();
  ctx.clip();
  ctx.fillStyle = jersey; ctx.fillRect(cx - 10, 22, 20, 26);
  ctx.fillStyle = trim;
  if (pattern === 'stripes') for (let i = -8; i < 9; i += 6) ctx.fillRect(cx + i, 22, 3, 26);
  if (pattern === 'hoops') for (let y = 29; y < 46; y += 7) ctx.fillRect(cx - 10, y, 20, 3.5);
  if (pattern === 'tri') {
    ctx.fillStyle = '#ce1126'; ctx.fillRect(cx - 10, 22, 20, 9);
    ctx.fillStyle = '#fcd116'; ctx.fillRect(cx - 10, 31, 20, 8);
    ctx.fillStyle = '#1b9e4b'; ctx.fillRect(cx - 10, 39, 20, 9);
  }
  if (pattern === 'star') {
    ctx.fillStyle = trim; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.2 : 5; const a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(cx + 1 + Math.cos(a) * r, 36 + Math.sin(a) * r); }
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(cx - 10, 44, 20, 3); // hem shade
  ctx.restore();
  ctx.strokeStyle = trim; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx - 5, 27.5); ctx.quadraticCurveTo(cx, 30, cx + 5, 27.5); ctx.stroke();
  ctx.fillStyle = shorts; ctx.fillRect(cx - 8, 44, 16, 3.5);

  // near leg
  leg(p.an, p.ak, false);

  // neck + head
  ctx.fillStyle = shade(skin, -0.12); ctx.fillRect(cx - 2.5, 21, 6, 8);
  ctx.fillStyle = skin; circle(ctx, hx, hy, 8);
  ctx.fillStyle = shade(skin, -0.18); circle(ctx, hx - 4, hy + 1, 2.2); // ear
  ctx.fillStyle = '#fff'; circle(ctx, hx + 4.3, hy - 0.5, 2);
  ctx.fillStyle = '#111'; circle(ctx, hx + 4.9, hy - 0.4, 1.2);
  ctx.strokeStyle = shade(skin, -0.45); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + 3, hy + 4); ctx.lineTo(hx + 6, hy + 3.6); ctx.stroke();
  // hair on top
  ctx.fillStyle = hairCol;
  if (hair === 'short' || hair === 'dreads' || hair === 'braids') {
    ctx.beginPath(); ctx.arc(hx - 0.5, hy, 8.6, Math.PI * 0.92, Math.PI * 2.08); ctx.lineTo(hx + 4, hy - 4); ctx.lineTo(hx - 7, hy - 1); ctx.fill();
  }
  if (hair === 'afro') { circle(ctx, hx - 1, hy - 6, 9); ctx.fillStyle = skin; circle(ctx, hx + 3.5, hy + 1, 6.4); ctx.fillStyle = skin; ctx.fillRect(hx, hy - 4, 8, 8); ctx.fillStyle = '#fff'; circle(ctx, hx + 4.3, hy - 0.5, 2); ctx.fillStyle = '#111'; circle(ctx, hx + 4.9, hy - 0.4, 1.2); }
  if (hair === 'fade') {
    ctx.fillRect(hx - 6, hy - 11, 13, 6);
    ctx.fillStyle = shade(hairCol, 0.25); ctx.beginPath(); ctx.arc(hx - 1, hy, 8.4, Math.PI * 0.95, Math.PI * 1.35); ctx.lineTo(hx - 1, hy); ctx.fill();
  }
  if (hair === 'mohawk') {
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(hx - 6, hy - 6); ctx.lineTo(hx - 4, hy - 14); ctx.lineTo(hx, hy - 10); ctx.lineTo(hx + 2, hy - 15); ctx.lineTo(hx + 5, hy - 8); ctx.lineTo(hx + 4, hy - 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = shade(hairCol, 0.1); ctx.beginPath(); ctx.arc(hx - 0.5, hy, 8.4, Math.PI * 1.0, Math.PI * 1.35); ctx.lineTo(hx, hy); ctx.fill();
  }
  if (hair === 'bald') { ctx.fillStyle = 'rgba(255,255,255,.35)'; circle(ctx, hx - 1, hy - 5, 2); }

  // near arm
  arm(-p.an * 0.8 + (p.an === 1.25 ? -0.6 : 0), false);
  ctx.restore();
}

// ------------------------------------------------------------------ palm tree

function drawPalm(c) {
  c.lineCap = 'round';
  // trunk
  c.strokeStyle = '#6b4423'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(48, 168); c.quadraticCurveTo(60, 110, 50, 56); c.stroke();
  c.strokeStyle = '#8a5a2e'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(47, 168); c.quadraticCurveTo(58, 110, 49, 56); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) { const t = i / 12; const y = 160 - t * 100; const x = 48 + Math.sin(t * 2.4) * 8; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y + 2); c.stroke(); }
  // fronds
  const cols = ['#1e7a34', '#2a9d3f', '#38b24a'];
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + (i / 8) * Math.PI + (i % 2 ? 0.08 : -0.08);
    const len = 44 + (i % 3) * 6;
    const ex = 50 + Math.cos(a) * len, ey = 52 + Math.sin(a) * len * 0.55 + len * 0.35;
    const mx = 50 + Math.cos(a) * len * 0.55, my = 52 + Math.sin(a) * len * 0.9 - 6;
    c.fillStyle = cols[i % 3];
    c.beginPath(); c.moveTo(50, 54); c.quadraticCurveTo(mx, my - 6, ex, ey); c.quadraticCurveTo(mx, my + 8, 50, 54); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(50, 54); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
  }
  c.fillStyle = '#5a3a12'; circle(c, 46, 60, 4.5); circle(c, 54, 61, 4.5); circle(c, 50, 65, 4.5);
}

// ----------------------------------------------------------------- background

function drawBackground(c) {
  const r = rng(11);
  const { L, R, T, B, CY } = PITCH;
  const GT = CY - GOAL.H / 2, GB = CY + GOAL.H / 2;

  // sky
  let g = c.createLinearGradient(0, 0, 0, 140);
  g.addColorStop(0, '#2fa4f0'); g.addColorStop(1, '#c4ecff');
  c.fillStyle = g; c.fillRect(0, 0, W, 150);
  c.fillStyle = '#fff6b0'; circle(c, 830, 30, 20);
  c.fillStyle = 'rgba(255,255,255,.85)';
  [[120, 26], [330, 16], [560, 30], [720, 14]].forEach(([x, y]) => { circle(c, x, y, 11); circle(c, x + 14, y + 3, 14); circle(c, x + 30, y, 10); });

  // buildings
  const cols = ['#ffb703', '#2ec4b6', '#e63946', '#8ecae6', '#f72585', '#80ed99', '#fb8500', '#b5179e', '#ffd166'];
  const signs = ['PURE WATER', 'CHOP BAR', 'BARBER', 'KENKEY', 'PROVISIONS', 'FRESH FISH', 'MOBILE MONEY', 'SALON'];
  let x = -6, i = 0;
  while (x < W) {
    const w = 92 + Math.floor(r() * 50), h = 78 + Math.floor(r() * 30), top = 128 - h, col = cols[i % cols.length];
    c.fillStyle = col; c.fillRect(x, top, w, h);
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + w - 6, top, 6, h);
    c.fillStyle = '#7a7f87'; c.fillRect(x - 2, top - 7, w + 4, 8);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1;
    for (let k = x; k < x + w; k += 5) { c.beginPath(); c.moveTo(k, top - 7); c.lineTo(k, top + 1); c.stroke(); }
    const n = Math.max(2, Math.floor(w / 34));
    for (let k = 0; k < n; k++) {
      const wx = x + 10 + k * ((w - 20) / n), wy = top + 14;
      c.fillStyle = '#16324f'; c.fillRect(wx, wy, 16, 20);
      c.fillStyle = '#7fd1ff'; c.fillRect(wx + 1.5, wy + 1.5, 6, 17); c.fillRect(wx + 8.5, wy + 1.5, 6, 8);
      c.fillStyle = shade(col, -0.35); c.fillRect(wx - 5, wy, 4, 20); c.fillRect(wx + 17, wy, 4, 20);
    }
    c.fillStyle = '#fff'; c.fillRect(x + 8, top + 42, Math.min(w - 16, 74), 13);
    c.fillStyle = '#222'; c.font = 'bold 9px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(signs[(i * 3) % signs.length], x + 8 + Math.min(w - 16, 74) / 2, top + 49);
    if (i % 3 === 1) { c.fillStyle = '#e8e8e8'; c.fillRect(x + w - 24, top + 62, 14, 10); c.fillStyle = '#999'; c.fillRect(x + w - 22, top + 64, 10, 6); }
    // laundry line
    if (i % 2 === 0) {
      c.strokeStyle = '#444'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 4, top + 58); c.quadraticCurveTo(x + w / 2, top + 66, x + w - 6, top + 58); c.stroke();
      ['#fff', '#ff5d8f', '#ffe66d', '#4cc9f0'].forEach((cl, k) => { c.fillStyle = cl; c.fillRect(x + 12 + k * 16, top + 61 + (k % 2), 8, 11); });
    }
    x += w; i++;
  }

  // bunting
  for (let sx = 0; sx < W; sx += 240) {
    const x0 = sx, x1 = sx + 240, y0 = 60, sag = 20;
    c.strokeStyle = '#222'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 + sag * 2, x1, y0); c.stroke();
    const flags = ['#ce1126', '#fcd116', '#1b9e4b', '#111'];
    for (let k = 0; k < 12; k++) {
      const t = (k + 0.5) / 12, px = x0 + (x1 - x0) * t, py = y0 + 2 * sag * t * (1 - t) * 2 * 0.5 * 2;
      c.fillStyle = flags[k % 4]; c.beginPath(); c.moveTo(px - 6, py); c.lineTo(px + 6, py); c.lineTo(px, py + 13); c.closePath(); c.fill();
    }
  }

  // boundary wall with spectators peeking over
  for (let k = 0; k < 16; k++) {
    const px = 50 + k * 56 + r() * 20;
    c.fillStyle = ['#5c3a1e', '#8d5524', '#3b2415', '#a0662f'][k % 4]; circle(c, px, 118, 6);
    c.fillStyle = cols[(k * 2) % cols.length]; c.beginPath(); c.ellipse(px, 130, 9, 8, 0, Math.PI, 0); c.fill();
  }
  c.fillStyle = '#f4a261'; c.fillRect(0, 126, W, 24);
  c.fillStyle = '#ffd7a8'; c.fillRect(0, 124, W, 5);
  c.strokeStyle = 'rgba(120,50,10,.35)'; c.lineWidth = 1;
  for (let yy = 136; yy < 150; yy += 7) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
  for (let xx = 0; xx < W; xx += 28) { c.beginPath(); c.moveTo(xx, 129); c.lineTo(xx, 136); c.moveTo(xx + 14, 136); c.lineTo(xx + 14, 143); c.stroke(); }
  c.fillStyle = '#2b2d42'; c.font = 'bold 15px Impact, Arial Black, sans-serif'; c.textAlign = 'center';
  c.fillText('STREET KINGS  •  TAMALE', 480, 141);

  // ground (red earth) + speckles
  c.fillStyle = '#b5683a'; c.fillRect(0, 150, W, H - 150);
  for (let k = 0; k < 2600; k++) {
    c.fillStyle = r() < 0.5 ? 'rgba(60,20,0,.10)' : 'rgba(255,220,170,.10)';
    c.fillRect(r() * W, 150 + r() * (H - 150), 1 + r() * 2.5, 1 + r() * 2);
  }
  // pitch concrete
  c.fillStyle = '#d3c9b4'; c.fillRect(L, T, R - L, B - T);
  for (let k = 0; k < 3000; k++) {
    c.fillStyle = r() < 0.5 ? 'rgba(80,70,50,.09)' : 'rgba(255,255,255,.12)';
    c.fillRect(L + r() * (R - L), T + r() * (B - T), 1 + r() * 2, 1 + r() * 2);
  }
  // concrete slab joints and worn patches
  c.strokeStyle = 'rgba(90,80,60,.25)'; c.lineWidth = 1.5;
  for (let xx = L + 130; xx < R; xx += 130) { c.beginPath(); c.moveTo(xx, T); c.lineTo(xx, B); c.stroke(); }
  for (let yy = T + 112; yy < B; yy += 112) { c.beginPath(); c.moveTo(L, yy); c.lineTo(R, yy); c.stroke(); }
  for (let k = 0; k < 9; k++) {
    const px = L + r() * (R - L), py = T + r() * (B - T);
    const gr = c.createRadialGradient(px, py, 2, px, py, 40 + r() * 40);
    gr.addColorStop(0, 'rgba(120,100,70,.18)'); gr.addColorStop(1, 'rgba(120,100,70,0)');
    c.fillStyle = gr; c.fillRect(px - 90, py - 90, 180, 180);
  }
  // crown + text painted in the centre
  c.globalAlpha = 0.22; c.fillStyle = '#c1121f'; c.font = 'bold 54px Impact, Arial Black, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('KINGS', 480, CY + 2); c.globalAlpha = 1;

  // pitch paint
  c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 3.2; c.lineJoin = 'round';
  c.strokeRect(L + 1.5, T + 1.5, R - L - 3, B - T - 3);
  c.beginPath(); c.moveTo(480, T); c.lineTo(480, B); c.stroke();
  c.beginPath(); c.arc(480, CY, 52, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#fff'; circle(c, 480, CY, 4);
  for (const side of [-1, 1]) {
    const gx = side < 0 ? L : R;
    c.strokeRect(side < 0 ? gx : gx - 105, CY - 110, 105, 220);
    c.strokeRect(side < 0 ? gx : gx - 42, CY - 58, 42, 116);
    const px = gx - side * 75;
    circle(c, px, CY, 3.5);
    c.beginPath();
    c.arc(px, CY, 46, side < 0 ? -0.95 : Math.PI - 0.95, side < 0 ? 0.95 : Math.PI + 0.95); c.stroke();
  }
  // worn paint
  for (let k = 0; k < 90; k++) {
    c.fillStyle = 'rgba(211,201,180,.7)';
    c.fillRect(L + r() * (R - L), T + r() * (B - T), 2 + r() * 6, 1 + r() * 3);
  }

  // top-wall shadow onto pitch
  g = c.createLinearGradient(0, T, 0, T + 26); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(L, T, R - L, 26);

  // side curbs (leaving goal mouths open) and front wall
  for (const side of [-1, 1]) {
    const gx = side < 0 ? L : R, x0 = side < 0 ? gx - 9 : gx;
    c.fillStyle = '#e76f51'; c.fillRect(x0, T, 9, GT - T); c.fillRect(x0, GB, 9, B - GB);
    c.fillStyle = '#ffb59d'; c.fillRect(x0 + (side < 0 ? 0 : 6), T, 3, GT - T); c.fillRect(x0 + (side < 0 ? 0 : 6), GB, 3, B - GB);
  }
  c.fillStyle = '#1f7a8c'; c.fillRect(L - 9, B, R - L + 18, 20);
  c.fillStyle = '#4fb0c6'; c.fillRect(L - 9, B, R - L + 18, 6);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(L - 9, B + 20, R - L + 18, 6);
  c.fillStyle = '#fff'; c.font = 'bold 12px Arial'; c.textAlign = 'center'; c.fillText('NO PARKING  •  KEEP GHANA CLEAN  •  PLAY FAIR', 480, B + 13);

  // goals with nets
  for (const side of [-1, 1]) {
    const gx = side < 0 ? L : R, bx = gx + side * GOAL.D;
    const nx = Math.min(gx, bx);
    c.fillStyle = 'rgba(20,20,40,.35)'; c.fillRect(nx, GT, GOAL.D, GOAL.H);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1;
    for (let k = 0; k <= GOAL.D; k += 6) { c.beginPath(); c.moveTo(nx + k, GT); c.lineTo(nx + k, GB); c.stroke(); }
    for (let k = 0; k <= GOAL.H; k += 6) { c.beginPath(); c.moveTo(nx, GT + k); c.lineTo(nx + GOAL.D, GT + k); c.stroke(); }
    c.strokeStyle = '#fff'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(gx, GT); c.lineTo(bx, GT); c.lineTo(bx, GB); c.lineTo(gx, GB); c.stroke();
    [GT, GB].forEach((py) => {
      c.fillStyle = 'rgba(0,0,0,.3)'; circle(c, gx + 1, py + 3, 6);
      c.fillStyle = '#fff'; circle(c, gx, py, 5.5);
      c.fillStyle = '#ce1126'; circle(c, gx, py, 2.6);
    });
  }

  // bottom strip details: gutter + stones
  g = c.createLinearGradient(0, B + 26, 0, H); g.addColorStop(0, 'rgba(0,0,0,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, B + 26, W, H - B - 26);
}
