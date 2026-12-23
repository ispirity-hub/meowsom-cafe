// Meowsom Cafe: plush-style art. Everything except the five cats is drawn here once
// into small canvases, lit from the upper right to match the character renders.
const TAU = Math.PI * 2;
function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rand = rng(7);
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, t) { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const lite = (c, t) => mix(c, '#fffbe8', t), dark = (c, t) => mix(c, '#2a1640', t);
function mk(w, h, s, fn) {
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * s)); c.height = Math.max(1, Math.ceil(h * s));
  const g = c.getContext('2d'); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; fn(g); c.w = w; c.h = h; return c;
}
const P = d => new Path2D(d);
function ell(x, y, rx, ry, r = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, TAU); return p; }
function rr(x, y, w, h, r) { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; }

// A soft toy surface: radial light plus short hairs that spill over the edge.
function plush(g, p, b, col, o = {}) {
  const [x, y, w, h] = b, len = o.len ?? 4, m = Math.max(w, h);
  const gr = g.createRadialGradient(x + w * .64, y + h * .24, 0, x + w * .5, y + h * .5, m * .74);
  gr.addColorStop(0, lite(col, .32)); gr.addColorStop(.45, col); gr.addColorStop(1, dark(col, o.shade ?? .3));
  g.fillStyle = gr; g.fill(p);
  if (o.fur === 0) return;
  const M = g.getTransform(), n = Math.min(2600, w * h * (o.dens ?? .16)), sets = [lite(col, .3), lite(col, .12), dark(col, .1), dark(col, .2)].map(c => [c, new Path2D()]);
  for (let i = 0; i < n; i++) {
    const a = x + rand() * w, c = y + rand() * h;
    if (!g.isPointInPath(p, M.a * a + M.e, M.d * c + M.f)) continue;
    const u = (a - x) / w, v = (c - y) / h, lit = u * .55 - v * .8 + .35 + (rand() - .5) * .9;
    const k = lit > .45 ? 0 : lit > .1 ? 1 : lit > -.25 ? 2 : 3;
    const an = Math.atan2(v - .35, u - .5) + (rand() - .5) * .9, l = len * (.6 + rand() * .7), q = sets[k][1];
    q.moveTo(a, c); q.quadraticCurveTo(a + Math.cos(an) * l * .6, c + Math.sin(an) * l * .6, a + Math.cos(an) * l, c + Math.sin(an) * l + l * .25);
  }
  g.lineWidth = o.lw ?? .8; g.globalAlpha = o.alpha ?? .5;
  for (const [c, q] of sets) { g.strokeStyle = c; g.stroke(q); }
  g.globalAlpha = 1;
}
const ball = (g, x, y, rx, ry, col, o) => plush(g, ell(x, y, rx, ry, o?.rot), [x - Math.max(rx, o?.rot ? ry : 0), y - Math.max(ry, o?.rot ? rx : 0), 2 * Math.max(rx, o?.rot ? ry : 0), 2 * Math.max(ry, o?.rot ? rx : 0)], col, o);
function wood(g, x, y, w, h, col, r = 6, planks = 0) {
  const p = rr(x, y, w, h, r), gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, lite(col, .25)); gr.addColorStop(.18, col); gr.addColorStop(1, dark(col, .22));
  g.fillStyle = gr; g.fill(p); g.save(); g.clip(p); g.lineWidth = 1;
  for (let i = 0; i < w * h / 700 + 2; i++) {
    const a = x + rand() * w, c = y + rand() * h, l = 20 + rand() * 60; g.strokeStyle = dark(col, .35); g.globalAlpha = .13;
    g.beginPath(); g.moveTo(a, c); g.bezierCurveTo(a + l * .3, c + 2, a + l * .7, c - 2, a + l, c); g.stroke();
  }
  g.globalAlpha = .3; g.strokeStyle = dark(col, .5); g.lineWidth = 2;
  if (planks) for (let a = x + planks; a < x + w - 4; a += planks) { g.beginPath(); g.moveTo(a, y); g.lineTo(a, y + h); g.stroke(); }
  g.restore(); g.globalAlpha = 1;
}
function shadow(g, x, y, rx, ry, a = .22) { // falls to the left, like the character art
  g.save(); g.translate(x - rx * .22, y); g.scale(rx, ry);
  const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(28,42,40,${a})`); q.addColorStop(.55, `rgba(28,42,40,${a * .7})`); q.addColorStop(1, 'rgba(28,42,40,0)');
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
}
function eye(g, x, y, r) {
  const q = g.createRadialGradient(x + r * .2, y + r * .5, 0, x, y, r); q.addColorStop(0, '#4a3226'); q.addColorStop(.7, '#17121c'); q.addColorStop(1, '#0d0a12');
  g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * .35, y - r * .4, r * .3, 0, TAU); g.fill();
}
function blush(g, x, y, r) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,110,110,.6)'); q.addColorStop(1, 'rgba(255,110,110,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

/* ---------- fruit, 64 x 64 ---------- */
const leafG = '#5d9c36';
const FRUIT_ART = {
  orange(g) {
    ball(g, 32, 38, 24, 23, '#f58a1c', { len: 2 }); g.fillStyle = 'rgba(160,70,0,.28)'; for (let i = 0; i < 26; i++) { const a = rand() * TAU, r = Math.sqrt(rand()) * 20; g.fill(ell(32 + Math.cos(a) * r, 39 + Math.sin(a) * r, .9, .9)); }
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(ell(42, 29, 6, 4, .6)); g.strokeStyle = '#4c8a2c'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(32, 17); g.quadraticCurveTo(32, 12, 29, 7); g.stroke();
    plush(g, P('M32 15Q38 1 56 4Q53 19 32 15Z'), [32, 2, 24, 15], leafG, { len: 2 });
  },
  straw(g) {
    plush(g, P('M32 60C14 52 5 34 9 23C13 12 25 12 32 17C39 12 51 12 55 23C59 34 50 52 32 60Z'), [6, 12, 52, 50], '#e23a3c', { len: 2.5 });
    g.fillStyle = '#ffd66e'; for (const [x, y] of [[20, 28], [32, 27], [44, 28], [25, 39], [39, 39], [32, 49]]) g.fill(ell(x, y, 1.7, 2.6));
    for (const a of [-1.1, -.5, 0, .5, 1.1]) { g.save(); g.translate(32, 15); g.rotate(a * 1.15); ball(g, 0, 7, 4.5, 9, leafG, { len: 2 }); g.restore(); }
    g.strokeStyle = '#4c8a2c'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 14); g.quadraticCurveTo(32, 8, 35, 5); g.stroke();
  },
  melon(g) {
    ball(g, 32, 36, 27, 24, '#7fbf4d', { len: 2.5 }); g.save(); g.clip(ell(32, 36, 27, 24)); g.strokeStyle = '#2f7a35'; g.lineWidth = 5; g.globalAlpha = .9;
    for (const k of [-24, -12, 0, 12, 24]) { g.beginPath(); g.moveTo(32 + k * .3, 10); g.bezierCurveTo(32 + k * 1.35 + 2, 24, 32 + k * 1.35 - 2, 48, 32 + k * .3, 62); g.stroke(); }
    g.globalAlpha = 1; g.restore(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(ell(43, 24, 7, 4, .6));
    g.strokeStyle = '#5d9c36'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(32, 13); g.bezierCurveTo(30, 4, 40, 2, 40, 7); g.bezierCurveTo(40, 11, 34, 9, 37, 5); g.stroke();
  },
  pine(g) {
    for (const [a, l] of [[-.9, 15], [.9, 15], [-.45, 19], [.45, 19], [0, 22]]) { g.save(); g.translate(32, 24); g.rotate(a); plush(g, P(`M-5 0Q-6 ${-l * .6} 0 ${-l}Q6 ${-l * .6} 5 0Z`), [-6, -l, 12, l], '#4f9a45', { len: 2 }); g.restore(); }
    ball(g, 32, 41, 18, 21, '#f3bd3a', { len: 2 }); g.save(); g.clip(ell(32, 41, 18, 21)); g.strokeStyle = '#c98518'; g.lineWidth = 1.5; g.globalAlpha = .75;
    for (let k = -50; k < 60; k += 10) { g.beginPath(); g.moveTo(32 + k - 26, 18); g.lineTo(32 + k + 26, 66); g.moveTo(32 + k + 26, 18); g.lineTo(32 + k - 26, 66); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  },
  mango(g) {
    ball(g, 32, 38, 24, 22, '#74347a', { len: 2.5 }); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(ell(42, 30, 6, 4, .6));
    for (const [x, y] of [[20, 20], [44, 20], [32, 15], [32, 24]]) ball(g, x, y, 10, 6.5, '#8dbb45', { len: 2 });
    g.strokeStyle = '#6f9a34'; g.lineWidth = 6; g.beginPath(); g.moveTo(32, 17); g.quadraticCurveTo(32, 9, 37, 6); g.stroke();
  },
};
/* ---------- drinks, 64 x 84 ---------- */
const JUICE = { orange: '#ffa22b', straw: '#f58ba0', melon: '#ff6f78', pine: '#ffd04a', mango: '#efe2f4' };
function cup(g, f, f2) { // f2: second fruit of a mix, poured as a lower layer
  g.strokeStyle = { orange: '#4f9a45', straw: '#e23a3c', melon: '#2f7a35', pine: '#f07f1c', mango: '#74347a' }[f]; g.lineWidth = 5; g.beginPath(); g.moveTo(36, 40); g.lineTo(44, 6); g.lineTo(52, 4); g.stroke();
  const c = P('M11 30L17 77Q18 82 24 82L40 82Q46 82 47 77L53 30Z'), gr = g.createLinearGradient(11, 0, 53, 0);
  gr.addColorStop(0, dark(JUICE[f], .18)); gr.addColorStop(.6, JUICE[f]); gr.addColorStop(.85, lite(JUICE[f], .45)); gr.addColorStop(1, JUICE[f]); g.fillStyle = gr; g.fill(c);
  g.save(); g.clip(c);
  if (f === 'melon') { g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 34; i++) g.fill(ell(12 + rand() * 40, 34 + rand() * 44, 1.4, 1.4)); }
  if (f === 'orange') { g.fillStyle = 'rgba(240,110,10,.4)'; for (let i = 0; i < 22; i++) g.fill(ell(14 + rand() * 36, 36 + rand() * 42, 2.6, 1.2, rand() * 3)); }
  if (f === 'pine') { g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 16; i++) g.fill(ell(15 + rand() * 34, 38 + rand() * 40, 1 + rand() * 2, 1 + rand() * 2)); }
  if (f === 'mango') { g.fillStyle = '#8d4a95'; g.fill(P('M10 62Q22 54 34 62T56 60V84H10Z')); }
  if (f === 'straw') { g.fillStyle = 'rgba(226,58,60,.45)'; g.fill(P('M10 58Q20 66 32 58T56 60V84H10Z')); }
  if (f2) { const q = g.createLinearGradient(0, 48, 0, 66); q.addColorStop(0, PULP[f2] + '00'); q.addColorStop(.6, PULP[f2]); g.fillStyle = q; g.fill(P('M8 50Q20 44 32 50T58 48V84H8Z')); }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(P('M44 36L48 36L43 74L40 74Z'));
  ball(g, 32, 28, 22, 10, f === 'pine' ? '#fff0b8' : f === 'orange' ? '#ffd79a' : f === 'melon' ? '#ffb4b4' : '#fff6ee', { len: 2, shade: .12 });
  if (f2) { g.save(); g.translate(25, 2); g.scale(.4, .4); FRUIT_ART[f2](g); g.restore(); }
  g.save(); g.translate(f2 ? 4 : 8, 2); g.scale(.46, .46); FRUIT_ART[f](g); g.restore();
}
const DRINK_ART = {
  orange0: g => cup(g, 'orange'),
  straw0: g => cup(g, 'straw'), melon0: g => cup(g, 'melon'), pine0: g => cup(g, 'pine'), mango0: g => cup(g, 'mango'),
  straw1(g) { // parfait
    g.fillStyle = '#dfeaf2'; g.fill(rr(29, 66, 6, 12, 2)); g.fill(ell(32, 79, 14, 4));
    const c = P('M12 26L22 64Q24 68 32 68Q40 68 42 64L52 26Z'); g.fillStyle = '#fff3ea'; g.fill(c); g.save(); g.clip(c);
    ['#e23a3c', '#fff3ea', '#f58ba0', '#f0c27a'].forEach((k, i) => { g.fillStyle = k; g.fillRect(8, 60 - i * 9, 50, 9); }); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(P('M44 28L48 28L39 62L36 62Z')); g.restore();
    ball(g, 24, 25, 12, 10, '#fff6ee', { len: 2, shade: .12 }); ball(g, 40, 25, 12, 10, '#f9b9c4', { len: 2, shade: .12 }); g.save(); g.translate(18, -2); g.scale(.44, .44); FRUIT_ART.straw(g); g.restore();
  },
  mango1(g) { // ice cream bowl
    ball(g, 21, 38, 15, 15, '#c9a2d6', { len: 2.5, shade: .16 }); ball(g, 43, 38, 15, 15, '#f7efe6', { len: 2.5, shade: .14 }); ball(g, 32, 27, 15, 14, '#9a59a6', { len: 2.5, shade: .16 });
    g.save(); g.translate(20, 0); g.scale(.4, .4); FRUIT_ART.mango(g); g.restore();
    const c = P('M5 46H59Q57 70 40 73L42 79H22L24 73Q7 70 5 46Z'), q = g.createLinearGradient(5, 0, 59, 0); q.addColorStop(0, '#2f63b0'); q.addColorStop(.7, '#5d98e0'); q.addColorStop(1, '#3f78c6'); g.fillStyle = q; g.fill(c);
  },
};
function heart(g, x, y, r, col = '#e8364a') { plush(g, P(`M${x} ${y + r}C${x - r * 1.7} ${y - r * .1} ${x - r * .9} ${y - r * 1.2} ${x} ${y - r * .4}C${x + r * .9} ${y - r * 1.2} ${x + r * 1.7} ${y - r * .1} ${x} ${y + r}Z`), [x - r, y - r, 2 * r, 2 * r], col, { len: 1.5, shade: .2 }); }
function coin(g, x, y, r) {
  const q = g.createLinearGradient(x - r, y + r, x + r, y - r); q.addColorStop(0, '#d98a12'); q.addColorStop(.5, '#ffc93c'); q.addColorStop(1, '#fff0a8');
  g.fillStyle = '#b86d08'; g.beginPath(); g.arc(x - r * .05, y + r * .1, r, 0, TAU); g.fill(); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = '#c77b0c'; g.beginPath(); g.ellipse(x, y + r * .25, r * .34, r * .27, 0, 0, TAU); for (const [a, b] of [[-.4, -.05], [-.15, -.35], [.17, -.35], [.42, -.05]]) { g.moveTo(x + a * r + r * .13, y + b * r); g.arc(x + a * r, y + b * r, r * .13, 0, TAU); } g.fill();
}

/* ---------- forest guests, 130 x 150, feet at y=142 ---------- */
const GUESTS = [
  { n: 'กระต่าย', c: '#f3e3d3', m: '#fff8f0', ear: 'long' }, { n: 'หมีน้อย', c: '#a56a3c', m: '#e8c79a', ear: 'round' },
  { n: 'จิ้งจอก', c: '#e8742c', m: '#fff1e0', ear: 'point', tail: 1 }, { n: 'เม่น', c: '#d9ac7c', m: '#f6dfc0', ear: 'round', spikes: 1 },
  { n: 'กระรอก', c: '#b85f30', m: '#f7dcb8', ear: 'point', tail: 2 }, { n: 'เป็ด', c: '#ffd451', m: '#fff0b0', beak: 1 }, { n: 'กบ', c: '#83c24e', m: '#e5f2b4', frog: 1 },
];
// mood: 0 calm, 1 happy, 2 seen from behind (the dance show audience)
function guest(g, k, mood) {
  const { c, m, ear, tail, spikes, beak, frog } = GUESTS[k];
  if (tail === 2) { ball(g, 104, 92, 17, 32, c, { len: 6, rot: .25 }); ball(g, 97, 62, 14, 14, lite(c, .2), { len: 6 }); }
  if (tail === 1) { ball(g, 103, 108, 12, 25, c, { len: 6, rot: .8 }); ball(g, 116, 95, 9, 10, m, { len: 5 }); }
  if (spikes) { ball(g, 65, 62, 48, 46, '#6d4a35', { len: 13, dens: .5, lw: 1.6, alpha: .9 }); ball(g, 65, 106, 38, 32, '#6d4a35', { len: 11, dens: .5, lw: 1.6, alpha: .9 }); }
  if (ear === 'long') for (const [x, r] of [[46, -.16], [84, .16]]) { ball(g, x, 26, 11, 27, c, { rot: r }); ball(g, x, 29, 5, 18, '#f3a9a9', { rot: r, fur: 0 }); }
  if (ear === 'round') for (const x of [33, 97]) { ball(g, x, 34, 14, 14, c); ball(g, x, 36, 7, 7, m, { len: 2 }); }
  if (ear === 'point') for (const s of [-1, 1]) { const X = 65 + s * 34; plush(g, P(`M${X - 15} 48Q${X + s * 5} 0 ${X + s * 12} 14Q${X + 18} 32 ${X + 14} 52Z`), [X - 18, 8, 36, 44], c); g.fillStyle = '#f3b0a0'; g.fill(P(`M${X - 6} 42Q${X + s * 5} 14 ${X + s * 8} 24L${X + 8} 44Z`)); }
  if (frog) for (const x of [42, 88]) ball(g, x, 32, 15, 15, c);
  for (const x of [48, 82]) ball(g, x, 135, 14, 8, beak ? '#f08a24' : dark(c, .06), { len: 3 });
  ball(g, 65, 108, 30, 31, c); if (mood !== 2) ball(g, 65, 112, 19, 23, m, { shade: .12 });
  ball(g, 36, 104, 9, 16, c, { rot: .45 }); ball(g, 94, 104, 9, 16, c, { rot: -.45 });
  ball(g, 65, 62, spikes ? 38 : 43, spikes ? 33 : 37, c); if (mood === 2) return; if (!beak) ball(g, 65, 74, 23, 17, m, { len: 3, shade: .1 });
  const ey = frog ? 32 : 60, ex = frog ? 23 : 21;
  if (mood) { g.strokeStyle = '#2b1c22'; g.lineWidth = 3.6; for (const s of [-1, 1]) { g.beginPath(); g.arc(65 + s * ex, ey + 4, 7, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); } }
  else for (const s of [-1, 1]) { if (frog) { g.fillStyle = '#fff'; g.fill(ell(65 + s * ex, ey, 11, 11)); } eye(g, 65 + s * ex, ey, frog ? 7.5 : 7); }
  blush(g, 34, 73, 11); blush(g, 96, 73, 11);
  if (beak) { plush(g, P('M49 70Q65 60 81 70Q78 82 65 82Q52 82 49 70Z'), [49, 62, 32, 20], '#f08a24', { fur: 0 }); g.strokeStyle = '#a8530c'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(51, 71); g.quadraticCurveTo(65, 76, 79, 71); g.stroke(); }
  else {
    if (!frog) { g.fillStyle = k === 0 ? '#ea8590' : '#3a2426'; g.fill(ell(65, 67, 5.5, 4)); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(ell(67, 65.6, 1.8, 1)); }
    g.strokeStyle = '#4a2c2c'; g.lineWidth = 2.2; g.beginPath(); const y = frog ? 66 : 72, w = frog ? 14 : 8;
    if (mood) { g.fillStyle = '#8c2f38'; g.arc(65, y + 1, 7, 0, Math.PI); g.closePath(); g.fill(); } else { g.moveTo(65 - w, y); g.quadraticCurveTo(65 - w / 2, y + 6, 65, y + (frog ? 5 : 0)); g.quadraticCurveTo(65 + w / 2, y + 6, 65 + w, y); g.stroke(); }
  }
}

/* ---------- cafe props ---------- */
const COAT = { orange: '#f08a2c', straw: '#f3a3b0', melon: '#5cc9b8', pine: '#f3b23f', mango: '#4a83d0', boss: '#f08a2c' };
function blender(g, f) { // 60 x 96
  shadow(g, 30, 90, 26, 7, .3);
  const b = P('M12 90L16 64H44L48 90Q48 94 44 94H16Q12 94 12 90Z'), q = g.createLinearGradient(12, 0, 48, 0); q.addColorStop(0, dark(COAT[f], .3)); q.addColorStop(.65, COAT[f]); q.addColorStop(.85, lite(COAT[f], .5)); q.addColorStop(1, COAT[f]); g.fillStyle = q; g.fill(b);
  g.fillStyle = '#fff7e6'; g.fill(ell(30, 80, 6, 6)); g.fillStyle = dark(COAT[f], .3); g.fillRect(29, 75, 2, 5);
  const j = P('M10 18H50L44 62H16Z'); g.fillStyle = 'rgba(235,248,252,.72)'; g.fill(j); g.save(); g.clip(j); g.fillStyle = JUICE[f] === '#efe2f4' ? '#c79ad2' : JUICE[f]; g.fill(P('M6 36Q18 30 30 36T56 34V64H6Z')); g.restore();
  g.fillStyle = 'rgba(255,255,255,.65)'; g.fill(P('M41 22L45 22L40 56L37 56Z')); g.strokeStyle = 'rgba(120,160,175,.7)'; g.lineWidth = 1.6; g.stroke(j);
  g.fillStyle = '#5b3a2a'; g.fill(rr(9, 11, 42, 8, 3)); g.fill(rr(23, 5, 14, 8, 3)); g.strokeStyle = dark(COAT[f], .15); g.lineWidth = 5; g.beginPath(); g.moveTo(10, 26); g.quadraticCurveTo(-2, 38, 14, 50); g.stroke();
}
function basket(g, f) { // 90 x 70
  g.strokeStyle = '#8a5526'; g.lineWidth = 6; g.beginPath(); g.moveTo(14, 38); g.bezierCurveTo(16, 0, 74, 0, 76, 38); g.stroke();
  for (const [x, y] of [[14, 8], [44, 6], [29, 2]]) { g.save(); g.translate(x, y); g.scale(.5, .5); FRUIT_ART[f](g); g.restore(); }
  const p = P('M8 34H82L74 64Q73 68 68 68H22Q17 68 16 64Z'); plush(g, p, [8, 34, 74, 34], '#c98a4a', { fur: 0 }); g.save(); g.clip(p); g.strokeStyle = '#8a5526'; g.lineWidth = 2; g.globalAlpha = .55;
  for (let y = 40; y < 70; y += 7) for (let x = 6; x < 86; x += 14) { g.beginPath(); g.arc(x + (y / 7 % 2 | 0) * 7, y, 7, .2, Math.PI - .2); g.stroke(); } g.restore(); g.globalAlpha = 1; wood(g, 5, 31, 80, 8, '#b87a3e', 4);
}
function table(g, cloth) { // 130 x 96, floor at y=90
  shadow(g, 65, 86, 58, 12, .28); wood(g, 55, 40, 20, 46, '#9c6335', 6); wood(g, 36, 80, 58, 9, '#8a5429', 4);
  const t = ell(65, 34, 58, 20); g.fillStyle = '#7d4a24'; g.fill(ell(65, 41, 58, 20)); 
  if (cloth) {
    const c = P('M5 36Q7 66 18 58Q27 70 40 60Q52 72 65 62Q78 72 90 60Q103 70 112 58Q123 66 125 36Z'); g.fillStyle = '#fff5e8'; g.fill(c); g.fill(t); g.save(); const u = P('M5 36Q7 66 18 58Q27 70 40 60Q52 72 65 62Q78 72 90 60Q103 70 112 58Q123 66 125 36A60 21 0 0 0 5 36Z'); g.clip(u);
    g.fillStyle = 'rgba(216,46,58,.5)'; for (let x = 3; x < 130; x += 20) g.fillRect(x, 10, 10, 64); for (let y = 14; y < 74; y += 12) g.fillRect(0, y, 130, 6); g.restore(); g.strokeStyle = 'rgba(120,40,30,.25)'; g.lineWidth = 2; g.stroke(t);
  } else {
    const q = g.createLinearGradient(10, 50, 110, 16); q.addColorStop(0, '#b87a42'); q.addColorStop(1, '#eebd80'); g.fillStyle = q; g.fill(t); g.save(); g.clip(t); g.strokeStyle = '#8a5529'; g.globalAlpha = .35; g.lineWidth = 2; for (const x of [30, 53, 77, 100]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x - 4, 56); g.stroke(); } g.restore(); g.globalAlpha = 1;
  }
}
function stool(g, on) { // mushroom stool 70 x 46
  shadow(g, 35, 40, 28, 7, .25); plush(g, rr(23, 16, 24, 25, 8), [23, 16, 24, 25], '#f4e2c4'); ball(g, 35, 17, 30, 14, '#e4574e'); g.fillStyle = '#fff3e4'; for (const [x, y, r] of [[22, 15, 4], [38, 10, 4.5], [50, 18, 3.5]]) g.fill(ell(x, y, r, r * .7));
}
function tree(g, col, fruit) { // 180 x 210
  shadow(g, 90, 200, 60, 11, .25); wood(g, 78, 120, 24, 80, '#8f5c34', 9);
  ball(g, 52, 100, 44, 40, dark(col, .08), { len: 7 }); ball(g, 130, 100, 44, 40, col, { len: 7 }); ball(g, 90, 62, 54, 50, col, { len: 7 }); ball(g, 90, 108, 46, 34, dark(col, .04), { len: 7 });
}
function bush(g, col) { ball(g, 32, 40, 28, 22, dark(col, .06), { len: 5 }); ball(g, 74, 42, 28, 20, col, { len: 5 }); ball(g, 53, 30, 30, 26, col, { len: 5 }); } // 106 x 64
function flower(g, x, y, r, col) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - .3; g.fillStyle = i % 2 ? col : lite(col, .2); g.fill(ell(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75, r * .58, r * .58)); } g.fillStyle = '#ffcf45'; g.fill(ell(x, y, r * .48, r * .48)); }
function pot(g) { // 70 x 90
  shadow(g, 35, 82, 26, 7, .28); ball(g, 35, 38, 27, 18, '#5d9c36', { len: 6 }); flower(g, 20, 28, 10, '#ff8fa8'); flower(g, 48, 24, 11, '#fff3f0'); flower(g, 35, 42, 10, '#ff6f5e'); flower(g, 57, 42, 7, '#ffd25a');
  plush(g, P('M12 52H58L52 82Q51 86 46 86H24Q19 86 18 82Z'), [12, 52, 46, 34], '#d9763f', { fur: 0 }); plush(g, rr(9, 48, 52, 10, 4), [9, 48, 52, 10], '#e98a50', { fur: 0 });
}
function box(g) { // 120 x 110: kitten in a cardboard box
  shadow(g, 60, 100, 56, 10, .3); g.fillStyle = '#a8753f'; g.fill(P('M14 50L30 38H92L106 50V60H14Z'));
  for (const s of [-1, 1]) { const X = 60 + s * 17; plush(g, P(`M${X - 9} 34L${X + s * 6} 8L${X + 10} 34Z`), [X - 10, 8, 20, 26], '#8a8894'); }
  ball(g, 60, 44, 29, 24, '#9a98a4'); ball(g, 60, 52, 13, 9, '#f2eef0', { len: 2 }); g.strokeStyle = '#2b1c22'; g.lineWidth = 2.6; for (const x of [47, 73]) { g.beginPath(); g.arc(x, 41, 5, .2, Math.PI - .2); g.stroke(); } g.fillStyle = '#ea8590'; g.fill(ell(60, 47, 3, 2.2));
  const q = g.createLinearGradient(14, 0, 106, 0); q.addColorStop(0, '#b9844c'); q.addColorStop(1, '#dcab6e'); g.fillStyle = q; g.fill(rr(14, 56, 92, 45, 3)); g.fillStyle = '#e8bd84'; g.fill(P('M14 56L2 70L36 74L44 57Z')); g.fill(P('M106 56L118 70L84 74L76 57Z')); g.fillStyle = 'rgba(255,245,220,.55)'; g.fillRect(53, 57, 14, 44);
  ball(g, 40, 58, 8, 6, '#b5b3be', { len: 2 }); ball(g, 80, 58, 8, 6, '#b5b3be', { len: 2 });
}
function lantern(g) { // 50 x 150
  shadow(g, 25, 144, 18, 5, .3); g.fillStyle = '#5b3a2a'; g.fill(rr(22, 40, 6, 104, 3)); g.fill(rr(14, 140, 22, 6, 3)); g.fill(P('M8 18L25 4L42 18Z')); g.fill(rr(11, 50, 28, 6, 2));
  const q = g.createRadialGradient(25, 34, 2, 25, 34, 20); q.addColorStop(0, '#fffbe0'); q.addColorStop(1, '#ffb63a'); g.fillStyle = q; g.fill(rr(12, 18, 26, 33, 4)); g.strokeStyle = '#5b3a2a'; g.lineWidth = 2.5; g.stroke(rr(12, 18, 26, 33, 4)); g.beginPath(); g.moveTo(25, 18); g.lineTo(25, 50); g.stroke();
}
function bell(g) { // 64 x 64
  g.fillStyle = '#a8620c'; g.fill(ell(32, 53, 6, 6)); const p = P('M32 8C18 8 15 22 14 34Q13 43 7 48H57Q51 43 50 34C49 22 46 8 32 8Z'), q = g.createLinearGradient(8, 0, 56, 0); q.addColorStop(0, '#d98a12'); q.addColorStop(.6, '#ffcd45'); q.addColorStop(.8, '#fff3b4'); q.addColorStop(1, '#f0aa24'); g.fillStyle = q; g.fill(p); g.fillStyle = '#c77b0c'; g.fill(rr(6, 45, 52, 5, 2.5)); g.fill(ell(32, 8, 5, 4));
}
function gift(g) { plush(g, rr(8, 28, 48, 32, 5), [8, 28, 48, 32], '#e8443f', { len: 2 }); plush(g, rr(4, 20, 56, 13, 4), [4, 20, 56, 13], '#f2605a', { len: 2 }); g.fillStyle = '#ffd25a'; g.fillRect(27, 20, 10, 40); for (const s of [-1, 1]) ball(g, 32 + s * 10, 13, 10, 6, '#ffd25a', { len: 1.5, rot: s * .5 }); ball(g, 32, 16, 5, 5, '#f3b530', { len: 1 }); }
function shopIcon(g) { g.save(); g.translate(6, -1); g.scale(.68, .68); blender(g, 'melon'); g.restore(); g.save(); g.translate(30, 30); g.scale(.52, .52); FRUIT_ART.straw(g); g.restore(); }
function scarfIcon(g) { bandana(g, 32, 33, 60, -.04, 's_red'); glasses(g, [19, 17], [45, 17], 'g_sun'); }
function lampIcon(g) { g.save(); g.translate(13, 0); g.scale(.76, .76); g.beginPath(); g.rect(0, 0, 50, 84); g.clip(); lantern(g); g.restore(); }

/* ---------- outfits: coordinates are in the 1500 x 2000 reference drawings ---------- */
const FIT = {
  straw: { neck: [745, 1128, 430, -.03], eyes: [[601, 845], [911, 815]], er: [58, 56], lid: '#f3bcc0', ear: [1040, 455], top: [710, 350] },
  melon: { neck: [762, 1160, 430, -.02], eyes: [[584, 845], [921, 825]], er: [82, 82], lid: '#6fcdc0', ear: [1030, 465], top: [720, 380] },
  boss:  { neck: [740, 1112, 440, -.06], eyes: [[570, 845], [870, 815]], er: [70, 64], lid: '#eda04c', ear: [985, 400], top: [675, 355] },
  pine:  { neck: [748, 1180, 420, 0], eyes: [[590, 872], [913, 872]], er: [78, 42], lid: '#f4bb58', ear: [1045, 545], top: [765, 465] },
  mango: { neck: [742, 1098, 360, .03], eyes: [[588, 826], [882, 860]], er: [72, 56], lid: '#64a9e6', ear: [1080, 540], top: [830, 400], brow: [[[520, 760], [662, 806]], [[792, 814], [970, 801]]] },
};
const SCARF = { s_red: '#d5283a', s_sky: '#4f9fe0', s_must: '#e5a01f', s_dot: '#f07f98', s_rain: '#ee4c4c' };
function bandana(g, x, y, w, rot, id) {
  const col = SCARF[id], h = w * .4; g.save(); g.translate(x, y); g.rotate(rot);
  const p = P(`M${-w / 2} ${-h * .06}Q0 ${h * .3} ${w / 2} ${-h * .06}Q${w * .47} ${h * .22} ${w * .3} ${h * .5}Q${w * .12} ${h * .82} 0 ${h}Q${-w * .12} ${h * .82} ${-w * .3} ${h * .5}Q${-w * .47} ${h * .22} ${-w / 2} ${-h * .06}Z`);
  g.fillStyle = 'rgba(40,20,20,.22)'; g.save(); g.translate(-w * .012, w * .022); g.fill(p); g.restore();
  const q = g.createLinearGradient(-w * .3, h * .8, w * .35, -h * .1); q.addColorStop(0, dark(col, .25)); q.addColorStop(.6, col); q.addColorStop(1, lite(col, .22)); g.fillStyle = q; g.fill(p);
  g.save(); g.clip(p);
  if (id === 's_dot') { g.fillStyle = '#fff4ee'; for (let a = -5; a < 6; a++) for (let b = 0; b < 6; b++) g.fill(ell((a + b % 2 * .5) * w * .11, b * h * .2, w * .021, w * .021)); }
  if (id === 's_rain') ['#ee4c4c', '#f79433', '#f9d648', '#69b84c', '#4f9fe0', '#9364c8'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = h * .19; g.beginPath(); g.moveTo(-w * .55, h * (-.12 + i * .17)); g.quadraticCurveTo(0, h * (.32 + i * .17), w * .55, h * (-.12 + i * .17)); g.stroke(); });
  g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = h * .05; for (const k of [-.2, .02, .22]) { g.beginPath(); g.moveTo(w * k * 1.6, h * .1); g.quadraticCurveTo(w * k * .9, h * .4, w * k * .4, h * .8); g.stroke(); }
  g.restore(); g.setLineDash([w * .018, w * .014]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = w * .006; g.beginPath(); g.moveTo(-w * .4, h * .22); g.quadraticCurveTo(-w * .16, h * .72, 0, h * .9); g.quadraticCurveTo(w * .16, h * .72, w * .4, h * .22); g.stroke(); g.setLineDash([]); g.restore();
}
function glasses(g, a, b, id) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]); g.save(); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + d * .01); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); const r = d * .33;
  const col = { g_sun: '#17151c', g_round: '#d9a02a', g_heart: '#ef4f7f' }[id]; g.strokeStyle = col; g.lineWidth = d * .05; g.beginPath(); g.moveTo(-d * .2, -r * .15); g.quadraticCurveTo(0, -r * .55, d * .2, -r * .15); g.stroke();
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * (d / 2 + r * .9), -r * .2); g.lineTo(s * (d / 2 + r * 1.5), -r * .32); g.stroke(); g.save(); g.translate(s * d / 2, 0);
    const p = id === 'g_sun' ? P(`M${-r} ${-r * .62}Q0 ${-r * .85} ${r} ${-r * .62}Q${r * 1.08} ${r * .85} 0 ${r * .85}Q${-r * 1.08} ${r * .85} ${-r} ${-r * .62}Z`) : id === 'g_round' ? ell(0, 0, r, r) : P(`M0 ${r * 1.05}C${-r * 1.9} ${-r * .15} ${-r * .95} ${-r * 1.35} 0 ${-r * .5}C${r * .95} ${-r * 1.35} ${r * 1.9} ${-r * .15} 0 ${r * 1.05}Z`);
    const q = g.createLinearGradient(-r, r, r, -r); if (id === 'g_sun') { q.addColorStop(0, '#17151c'); q.addColorStop(1, '#4d4760'); } else if (id === 'g_round') { q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(255,255,255,.35)'); } else { q.addColorStop(0, 'rgba(214,38,96,.82)'); q.addColorStop(1, 'rgba(255,140,175,.72)'); }
    g.fillStyle = q; g.fill(p); g.lineWidth = d * (id === 'g_sun' ? .035 : .05); g.stroke(p); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = d * .03; g.beginPath(); g.moveTo(r * .2, -r * .4); g.lineTo(r * .5, -r * .05); g.stroke(); g.strokeStyle = col; g.restore();
  }
  g.restore();
}
function pin(g, x, y, r, id) {
  if (id === 'p_daisy') { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; ball(g, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .42, r * .26, '#fffaf2', { rot: a, fur: 0, shade: .12 }); } ball(g, x, y, r * .36, r * .36, '#ffc531', { fur: 0 }); }
  if (id === 'p_bow') { for (const s of [-1, 1]) plush(g, P(`M${x} ${y}Q${x + s * r * .7} ${y - r * 1.05} ${x + s * r * 1.15} ${y - r * .5}Q${x + s * r * 1.25} ${y + r * .3} ${x + s * r * 1.05} ${y + r * .62}Q${x + s * r * .6} ${y + r * .7} ${x} ${y}Z`), [x + (s < 0 ? -r * 1.2 : 0), y - r, r * 1.2, r * 1.7], '#e0303f', { fur: 0 }); ball(g, x, y, r * .3, r * .34, '#f2505a', { fur: 0 }); }
  if (id === 'p_crown') { const q = g.createLinearGradient(x - r, y + r, x + r, y - r); q.addColorStop(0, '#d98a12'); q.addColorStop(.6, '#ffd048'); q.addColorStop(1, '#fff3b4'); g.fillStyle = q; g.fill(P(`M${x - r} ${y + r * .7}L${x - r * 1.1} ${y - r * .5}L${x - r * .45} ${y + r * .05}L${x} ${y - r}L${x + r * .45} ${y + r * .05}L${x + r * 1.1} ${y - r * .5}L${x + r} ${y + r * .7}Z`)); for (const [a, b, c] of [[0, .32, '#e0303f'], [-.55, .4, '#4f9fe0'], [.55, .4, '#4f9fe0']]) { g.fillStyle = c; g.fill(ell(x + a * r, y + b * r, r * .15, r * .15)); } }
}
const TINT = { h_mint: ['#1f7f74', '#7fe0c8', '#eafff6'], h_sakura: ['#c2527e', '#ffb3cb', '#fff3f6'], h_night: ['#0f1240', '#3b4699', '#b9c4ff'], h_gold: ['#a35a00', '#ffc42e', '#fff8c9'] };

// Compose one cat with outfit. eyes: 0 open, 1 blink, 2 happy. Result is at sprite resolution.
const IMG = {}, hatCache = {};
function hatLayer(cat, id) {
  const key = cat + id; if (hatCache[key]) return hatCache[key];
  const { img, hat } = IMG[cat], w = img.width, h = img.height, c = mk(w, h, 1, g => g.drawImage(img, 0, 0)), g = c.getContext('2d');
  const d = g.getImageData(0, 0, w, h), m = mk(w, h, 1, q => q.drawImage(hat, 0, 0, w, h)).getContext('2d').getImageData(0, 0, w, h).data, a = d.data, [lo, md, hi] = TINT[id].map(hex);
  let sum = 0, n = 0; const lum = i => (a[i] * .35 + a[i + 1] * .45 + a[i + 2] * .2) / 255;
  for (let i = 0; i < a.length; i += 4) if (m[i + 3] > 200) { sum += lum(i); n++; }
  const avg = sum / n || .5;
  for (let i = 0; i < a.length; i += 4) {
    if (m[i + 3] < 4) { a[i + 3] = 0; continue; }
    const v = Math.min(1, Math.max(0, .5 + (lum(i) - avg) * 1.25)), [p, q, t] = v < .5 ? [lo, md, v * 2] : [md, hi, v * 2 - 1];
    for (let k = 0; k < 3; k++) a[i + k] = p[k] + (q[k] - p[k]) * t; a[i + 3] = Math.min(a[i + 3], m[i + 3]);
  }
  g.putImageData(d, 0, 0);
  if (id === 'h_night') { const [cx, cy] = FIT[cat].top, A = ART.cats[cat]; g.globalCompositeOperation = 'source-atop'; g.scale(ART.s, ART.s); g.translate(-A.x0, -A.y0); g.fillStyle = '#ffe58a'; const r = rng(5); for (let i = 0; i < 46; i++) { const x = cx - 420 + r() * 840, y = cy + r() * 760, z = 5 + r() * 9; g.fill(P(`M${x} ${y - z}L${x + z * .3} ${y - z * .3}L${x + z} ${y}L${x + z * .3} ${y + z * .3}L${x} ${y + z}L${x - z * .3} ${y + z * .3}L${x - z} ${y}L${x - z * .3} ${y - z * .3}Z`)); } }
  return hatCache[key] = c;
}
function dressed(cat, wear = {}, eyes = 0) {
  const A = ART.cats[cat], F = FIT[cat];
  return mk(A.w, A.h, 1, g => {
    g.drawImage(IMG[cat].img, 0, 0); if (wear.hat) g.drawImage(hatLayer(cat, wear.hat), 0, 0);
    g.scale(ART.s, ART.s); g.translate(-A.x0, -A.y0); rand = rng(3);
    if (eyes && !(wear.glass === 'g_sun')) F.eyes.forEach(([x, y], i) => {
      const [rx, ry] = F.er; ball(g, x, y, rx, ry, F.lid, { len: 14, lw: 2, dens: .05, shade: .06 });
      if (F.brow) { const [[a, b], [c, d]] = F.brow[i]; g.strokeStyle = '#15121a'; g.lineWidth = 15; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.strokeStyle = '#2a1a1e'; g.lineWidth = 11; g.beginPath(); if (eyes === 2) g.arc(x, y + ry * .45, rx * .62, Math.PI * 1.1, Math.PI * 1.9); else g.arc(x, y - ry * .15, rx * .66, .15 * Math.PI, .85 * Math.PI); g.stroke();
    });
    if (wear.scarf) bandana(g, ...F.neck, wear.scarf);
    if (wear.glass) glasses(g, ...F.eyes, wear.glass);
    if (wear.pin) pin(g, ...F.ear, 92, wear.pin);
  });
}
function shrink(c, w, h) { // step-down resize keeps the fur crisp
  while (c.width > w * 2) { const q = mk(c.width / 2, c.height / 2, 1, g => g.drawImage(c, 0, 0, c.width / 2, c.height / 2)); c = q; }
  const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w)); o.height = Math.max(1, Math.round(h)); const g = o.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, o.width, o.height); return o;
}

/* ---------- the garden cafe backdrop ---------- */
const PLOT_SPOTS = [[-.36, -26], [-.12, -20], [.12, -26], [.36, -20], [-.24, -2], [0, 2], [.24, -2], [-.4, 4], [.4, 4], [0, -34], [-.2, -36], [.2, -36], [-.3, 10]];
const TREE_SPOTS = [[-.2, -118], [.16, -126], [-.02, -98], [-.32, -92], [.3, -96], [.08, -150], [-.12, -148], [-.4, -112], [.4, -116], [0, -70], [.22, -72], [-.22, -70], [.05, -120]];
const TREES = { orange: '#67a83f', mango: '#4f9240' }, treeK = p => Math.min(1, p.w / 190);
const spotOf = (L, f, i) => { const p = L.plot[f], t = TREES[f], k = treeK(p), s = (t ? TREE_SPOTS : PLOT_SPOTS)[i % 13]; return [p.x + s[0] * (t ? 235 * k : p.w), p.y + s[1] * (t ? k : 1)]; };
// Bush beds: where each plant stands, and one plant drawn with its foot at the bottom middle.
const plantsOf = p => { const n = Math.max(3, Math.round(p.w / 62)), o = []; for (const row of [0, 1]) for (let i = 0; i < n; i++) o.push([p.x - p.w / 2 + p.w * (i + .5 + row * .12 - .06) / n, p.y - 5 + row * 24, row]); return o; };
const plantW = p => p.w / Math.max(3, Math.round(p.w / 62)) + 18;
function plant(g, f, w, row) { // w x 52
  if (f === 'pine') for (const a of [-1.2, -.7, -.2, .3, .8, 1.2]) { g.save(); g.translate(w / 2, 46); g.rotate(a); plush(g, P('M-5 0Q-7 -22 0 -36Q7 -22 5 0Z'), [-6, -36, 12, 36], row ? '#5ea04a' : '#4d8d40', { len: 2 }); g.restore(); }
  else ball(g, w / 2, 33, (w - 18) * .5, 17, f === 'straw' ? '#5fa63e' : '#4f9a45', { len: 7, dens: .22 });
}
const RAW = { orange: 'rgba(120,175,60,.8)', straw: 'rgba(190,215,120,.82)', melon: 'rgba(190,225,130,.6)', pine: 'rgba(110,165,70,.75)', mango: 'rgba(150,190,90,.8)' };
function rawFruit(g, f) { FRUIT_ART[f](g); g.globalCompositeOperation = 'source-atop'; g.fillStyle = RAW[f]; g.fillRect(0, 0, 64, 66); }
function twinkle(g, x, y, r, col = '#fff') { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? r * .28 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.fill(); }
function dropIcon(g) { plush(g, P('M20 4C28 16 34 22 34 30A14 14 0 0 1 6 30C6 22 12 16 20 4Z'), [6, 4, 28, 40], '#3f9fe6', { fur: 0 }); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(ell(14, 30, 3, 6, .3)); } // 40 x 46
function sproutIcon(g) { g.fillStyle = '#7a4a28'; g.fill(ell(22, 37, 16, 6)); g.strokeStyle = '#4c8a2c'; g.lineWidth = 4; g.beginPath(); g.moveTo(22, 36); g.quadraticCurveTo(21, 26, 22, 18); g.stroke(); plush(g, P('M22 20C6 22 3 10 5 5C17 4 23 10 22 20Z'), [4, 4, 19, 17], '#6cb23f', { len: 1.5 }); plush(g, P('M22 20C38 22 42 10 40 5C28 4 21 10 22 20Z'), [21, 4, 20, 17], '#7fc44c', { len: 1.5 }); } // 44 x 46
function crown(g, x, y, r) { const p = P(`M${x - r} ${y + r * .55}L${x - r * 1.08} ${y - r * .5}L${x - r * .45} ${y - r * .02}L${x} ${y - r * .85}L${x + r * .45} ${y - r * .02}L${x + r * 1.08} ${y - r * .5}L${x + r} ${y + r * .55}Z`); g.lineJoin = 'round'; g.strokeStyle = '#a8650a'; g.lineWidth = r * .22; g.stroke(p); plush(g, p, [x - r, y - r, r * 2, r * 1.6], '#ffc52e', { fur: 0 }); g.fillStyle = '#d5283a'; g.fill(ell(x, y + r * .2, r * .16, r * .16)); }
function helperIcon(g) { // watering can, 64 x 64
  g.strokeStyle = '#2f7f74'; g.lineWidth = 6; g.beginPath(); g.arc(26, 26, 14, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(40, 44); g.lineTo(55, 24); g.stroke(); plush(g, rr(10, 26, 32, 30, 6), [10, 26, 32, 30], '#4fb8a8', { fur: 0 }); g.fillStyle = '#2f7f74'; g.fill(ell(56, 22, 7, 4, -.7)); g.fillStyle = '#3f9fe6'; for (const [x, y] of [[54, 34], [60, 40], [53, 46]]) g.fill(ell(x, y, 2, 3.4));
}
function blades(g, x0, y0, x1, y1, col, dens) {
  const n = Math.min(9000, (x1 - x0) * (y1 - y0) * dens);
  for (const [c, k] of [[lite(col, .22), .36], [dark(col, .16), .34], [lite(col, .08), .3]]) {
    g.beginPath(); for (let i = 0; i < n * k; i++) { const x = x0 + rand() * (x1 - x0), y = y0 + rand() * (y1 - y0), l = 4 + rand() * 7; g.moveTo(x, y); g.quadraticCurveTo(x + 1, y - l * .6, x + (rand() - .5) * 6, y - l); }
    g.strokeStyle = c; g.lineWidth = 1.3; g.globalAlpha = .55; g.stroke();
  } g.globalAlpha = 1;
}
function backdrop(g, L, s) {
  rand = rng(11); const { W, H, hz, cy, cw } = L;
  let q = g.createLinearGradient(0, 0, 0, hz + 30); q.addColorStop(0, '#79c8ee'); q.addColorStop(.7, '#c5e9f2'); q.addColorStop(1, '#fff0c9'); g.fillStyle = q; g.fillRect(0, 0, W, hz + 60);
  for (const [x, y, k] of [[.1, .3, 1], [.86, .22, 1.15], [.55, .12, .7], [.33, .62, .6]]) { const X = x * W, Y = y * hz; for (const [a, b, r] of [[-38, 6, 24], [36, 8, 22], [0, -4, 34], [18, 6, 24], [-18, 8, 26]]) ball(g, X + a * k, Y + b * k, r * k, r * .72 * k, '#ffffff', { len: 5, shade: .1, alpha: .3 }); }
  // rolling hills
  const hill = (y, amp, col, sh) => { const p = new Path2D(); p.moveTo(-10, H); p.lineTo(-10, y); for (let x = -10; x <= W + 40; x += 30) p.lineTo(x, y - Math.sin(x / W * Math.PI * 2 + sh) * amp - Math.sin(x / 170 + sh) * amp * .3); p.lineTo(W + 10, H); const r = g.createLinearGradient(0, y - amp, 0, y + 160); r.addColorStop(0, lite(col, .25)); r.addColorStop(1, col); g.fillStyle = r; g.fill(p); };
  hill(hz - 34, 26, '#a5d58d', .6); hill(hz - 8, 16, '#8cc968', 2.6);
  const tr = [['#6fb04e', .03, 1], ['#86bf55', .97, 1.05], ['#7cb851', .19, .72], ['#6fb04e', .83, .74]]; for (const [c, x, k] of tr) { g.save(); g.translate(x * W - 90 * k, hz + 14 - 205 * k); g.scale(k, k); tree(g, c); g.restore(); }
  q = g.createLinearGradient(0, hz, 0, H); q.addColorStop(0, '#95cc5c'); q.addColorStop(.5, '#7fbd4c'); q.addColorStop(1, '#6eb044'); g.fillStyle = q; g.fillRect(0, hz + 6, W, H); blades(g, 0, hz + 12, W, H, '#7fbd4c', .012);
  // fence and gate sign
  for (let x = 12; x < W; x += 46) { if (Math.abs(x - W / 2) < L.sign / 2 + 6) continue; wood(g, x, hz - 28, 17, 52, '#f7ead6', 8); } for (const y of [hz - 14, hz + 6]) { wood(g, 0, y, W / 2 - L.sign / 2, 9, '#efdfc6', 3); wood(g, W / 2 + L.sign / 2, y, W / 2 - L.sign / 2, 9, '#efdfc6', 3); }
  const sw = L.sign, sy = hz - 92; for (const x of [W / 2 - sw / 2 + 6, W / 2 + sw / 2 - 24]) { shadow(g, x + 9, hz + 28, 22, 6); wood(g, x, sy - 8, 18, 124, '#a56a3a', 6); }
  wood(g, W / 2 - sw / 2 - 8, sy, sw + 16, 62, '#c4834a', 16); g.strokeStyle = 'rgba(255,240,210,.55)'; g.lineWidth = 2.5; g.stroke(rr(W / 2 - sw / 2 + 1, sy + 8, sw - 2, 46, 10));
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${sw * .102}px Mitr, sans-serif`; g.fillStyle = '#6b3513'; g.fillText('Meowsom Cafe', W / 2, sy + 34); g.fillStyle = '#fff6e2'; g.fillText('Meowsom Cafe', W / 2, sy + 32);
  if (s.decor.flags) { const cs = ['#ee4c4c', '#ffd04a', '#4f9fe0', '#ff8fa8', '#69b84c']; for (const d of [-1, 1]) { const x0 = W / 2 + d * sw / 2, x1 = W / 2 + d * W / 2; g.strokeStyle = '#7d4a24'; g.lineWidth = 2; const at = t => [x0 + (x1 - x0) * t, sy + 6 + Math.sin(t * Math.PI) * 34 - t * 20]; g.beginPath(); for (let t = 0; t <= 1.01; t += .1) g.lineTo(...at(t)); g.stroke(); const n = Math.max(4, Math.round(Math.abs(x1 - x0) / 40)); for (let i = 0; i < n; i++) { const [a, b] = at((i + .5) / n); plush(g, P(`M${a - 13} ${b}H${a + 13}L${a} ${b + 27}Z`), [a - 13, b, 26, 27], cs[i % 5], { len: 2 }); } } }
  // fruit beds
  for (const f of FRUITS) {
    const p = L.plot[f], open = s.lvl[f] > 0, w = p.w, x = p.x - w / 2; shadow(g, p.x, p.y + 26, w * .54, 14, .26);
    g.fillStyle = open ? '#6b4227' : '#86754f'; g.fill(rr(x + 4, p.y - 42, w - 8, 66, 20)); g.fillStyle = 'rgba(255,220,170,.13)'; for (let i = 0; i < 26; i++) g.fill(ell(x + 14 + rand() * (w - 28), p.y - 36 + rand() * 50, 3, 2));
    if (open) {
      if (TREES[f]) { const k = treeK(p); g.save(); g.translate(p.x - 105 * k, p.y - 184 * k); g.scale(1.16 * k, .98 * k); tree(g, TREES[f]); g.restore(); }
    } else for (let i = 0; i < 7; i++) ball(g, x + 24 + rand() * (w - 48), p.y - 24 + rand() * 34, 9, 7, '#8fae5a', { len: 6 });
    if (!open || TREES[f]) wood(g, x - 4, p.y + 10, w + 8, 22, open ? '#b87840' : '#a08a66', 8); // bush beds get their front board on top of the live plants
  }
  // deck behind the counter, gravel path and lawn details
  wood(g, W / 2 - cw / 2 - 16, L.cy - 66, cw + 32, 110, '#d9a368', 16, 64);
  g.save(); const path = P(`M${W / 2 - 58} ${cy + 90}Q${W / 2 - 74} ${L.laneY - 40} ${W / 2 - 150} ${L.laneY - 26}L-20 ${L.laneY - 30}V${L.laneY + 34}H${W + 20}V${L.laneY - 30}L${W / 2 + 150} ${L.laneY - 26}Q${W / 2 + 74} ${L.laneY - 40} ${W / 2 + 58} ${cy + 90}Z`);
  g.fillStyle = 'rgba(60,80,30,.22)'; g.translate(-3, 5); g.fill(path); g.translate(3, -5); g.fillStyle = '#efd7a6'; g.fill(path); g.clip(path); for (let i = 0; i < 420; i++) { g.fillStyle = ['#f9e8c4', '#e0c08a', '#d3b27c'][i % 3]; g.fill(ell(rand() * W, cy + 80 + rand() * (L.laneY - cy), 3 + rand() * 6, 2 + rand() * 3)); } g.restore();
  if (s.decor.rug) { const y = L.qy + 24, rx = 82, ry = 34; shadow(g, W / 2, y + 4, rx + 6, ry + 4, .25); ['#d5283a', '#fff1dc', '#f08a2c', '#fff1dc', '#2f8f80'].forEach((c, i) => ball(g, W / 2, y, rx * (1 - i * .19), ry * (1 - i * .19), c, { len: 3, shade: .1 })); }
  for (let i = 0; i < 26; i++) { const x = rand() * W, y = cy + 120 + rand() * (H - cy - 120); if (Math.abs(x - W / 2) < 110 || Math.abs(y - L.laneY) < 46) continue; flower(g, x, y, 5 + rand() * 3, ['#fff6f0', '#ff9fb4', '#ffd25a'][i % 3]); }
  for (const [x, y] of [[.02, .5], [.98, .5]]) { g.save(); g.translate(x * W - 53, cy + (L.laneY - cy) * y - 32); bush(g, '#6fae48'); g.restore(); }
}
function counter(g, L) { // drawn in world space over the cats' legs
  const { cy, cw, W } = L, x = W / 2 - cw / 2; shadow(g, W / 2, cy + 98, cw * .53, 16, .32);
  wood(g, x, cy + 10, cw, 86, '#c98a52', 12, 46); g.fillStyle = 'rgba(70,30,10,.2)'; g.fillRect(x + 4, cy + 22, cw - 8, 8); wood(g, x - 12, cy - 12, cw + 24, 34, '#f0c792', 12);
}

/* ---------- dance show ---------- */
// Split a dressed cat into body and head so the head can bob on its own. Ellipses trace each fruit helmet.
const HEAD = { mango: [775, 800, 419, 341], straw: [745, 790, 434, 375], melon: [742, 785, 453, 414], boss: [715, 745, 424, 390], pine: [750, 828, 431, 374] };
const NAPE = { straw: '#eda0a8', melon: '#58c0b2', boss: '#df8a36', pine: '#efaa45', mango: '#2f5fae' };
function dancer(cat, wear = {}) {
  const A = ART.cats[cat], [x, y, rx, ry] = HEAD[cat], [nx, ny, nw, nr] = FIT[cat].neck, world = g => { g.scale(ART.s, ART.s); g.translate(-A.x0, -A.y0); };
  const mask = mk(A.w, A.h, 1, g => { world(g); g.fillRect(0, 0, 1500, 1050); g.fill(ell(x, y, rx, ry)); if (cat === 'boss') { g.globalCompositeOperation = 'destination-out'; g.fill(P('M1122 922H1500V1300H1010L1050 1050L1100 1000Z')); } });
  const head = e => mk(A.w, A.h, 1, g => { g.drawImage(dressed(cat, { ...wear, scarf: '' }, e), 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); });
  const body = mk(A.w, A.h, 1, g => {
    g.drawImage(IMG[cat].img, 0, 0); g.globalCompositeOperation = 'destination-out'; g.drawImage(mask, 0, 0); g.globalCompositeOperation = 'destination-over'; world(g);
    ball(g, nx, ny - 4, 185, 82, NAPE[cat], { len: 12, lw: 2, dens: .05 }); g.globalCompositeOperation = 'source-over'; if (wear.scarf) bandana(g, nx, ny, nw, nr, wear.scarf);
  });
  return { body, heads: [head(0), head(2)], w: A.w, h: A.h, ax: (nx - A.x0) * ART.s, ny: (ny - 40 - A.y0) * ART.s };
}
function starAt(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -TAU / 4 + i * TAU / 10, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
function drape(g, x, y, w, h, col, folds, hem = 0) { // velvet curtain with soft vertical folds
  g.save(); const p = new Path2D(); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); if (hem) for (let i = folds; i > 0; i--) { const a = w / folds; p.quadraticCurveTo(x + a * (i - .5), y + h + hem, x + a * (i - 1), y + h); } else p.lineTo(x, y + h); p.closePath(); g.clip(p);
  for (let i = 0; i < folds; i++) { const a = w / folds, q = g.createLinearGradient(x + a * i, 0, x + a * (i + 1), 0); q.addColorStop(0, dark(col, .42)); q.addColorStop(.55, col); q.addColorStop(.75, lite(col, .2)); q.addColorStop(1, dark(col, .3)); g.fillStyle = q; g.fillRect(x + a * i - .5, y, a + 1, h + hem); }
  g.restore();
}
function stageArt(g, T) { // T: W, H, u (scale), fy (dance floor middle), top
  rand = rng(17); const { W, H, u, fy, top } = T, back = fy - 130 * u, front = fy + 128 * u, half = Math.min(W / 2 - 8, 560 * u), l = W / 2 - half, r = W / 2 + half;
  let q = g.createLinearGradient(0, 0, 0, back); q.addColorStop(0, '#1b2a5c'); q.addColorStop(.6, '#6a5a94'); q.addColorStop(1, '#f2a46a'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff3c4'; for (let i = 0; i < W * back / 9000; i++) { g.globalAlpha = .3 + rand() * .7; g.fill(ell(rand() * W, rand() * back * .7, 1.8, 1.8)); } g.globalAlpha = 1;
  g.fillStyle = '#2f5b46'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, back - 40); for (let x = 0; x <= W + 40; x += 40) g.lineTo(x, back - 40 - Math.sin(x / W * 7 + 1) * 34); g.lineTo(W, H); g.fill();
  q = g.createLinearGradient(0, back, 0, H); q.addColorStop(0, '#4d8a4a'); q.addColorStop(1, '#2c5f3c'); g.fillStyle = q; g.fillRect(0, back + 40, W, H); blades(g, 0, front, W, H, '#3d7a45', .01);
  // back curtain with stars
  drape(g, l + 20, top, half * 2 - 40, back - top + 30, '#23457c', Math.round(half / 34)); g.fillStyle = '#ffd766'; for (let i = 0; i < 26; i++) { g.globalAlpha = .55 + rand() * .45; starAt(g, l + 60 + rand() * (half * 2 - 120), top + 90 * u + rand() * (back - top - 130 * u), (5 + rand() * 9) * u); } g.globalAlpha = 1;
  // floor
  const fl = P(`M${l + 40 * u} ${back}H${r - 40 * u}L${r} ${front}H${l}Z`); q = g.createLinearGradient(0, back, 0, front); q.addColorStop(0, '#a2663a'); q.addColorStop(1, '#e3a868'); g.fillStyle = q; g.fill(fl); g.save(); g.clip(fl); g.strokeStyle = 'rgba(90,40,15,.35)'; g.lineWidth = 2; for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * half / 14 * .93, back); g.lineTo(W / 2 + i * half / 14, front); g.stroke(); }
  q = g.createRadialGradient(W / 2, fy, 0, W / 2, fy, half); q.addColorStop(0, 'rgba(255,240,190,.55)'); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.fillRect(l, back, half * 2, front - back); g.restore();
  shadow(g, W / 2, front + 52 * u, half * 1.02, 16 * u, .5); wood(g, l - 4, front - 4, half * 2 + 8, 50 * u, '#b8743c', 8, 56);
  // side curtains, valance, sign
  const cw = Math.min(half * .2, 96 * u); drape(g, l, top, cw, front - top - 60 * u, '#c42a38', 4); drape(g, r - cw, top, cw, front - top - 60 * u, '#c42a38', 4); g.fillStyle = '#ffcf4d'; for (const x of [l, r - cw]) g.fill(rr(x - 2, fy - 150 * u, cw + 4, 12 * u, 5));
  drape(g, l - 6, top - 12, half * 2 + 12, 58 * u, '#d5303f', Math.round(half / 42), 26 * u);
  const sw = Math.min(W * .74, 470 * u), sh = 78 * u, sy = top - 62 * u; wood(g, W / 2 - sw / 2, sy, sw, sh, '#f0801f', 20 * u); g.strokeStyle = '#fff0c8'; g.lineWidth = 3; g.stroke(rr(W / 2 - sw / 2 + 7, sy + 7, sw - 14, sh - 14, 14 * u)); g.font = `600 ${38 * u}px Mitr, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#7a3206'; g.fillText('โชว์เต้นแก๊งเหมียว', W / 2, sy + sh / 2 + 3); g.fillStyle = '#fffbe6'; g.fillText('โชว์เต้นแก๊งเหมียว', W / 2, sy + sh / 2);
  T.sign = [W / 2 - sw / 2, sy, sw, sh]; T.l = l; T.r = r; T.back = back; T.front = front;
}
function discoBall(g) { // 100 x 100
  const q = g.createRadialGradient(64, 34, 4, 50, 50, 48); q.addColorStop(0, '#ffffff'); q.addColorStop(.4, '#c6d6ea'); q.addColorStop(1, '#5a6a94'); g.fillStyle = q; g.fill(ell(50, 50, 46, 46)); g.save(); g.clip(ell(50, 50, 46, 46)); g.strokeStyle = 'rgba(40,50,90,.45)'; g.lineWidth = 1.4;
  for (let i = -4; i <= 4; i++) { const y = 50 + Math.sin(i / 5 * TAU / 4) * 46; g.beginPath(); g.moveTo(0, y); g.lineTo(100, y); g.stroke(); g.beginPath(); g.ellipse(50, 50, Math.abs(Math.sin(i / 5 * TAU / 4)) * 46, 46, 0, 0, TAU); g.stroke(); } g.restore();
}
function showIcon(g) { discoBallMini(g); g.strokeStyle = g.fillStyle = '#d5283a'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 56); g.lineTo(40, 32); g.lineTo(58, 28); g.lineTo(58, 51); g.stroke(); g.fill(ell(35, 56, 6, 4.6, -.3)); g.fill(ell(53, 51, 6, 4.6, -.3)); }
function discoBallMini(g) { g.save(); g.scale(.5, .5); g.translate(-2, 6); g.strokeStyle = '#5b3a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(50, -6); g.lineTo(50, 6); g.stroke(); discoBall(g); g.restore(); }

/* ---------- the player's blending table ---------- */
const PULP = { ...JUICE, mango: '#b983c6' }; // stronger colours while blending
function cubes(g, x, y, n, r, a = .85) { // a little pile of ice
  const at = [[0, 0, .2], [1.7, .25, -.25], [.8, -1.5, .5]]; for (let i = 0; i < n; i++) { const [dx, dy, t] = at[i]; g.save(); g.translate(x + dx * r, y + dy * r); g.rotate(t); g.fillStyle = `rgba(214,240,252,${a})`; g.fill(rr(-r * .8, -r * .8, r * 1.6, r * 1.6, r * .35)); g.strokeStyle = 'rgba(90,160,200,.75)'; g.lineWidth = Math.max(1.4, r * .13); g.stroke(rr(-r * .8, -r * .8, r * 1.6, r * 1.6, r * .35)); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(rr(-r * .5, -r * .52, r * .55, r * .28, r * .1)); g.restore(); }
}
function iceIcon(g, n) {
  if (n) return cubes(g, n > 1 ? 19 : 32, n > 2 ? 44 : 34, n, 14); g.globalAlpha = .4; cubes(g, 32, 34, 1, 16); g.globalAlpha = 1; g.strokeStyle = '#d5283a'; g.lineWidth = 6; g.beginPath(); g.moveTo(14, 52); g.lineTo(50, 14); g.stroke();
}
const TOP_ART = { // 64 x 64
  whip(g) { for (const [y, w] of [[50, 25], [37, 19], [25, 13], [15, 7]]) ball(g, 32, y, w, 9, '#fff6e8', { len: 2, shade: .14 }); },
  boba(g) { for (const [x, y] of [[20, 46], [34, 49], [47, 44], [27, 33], [41, 31], [33, 19]]) { g.fillStyle = '#3b2119'; g.fill(ell(x, y, 8.5, 8.5)); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(ell(x + 2.6, y - 3, 2.4, 1.8)); } },
  mint(g) { for (const [t, k] of [[-.75, 1], [.75, 1], [0, 1.12]]) { g.save(); g.translate(32, 54); g.rotate(t); g.scale(k, k); plush(g, P('M0 0C-15 -12 -13 -32 0 -42C13 -32 15 -12 0 0Z'), [-14, -42, 28, 42], '#4fb35a', { len: 2 }); g.strokeStyle = '#2e7d3c'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -3); g.lineTo(0, -32); g.stroke(); g.restore(); } },
  cherry(g) { g.strokeStyle = '#5d7a2c'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(21, 40); g.quadraticCurveTo(26, 16, 42, 8); g.quadraticCurveTo(44, 26, 43, 42); g.stroke(); for (const [x, y] of [[20, 46], [44, 48]]) { ball(g, x, y, 12, 12, '#d3202f', { fur: 0 }); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(ell(x + 4, y - 4, 3, 2)); } },
};
function handCup(g, f, ice, top, f2) { // 64 x 92, the drink exactly as ordered
  g.translate(0, 6); if (top === 'whip') { g.save(); g.translate(23, -7); g.scale(.5, .5); TOP_ART.whip(g); g.restore(); } cup(g, f, f2);
  if (ice) { g.save(); g.clip(P('M11 38L17 77Q18 82 24 82L40 82Q46 82 47 77L53 38Z')); cubes(g, 24, 58, ice, 7, .6); g.restore(); }
  if (top === 'boba') { g.save(); g.clip(P('M11 38L17 77Q18 82 24 82L40 82Q46 82 47 77L53 38Z')); g.translate(12, 48); g.scale(.62, .62); TOP_ART.boba(g); g.restore(); }
  if (top === 'mint' || top === 'cherry') { g.save(); g.translate(27, -1); g.scale(.48, .48); TOP_ART[top](g); g.restore(); }
}
const JAR = 'M22 34H138L122 160H38Z'; // 160 x 250 blender, jar mouth to blade
function bigBase(g) {
  shadow(g, 80, 236, 66, 12, .3); g.strokeStyle = '#a8480c'; g.lineWidth = 13; g.beginPath(); g.moveTo(26, 56); g.quadraticCurveTo(-10, 88, 34, 126); g.stroke();
  const b = P('M28 232L40 160H120L132 232Q132 242 122 242H38Q28 242 28 232Z'), q = g.createLinearGradient(28, 0, 132, 0); q.addColorStop(0, '#b2500c'); q.addColorStop(.62, '#f0801f'); q.addColorStop(.85, '#ffb871'); q.addColorStop(1, '#ee8427'); g.fillStyle = q; g.fill(b);
  g.fillStyle = '#fff7e6'; g.fill(ell(80, 206, 19, 19)); g.fillStyle = '#e07a1c'; g.fill(ell(80, 211, 8, 6.4)); for (const [x, y] of [[69, 203], [76, 197], [84, 197], [91, 203]]) g.fill(ell(x, y, 3.2, 4)); g.fillStyle = 'rgba(226,245,252,.6)'; g.fill(P(JAR));
}
function bigGlass(g) {
  g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(P('M112 46H124L112 148H103Z')); g.strokeStyle = 'rgba(110,150,170,.8)'; g.lineWidth = 3; g.stroke(P(JAR)); g.fillStyle = '#5b3a2a'; g.fill(rr(16, 20, 128, 17, 7)); g.fill(rr(60, 6, 40, 18, 7));
}
function benchBack(g, W, H) { // the garden out of focus, and a wooden table along the bottom
  rand = rng(31); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#d3efc0'); q.addColorStop(1, '#8ecb6c'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) { g.fillStyle = ['rgba(255,255,255,.22)', 'rgba(255,214,140,.25)', 'rgba(70,150,80,.16)'][i % 3]; const r = 16 + rand() * 38; g.fill(ell(rand() * W, rand() * H * .75, r, r)); }
  wood(g, -6, H - 62, W + 12, 70, '#c98646', 6, 90); g.fillStyle = 'rgba(255,240,205,.45)'; g.fillRect(0, H - 62, W, 5);
}
function bookIcon(g) { // recipe book, 40 x 40
  plush(g, rr(5, 4, 30, 33, 4), [5, 4, 30, 33], '#d5283a', { fur: 0 }); g.fillStyle = '#fff6e2'; g.fillRect(9, 32, 25, 3); g.fillStyle = 'rgba(80,10,20,.35)'; g.fillRect(9, 4, 2.5, 28); g.save(); g.translate(13, 8); g.scale(.3, .3); FRUIT_ART.orange(g); g.restore();
}
function mixIcon(g) { g.save(); g.translate(15, -2); g.scale(.68, .68); blender(g, 'orange'); g.restore(); g.save(); g.translate(0, 30); g.scale(.5, .5); FRUIT_ART.straw(g); g.restore(); }
