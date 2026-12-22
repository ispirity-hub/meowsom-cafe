// Meowsom Cafe: scene, interface, sound and saving.
{
const $ = id => document.getElementById(id), KEY = 'meowsom-cafe-v1';
const cv = $('world'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let S, sim, L, dpr = 1, bg, cnt, open = '', bulk = 1, who = 'boss', clock = 0, last = 0, fx = [], sprites = {}, baked = {}, bakeKey = '', shake = {}, happy = {};
const fmt = n => { n = Math.floor(n + 1e-6); if (n < 10000) return n.toLocaleString('en-US'); const u = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad']; let i = 0; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; } return (n < 10 ? (Math.floor(n * 100) / 100).toFixed(2) : n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : Math.floor(n)) + u[i]; };
const day = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/* ---------- layout: garden on top, counter in the middle, lawn below ---------- */
function layout() {
  const w = innerWidth, h = innerHeight, land = w / h > 1.15, css = getComputedStyle(document.documentElement), st = parseFloat(css.getPropertyValue('--st')) || 0;
  document.body.classList.toggle('land', land);
  const k = land ? Math.min(w / 1130, h / 960) : Math.min(w / 760, h / 1150), W = w / k, H = h / k;
  const top = ((w >= 700 ? 62 : 114) + st) / k, bot = H - (land ? 10 : 102) / k, av = bot - top;
  const hz = top + Math.max(104, av * (land ? .13 : .1)), cy = top + av * (land ? .59 : .57), CH = land ? 216 : 218;
  const sp = Math.min(land ? 176 : 156, (W - 160) / 5), cw = sp * 5 + 14, o = { W, H, k, land, hz, cy, cw, CH, sp };
  o.cx = CATS.map((_, i) => W / 2 + (i - 2) * sp); o.backY = cy + (land ? 48 : 40); o.frontY = cy + 128;
  o.gap = [Math.max(52, W / 2 - cw / 2 - 60), Math.min(W - 52, W / 2 + cw / 2 + 60)];
  o.sign = Math.min(360, W * .4); o.plot = {};
  const deep = cy - hz, two = !land && deep > 500 && W < 980;
  FRUITS.forEach((f, i) => {
    if (two) { const r = i < 2 ? 1 : 0, c = i % 2, x = W * (c ? .755 : .245), y = hz + (r ? deep * .56 : deep * .29), s = c ? -1 : 1; o.plot[f] = { x, y, w: W * .4, stand: [x + s * W * .06, y + 66], via: [[W / 2, cy - 90], [W / 2, y + 66]] }; }
    else { const u = land ? W - 118 / k : W, x = u * (i + .5) / 4, y = hz + deep * .45; o.plot[f] = { x, y, w: u / 4 - 34, stand: [x, y + 58], via: [] }; }
  });
  const lawn = bot - cy - 96; o.laneY = bot - (land ? 26 : 34); o.tables = []; o.seat = [];
  if (!land && (lawn > 430 || W < 1000)) for (const y of lawn > 430 ? [.36, .72] : [.36, .84]) for (const x of [.185, .815]) o.tables.push([W * x, cy + 96 + lawn * y]);
  else for (const x of land ? [.29, .71, .11, .86] : [.31, .69, .115, .885]) o.tables.push([W * x, cy + 96 + lawn * (land ? .68 : .6)]);
  for (const side of [-1, 1]) for (let t = 0; t < 4; t++) o.seat[(side < 0 ? 0 : 4) + t] = { x: o.tables[t][0] + side * 72, y: o.tables[t][1], side, t };
  o.qy = cy + 182; const qh = o.laneY - o.qy, c = W / 2;
  // the line runs straight down the path, or bends along the lane when the lawn is short
  o.q = qh > 290 ? [0, 1, 2, 3, 4].map(i => [c, o.qy + i * Math.min(76, qh / 4.3)]) : [[c, o.qy], [c - 34, o.qy + qh * .5], [c - 96, o.laneY], [c - 196, o.laneY], [c - 296, o.laneY]];
  return o;
}
function resize() {
  const n = layout(); dpr = Math.min(devicePixelRatio || 1, 2.5); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  L = n; if (sim) sim.relayout(L); baked = {}; paint();
}
function paint() { // static layers and prop sprites at the current pixel size
  const s = L.k * dpr; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const g = bg.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.scale(s, s); backdrop(g, L, S);
  cnt = mk(L.cw + 80, 150, s, g => { g.translate(40 - (L.W / 2 - L.cw / 2), 20 - L.cy); counter(g, L); });
  if (sprites.s !== s) {
    sprites = { s }; rand = rng(21); const add = (n, w, h, fn, k = 1) => { sprites[n] = mk(w * k, h * k, s, g => { g.scale(k, k); fn(g); }); };
    for (const f of FRUITS) { add(f, 64, 66, FRUIT_ART[f], .52); add('big' + f, 64, 66, FRUIT_ART[f], .7); add('bl' + f, 60, 100, g => blender(g, f), .72); add('bk' + f, 90, 72, g => basket(g, f), .8); }
    for (const d in DRINK_ART) { add('d' + d, 64, 86, DRINK_ART[d], .5); add('D' + d, 64, 86, DRINK_ART[d], .62); }
    GUESTS.forEach((_, i) => { add('g' + i, 130, 150, g => guest(g, i, 0), .92); add('h' + i, 130, 150, g => guest(g, i, 1), .92); });
    add('table0', 130, 100, g => table(g, 0), 1.08); add('table1', 130, 100, g => table(g, 1), 1.08); add('stool', 70, 50, stool); add('pot', 70, 92, pot); add('box', 120, 112, box, .95); add('lantern', 50, 152, lantern, .95);
    add('heart', 40, 40, g => heart(g, 20, 20, 15), .8); add('coin', 44, 44, g => coin(g, 22, 21, 19), .7); add('tip', 64, 50, g => { coin(g, 20, 32, 15); coin(g, 44, 33, 15); coin(g, 32, 20, 16); });
  }
}
function bake(c, eyes) {
  const key = JSON.stringify(S.wear) + L.k * dpr; if (key !== bakeKey) { baked = {}; bakeKey = key; }
  return baked[c + eyes] ||= (() => { const d = dressed(c, S.wear[c], eyes), k = catK(c) * L.k * dpr; return shrink(d, d.width * k, d.height * k); })();
}
const catK = c => L.CH / 660 * (c === 'boss' ? 1.12 : c === 'mango' ? 1.04 : 1);

/* ---------- drawing the live scene ---------- */
const put = (n, x, y, ax = .5, ay = 1) => { const c = sprites[n]; ctx.drawImage(c, x - c.w * ax, y - c.h * ay, c.w, c.h); };
function soft(x, y, rx, ry, a) { ctx.fillStyle = `rgba(28,42,40,${a})`; ctx.beginPath(); ctx.ellipse(x - rx * .2, y, rx, ry, 0, 0, TAU); ctx.fill(); }
function cat(c, x, y, m = {}) {
  const A = ART.cats[c], k = catK(c), w = A.w * k, h = A.h * k, ax = (FIT[c].neck[0] - A.x0) * ART.s * k;
  const blink = (clock * 1000 + c.charCodeAt(0) * 731) % 4300 < 140, eyes = happy[c] > clock ? 2 : blink ? 1 : 0, im = bake(c, eyes);
  if (!m.hide) { soft(x, y - 4, 56, 12, .16); soft(x, y - 4, 40, 8, .14); }
  ctx.save(); ctx.translate(x, y - (m.up || 0)); ctx.rotate(calm ? 0 : m.rot || 0); ctx.scale(m.sx || 1, m.sy || 1); ctx.drawImage(im, -ax, -h + 5, w, h); ctx.restore();
}
function bubble(x, y, name, frac) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(60,40,20,.18)'; ctx.beginPath(); ctx.arc(-2, 3, 31, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.moveTo(-9, 26); ctx.lineTo(0, 40); ctx.lineTo(9, 26); ctx.fill();
  if (frac !== undefined) { ctx.lineWidth = 5; ctx.strokeStyle = '#f6dfc2'; ctx.beginPath(); ctx.arc(0, 0, 27, 0, TAU); ctx.stroke(); ctx.strokeStyle = frac > .5 ? '#4f9f45' : frac > .2 ? '#f0a01f' : '#e2574e'; ctx.beginPath(); ctx.arc(0, 0, 27, -TAU / 4, -TAU / 4 + TAU * frac); ctx.stroke(); }
  put(name, 1, 0, .5, .5); ctx.restore();
}
function tag(x, y, icon, text, warn) {
  ctx.font = '500 21px Mitr, sans-serif'; const w = ctx.measureText(text).width + 52; ctx.fillStyle = 'rgba(70,30,10,.25)'; ctx.beginPath(); ctx.roundRect(x - w / 2 - 1, y - 16, w, 36, 14); ctx.fill();
  ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 19, w, 36, 14); ctx.fill(); put(icon, x - w / 2 + 21, y - 1, .5, .5); ctx.fillStyle = warn ? '#c4202f' : '#43261a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x - w / 2 + 39, y);
}
const hop = (t, v = 9) => calm ? {} : { up: Math.abs(Math.sin(t * v)) * 13, rot: Math.sin(t * v) * .075 };
function dusk() { const t = sim.time % 300 / 300; return Math.max(0, Math.min(1, (Math.sin((t - .32) * TAU) - .25) * 1.8)); } // a slow evening every five minutes
function draw() {
  const s = L.k * dpr, { cy, W, H } = L, D = [], add = (y, f) => D.push([y, f]), eve = dusk(), lamp = L.qy + (L.land ? 10 : 84); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bg, 0, 0); ctx.setTransform(s, 0, 0, s, 0, 0);
  for (const f of FRUITS) {
    const p = L.plot[f];
    if (S.lvl[f]) add(p.y + 20, () => { for (let i = 0; i < sim.ripe[f]; i++) { const [x, y] = spotOf(L, f, i), b = calm ? 0 : Math.sin(clock * 1.7 + i * 2) * 1.2; put(f, x, y + b, .5, .5); } });
    else add(p.y, () => tag(p.x, p.y - 8, f, (p.w > 200 ? 'ปลดล็อก ' : '') + fmt(MENU[f].unlock)));
  }
  CATS.forEach((c, i) => {
    if (c === 'boss') return add(L.backY, () => { const live = sim.bell > 0, busy = sim.orderT > 0; if (sim.bossPet > 0) happy.boss = clock + .1; cat('boss', L.cx[2], L.backY, live ? { ...hop(clock, 13), hide: 1 } : { hide: 1, rot: Math.sin(clock * (busy ? 9 : 1.8)) * (busy ? .045 : .018), sy: 1 + Math.sin(clock * 2.2) * .008 }); });
    if (!S.lvl[c]) return; const w = sim.work[c], moving = w.path.length > 0;
    add(w.y, () => {
      const m = moving ? hop(clock + i, sim.bell > 0 ? 15 : 10) : w.st === 'make' && !calm ? { rot: Math.sin(clock * 16) * .022, sy: 1 + Math.sin(clock * 16) * .012 } : w.st === 'pick' && !calm ? { rot: Math.sin(clock * 9) * .07, up: Math.abs(Math.sin(clock * 9)) * 6 } : { sy: 1 + Math.sin(clock * 2 + i) * .01, rot: Math.sin(clock * 1.3 + i) * .012 };
      if (w.pet > 0) { happy[c] = clock + .1; if (!moving && !calm) m.up = Math.abs(Math.sin(clock * 9)) * 12; } m.hide = w.y < L.backY + 4 && w.y > L.backY - 4 && Math.abs(w.x - L.cx[i]) < 60;
      cat(c, w.x, w.y, m); const up = m.up || 0;
      if (w.st === 'serve') w.cups.forEach((q, j) => put('D' + c + (q.g.alt ? 1 : 0), w.x + (j - (w.cups.length - 1) / 2) * 27, w.y - 44 - up));
      if (w.st === 'toHome' && w.carry) put('bk' + c, w.x, w.y - 22 - up);
    });
  });
  add(cy + 70, () => {
    ctx.drawImage(cnt, W / 2 - L.cw / 2 - 40, cy - 20, cnt.w, cnt.h);
    CATS.forEach((c, i) => {
      const x = L.cx[i]; if (c === 'boss') { bellOnCounter(x + 40, cy + 6); return; } if (!S.lvl[c]) return tag(x, cy + 58, c, 'รอเพื่อน');
      const w = sim.work[c], on = w.st === 'make', j = on && !calm ? Math.sin(clock * 60) * 1.5 : 0; for (let n = Math.min(2, S.up.blend); n >= 0; n--) put('bl' + c, x + L.sp * .33 - n * 32 + j, cy + 14 - n % 2 * 4);
      if (on) { const p = Math.min(1, w.t / makeTime(S, c)); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 44, cy + 18, 88, 13, 7); ctx.fill(); ctx.fillStyle = '#f0801f'; ctx.beginPath(); ctx.roundRect(x - 41, cy + 21, Math.max(7, 82 * p), 7, 4); ctx.fill(); }
      tag(x, cy + 58, c, `${w.stock}/${basketCap(S)}`, w.stock < 1);
    });
    if (S.decor.pots) for (const d of [-1, 1]) put('pot', W / 2 + d * (L.cw / 2 + 6), cy + 126);
  });
  const n = seatCount(S);
  L.tables.forEach(([x, y], t) => { if (t >= n) return; for (const i of [t, t + 4]) if (i < n) add(y - 6, () => put('stool', L.seat[i].x, y + 14)); add(y + 12, () => { put(S.decor.cloth ? 'table1' : 'table0', x, y + 34); const g = [sim.seats[t], sim.seats[t + 4]]; g.forEach((q, j) => { if (q && q.st === 'drink') put('D' + q.f + (q.alt ? 1 : 0), x + (j ? 26 : -26), y - 26); }); }); });
  if (S.decor.box) { const x = L.land ? W * .5 + 128 : W * .5 + 122, y = L.qy + (L.laneY - L.qy) * .78; add(y, () => put('box', x, y)); }
  if (S.decor.lantern) for (const d of [-1, 1]) add(lamp - 4, () => put('lantern', W / 2 + d * 96, lamp));
  const talk = [];
  for (const g of sim.guests) add(g.y, () => {
    const mv = g.path.length > 0, sit = g.st === 'wait' || g.st === 'drink', y = g.y - (sit ? 16 : 0), m = mv ? hop(clock + g.id, 11) : { up: g.st === 'drink' && !calm ? Math.abs(Math.sin(clock * 6)) * 4 : 0 };
    if (!sit) soft(g.x, g.y - 2, 32, 8, .2); ctx.save(); ctx.translate(g.x, y - (m.up || 0) * .8); ctx.rotate(m.rot || 0); put((g.st === 'drink' || g.st === 'leave' ? 'h' : 'g') + g.kind, 0, 6); ctx.restore();
    const at = sim.queue.indexOf(g);
    if (at >= 0 && (at === 0 || L.q[4][0] === L.q[0][0]) && g.x > 20) talk.push(() => bubble(g.x + 74, g.y - 92, 'd' + g.f + (g.alt ? 1 : 0)));
    if (g.st === 'sit' || g.st === 'wait') talk.push(() => bubble(g.x, y - 166, 'd' + g.f + (g.alt ? 1 : 0), Math.max(0, 1 - g.wait / 34)));
  });
  for (const t of sim.tips) add(t.y + 60, () => { const b = calm ? 0 : Math.abs(Math.sin(clock * 4 + t.x)) * 5; ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); ctx.arc(t.x, t.y - 4 - b, 27, 0, TAU); ctx.fill(); put('tip', t.x, t.y + 18 - b); });
  D.sort((a, b) => a[0] - b[0]); for (const d of D) d[1]();
  if (eve > 0) { ctx.fillStyle = `rgba(62,40,112,${eve * .34})`; ctx.fillRect(0, 0, W, H); }
  if (S.decor.lights) lights(eve);
  if (S.decor.lantern && eve > 0) for (const d of [-1, 1]) glow(W / 2 + d * 96, lamp - 114, 120, eve * .8);
  for (const f of talk) f();
  drawFx();
}
function bellOnCounter(x, y) { const r = sim.bell > 0 && !calm ? Math.sin(clock * 30) * .3 : 0; ctx.save(); ctx.translate(x, y - 34); ctx.rotate(r); const c = sprites.bell ||= mk(40, 40, L.k * dpr, g => { g.scale(.62, .62); bell(g); }); ctx.drawImage(c, -20, 0, 40, 40); ctx.restore(); }
function glow(x, y, r, a) { const q = ctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,214,120,${a * .7})`); q.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function lights(eve) {
  const { cy, cw, W } = L, x0 = W / 2 - cw / 2 - 22, x1 = W / 2 + cw / 2 + 22, y0 = cy - 196, n = 5, at = t => [x0 + (x1 - x0) * t, y0 + Math.abs(Math.sin(t * Math.PI * n)) * 30]; ctx.strokeStyle = '#7d4a24'; ctx.lineCap = 'round'; ctx.lineWidth = 9; for (const x of [x0, x1]) { ctx.beginPath(); ctx.moveTo(x, y0 - 6); ctx.lineTo(x, cy + 88); ctx.stroke(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#4a3024'; ctx.beginPath(); for (let i = 0; i <= 60; i++) ctx.lineTo(...at(i / 60)); ctx.stroke();
  for (let i = 0; i < 20; i++) { const [x, y] = at((i + .5) / 20); glow(x, y + 9, 34 + eve * 30, .45 + eve * .4); ctx.fillStyle = '#4a3024'; ctx.fillRect(x - 3, y, 6, 6); ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.ellipse(x, y + 12, 6.5, 8, 0, 0, TAU); ctx.fill(); }
}

/* ---------- floating effects ---------- */
const puff = o => { if (fx.length < 90) fx.push({ t: 0, d: 1.1, ...o }); };
function drawFx() {
  for (const f of fx) {
    const p = f.t / f.d; if (p < 0) continue; let x = f.x, y = f.y; ctx.globalAlpha = p > .75 ? Math.max(0, (1 - p) * 4) : 1;
    if (f.to) { const e = p * p * (3 - 2 * p); x += (f.to[0] - x) * e; y += (f.to[1] - y) * e - Math.sin(p * Math.PI) * (f.arc ?? 70); ctx.globalAlpha = 1; } else { x += (f.vx || 0) * f.t; y -= (f.v ?? 62) * f.t * (1 - p * .35); }
    if (f.s) put(f.s, x, y, .5, .5);
    if (f.text) { ctx.font = `600 ${f.size || 28}px Mitr, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = f.edge || '#8a4a06'; ctx.strokeText(f.text, x, y); ctx.fillStyle = '#fff7da'; ctx.fillText(f.text, x, y); }
    ctx.globalAlpha = 1;
  }
}
const hudAt = () => [70 / L.k, 30 / L.k], hearts = (x, y, n) => { for (let i = 0; i < n; i++) puff({ s: 'heart', x: x + (i - (n - 1) / 2) * 24, y, t: -i * .08, vx: (Math.random() - .5) * 20 }); };
function on(ev, a, b, c) {
  if (ev === 'pay') { puff({ text: '+' + fmt(b), x: a.x, y: a.y - 150, d: 1.3 }); hearts(a.x, a.y - 112, a.happy); for (let i = 0; i < 3; i++) puff({ s: 'coin', x: a.x, y: a.y - 90, to: hudAt(), d: .7, t: -.1 * i }); sfx('coin'); setTimeout(() => bump('coins'), 700); }
  else if (ev === 'tip') { puff({ text: (c ? 'ทิป ×2  +' : '+') + fmt(Math.max(1, b)), x: a.x, y: a.y - 40, size: c ? 28 : 22, edge: c ? '#b3202f' : '#8a4a06' }); puff({ s: 'coin', x: a.x, y: a.y, to: hudAt(), d: .6 }); if (c) sfx('tip'); }
  else if (ev === 'pick') { const [x, y] = spotOf(L, a.f, sim.ripe[a.f]); puff({ s: a.f, x, y, to: [a.x, a.y - 60], d: .35, arc: 40 }); }
  else if (ev === 'help') { const [x, y] = spotOf(L, a.f, sim.ripe[a.f]); puff({ s: 'big' + a.f, x, y, to: [L.cx[a.i], L.cy + 56], d: .55 }); sfx('pop'); }
  else if (ev === 'serve') { hearts(a.x, a.y - 130, 1); sfx('serve'); }
  else if (ev === 'made') sfx('ding'); else if (ev === 'make') sfx('blend');
  else if (ev === 'order') puff({ text: MENU[a.f].fruit, x: L.cx[2], y: L.cy - 176, size: 22, edge: '#b9560a' });
  else if (ev === 'pet') { const w = sim.work[a]; hearts(w ? w.x : L.cx[2], (w ? w.y : L.backY) - 200, 3); sfx('purr'); }
  else if (ev === 'bell') { sfx('bell'); say('เหมียวเร่งสปีด! ทั้งร้านไวขึ้น 2 เท่า', 1); }
  else if (ev === 'rush') { sfx('rush'); say('ลูกค้าแห่เข้าร้านแล้ว!'); }
  else if (ev === 'level') { const r = Math.round(20 * 1.8 ** b0(a)); sim.earn(r); sfx('level'); say(`ร้านขึ้นระดับ ${a}! รับ ${fmt(r)} เหรียญ`, 1); for (let i = 0; i < 14; i++) puff({ s: i % 2 ? 'heart' : 'coin', x: L.W * Math.random(), y: L.cy + 60, v: 150 + Math.random() * 200, d: 1.8, t: -Math.random() * .4 }); if (open) render(); }
}
const b0 = n => Math.min(n, 30) - 1;
let sayT; function say(t, good) { const b = $('banner'); b.textContent = t; b.className = 'on' + (good ? ' good' : ''); clearTimeout(sayT); sayT = setTimeout(() => b.className = b.className.replace('on', ''), 2600); }
function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }

/* ---------- sound: small synth, no files ---------- */
let AC, out, mus, nextN = 0, step = 0;
function wake() { if (AC) { if (AC.state === 'suspended') AC.resume(); return; } try { AC = new (window.AudioContext || webkitAudioContext)(); out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination); mus = AC.createGain(); mus.gain.value = .22; mus.connect(out); nextN = AC.currentTime + .2; } catch { AC = null; } }
function note(f, t, d, type = 'sine', v = .2, to = out, slide) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); }
const lastS = {};
function sfx(n) {
  if (!AC || !S.sfx || document.hidden) return; const t = AC.currentTime; if (t - (lastS[n] || -1) < .07) return; lastS[n] = t;
  if (n === 'coin') { note(988, t, .09, 'triangle', .13); note(1319, t + .07, .22, 'triangle', .13); } else if (n === 'tip') [1047, 1319, 1568].forEach((f, i) => note(f, t + i * .05, .2, 'triangle', .15)); else if (n === 'pop') note(380, t, .11, 'sine', .28, out, 820); else if (n === 'serve') note(660, t, .14, 'sine', .14, out, 880); else if (n === 'ding') note(1760, t, .3, 'sine', .07);
  else if (n === 'blend') note(95, t, .5, 'sawtooth', .025, out, 150); else if (n === 'purr') { note(540, t, .16, 'sine', .16, out, 820); note(820, t + .14, .26, 'sine', .14, out, 500); } else if (n === 'bell') for (let i = 0; i < 4; i++) { note(1568, t + i * .13, .5, 'sine', .15); note(3951, t + i * .13, .2, 'sine', .04); }
  else if (n === 'rush') [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * .09, .2, 'triangle', .16)); else if (n === 'level' || n === 'buy') (n === 'buy' ? [659, 988] : [523, 659, 784, 1047, 1319]).forEach((f, i) => note(f, t + i * .08, .28, 'triangle', .15)); else if (n === 'no') note(220, t, .12, 'sine', .14, out, 170);
}
const CH4 = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 262, 349, 440], [196, 294, 349, 494]];
function tune() { // slow music-box loop, chords with a wandering melody
  if (!AC || AC.state !== 'running') return; if (!S.music || document.hidden) { nextN = AC.currentTime + .1; return; } if (nextN < AC.currentTime) nextN = AC.currentTime + .05;
  while (nextN < AC.currentTime + .5) { const c = CH4[(step >> 3) % 4], i = step % 8; if (i === 0) note(c[0] / 2, nextN, 2.2, 'triangle', .3, mus); if (i % 2 === 0) note(c[[0, 2, 1, 3][i / 2]], nextN, 1, 'sine', .22, mus); if (Math.random() < .42) note(c[Math.random() * 4 | 0] * 2, nextN, .9, 'sine', .26, mus); nextN += .3; step++; }
}

/* ---------- interface ---------- */
const icons = {}, icon = (k, w, h, fn, s = 2) => icons[k] ||= (rand = rng(9), mk(w, h, s, fn).toDataURL());
const drinkIcon = (f, a) => icon('d' + f + a, 64, 86, DRINK_ART[f + a]);
function upIcon(k) {
  const pair = (a, b) => g => { a(g); g.save(); g.translate(34, 34); g.scale(.5, .5); b(g); g.restore(); };
  return { speed: () => icon('u1', 62, 98, g => blender(g, 'straw')), blend: () => icon('u2', 100, 100, g => { blender(g, 'melon'); g.translate(38, 2); blender(g, 'pine'); }), seats: () => icon('u3', 74, 50, stool), basket: () => icon('u4', 90, 72, g => basket(g, 'straw')),
    walk: () => icon('u5', 64, 64, g => { for (const [x, y] of [[20, 40], [44, 22]]) { ball(g, x, y + 4, 9, 7, '#f08a2c'); for (const d of [-9, 0, 9]) ball(g, x + d, y - 8 - (d ? 0 : 3), 4, 4.6, '#f08a2c'); } }), garden: () => icon('u6', 106, 70, g => { bush(g, '#6fae48'); for (const [x, y] of [[20, 26], [48, 12], [66, 34]]) { g.save(); g.translate(x, y); g.scale(.4, .4); FRUIT_ART.straw(g); g.restore(); } }) }[k]();
}
const decorIcon = k => icon('c' + k, 120, 112, { pots: g => { g.translate(24, 8); pot(g); }, rug: g => ['#d5283a', '#fff1dc', '#f08a2c', '#fff1dc', '#2f8f80'].forEach((c, i) => ball(g, 60, 58, 56 * (1 - i * .19), 28 * (1 - i * .19), c, { shade: .1 })), cloth: g => { g.scale(.92, .92); g.translate(0, 12); table(g, 1); }, box, lights: g => { g.strokeStyle = '#4a3024'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, 26); g.quadraticCurveTo(60, 84, 116, 26); g.stroke(); for (const [x, y] of [[20, 42], [46, 55], [74, 55], [100, 42]]) { const q = g.createRadialGradient(x, y + 11, 0, x, y + 11, 24); q.addColorStop(0, 'rgba(255,200,80,.8)'); q.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = q; g.fillRect(x - 24, y - 13, 48, 48); g.fillStyle = '#ffe9a6'; g.fill(ell(x, y + 11, 8, 10)); } }, lantern: g => { g.scale(.74, .74); g.translate(56, 0); lantern(g); }, flags: g => { ['#ee4c4c', '#ffd04a', '#4f9fe0', '#69b84c'].forEach((c, i) => { const x = 18 + i * 28, y = 34 + Math.sin((i + .5) / 4 * Math.PI) * 16; plush(g, P(`M${x - 13} ${y}H${x + 13}L${x} ${y + 34}Z`), [x - 13, y, 26, 34], c, { len: 2 }); }); } }[k]);
const thumbs = {}; function wearThumb(c, id) { // close-up of the part of the cat the item sits on
  return thumbs[c + id] ||= (() => {
    const sl = WEAR[id].slot, F = FIT[c], A = ART.cats[c], d = dressed(c, { [sl]: id }), [a, b] = F.eyes;
    const [x, y, w] = { scarf: [F.neck[0], F.neck[1] - 10, 640], glass: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 720], pin: [F.ear[0] - 60, F.ear[1] + 60, 520], hat: [F.neck[0], F.top[1] + 330, 980] }[sl], k = ART.s, h = w * .9;
    return mk(120, 108, 1.6, g => { g.drawImage(d, (x - w / 2 - A.x0) * k, (y - h / 2 - A.y0) * k, w * k, h * k, 0, 0, 120, 108); }).toDataURL();
  })();
}
const face = c => icons['f' + c] ||= mk(80, 80, 2, g => { const A = ART.cats[c], n = FIT[c].neck, z = 900 * ART.s; g.drawImage(IMG[c].img, (n[0] - 450 - A.x0) * ART.s, (n[1] - 830 - A.y0) * ART.s, z, z, 0, 0, 80, 80); }).toDataURL();
const btn = (act, cost, label, off) => off ? `<div class="buy max">${off}</div>` : `<button class="buy" type="button" data-act="${act}" data-cost="${cost}"><span>${label}</span><b class="c">${fmt(cost)}</b></button>`;
const TITLES = { shop: 'อัปเกรดร้าน', wear: 'ตู้เสื้อผ้าแก๊งเหมียว', decor: 'ตกแต่งร้าน', gift: 'ของขวัญประจำวัน' };
const VIEWS = {
  shop() {
    $('extra').innerHTML = `<div class="seg" role="group" aria-label="จำนวนที่อัปเกรด">${[1, 10, 'max'].map(n => `<button type="button" data-act="bulk:${n}" class="${bulk == n ? 'on' : ''}" aria-pressed="${bulk == n}">${n === 'max' ? 'สูงสุด' : '×' + n}</button>`).join('')}</div>`;
    return '<h3>เมนูของแก๊งแมว</h3>' + FRUITS.map(f => {
      const m = MENU[f], lv = S.lvl[f];
      if (!lv) return `<div class="row"><img src="${face(f)}" alt=""><div><b>${m.cat} · ${m.drinks[0]}</b><small>${m.perk}</small></div>${btn('unlock:' + f, m.unlock, 'รับเข้าทีม')}</div>`;
      const { n, c } = menuBulk(S, f, bulk), next = MILES.find(q => q > lv), prev = MILES.filter(q => q <= lv).pop() || 1, alt = m.drinks[1] && lv >= ALT_LEVEL;
      return `<div class="row"><img src="${drinkIcon(f, alt ? 1 : 0)}" alt=""><div><b>${m.drinks[0]} Lv.${lv}</b><small>แก้วละ ${fmt(price(S, f))}${alt ? ` · ${m.drinks[1]} ${fmt(price(S, f, 1))}` : ''}<br>${m.perk}</small>${next ? `<i><u style="width:${(lv - prev) / (next - prev) * 100}%"></u></i><small>Lv.${next} ราคาคูณ 2${m.drinks[1] && lv < ALT_LEVEL ? ' และเปิด' + m.drinks[1] : ''}</small>` : ''}</div>${btn('menu:' + f, c, '+' + n + ' Lv.')}</div>`;
    }).join('') + '<h3>สถานีและสวน</h3>' + Object.keys(UPS).map(k => { const u = UPS[k], n = S.up[k], full = n >= u.max; return `<div class="row"><img src="${upIcon(k)}" alt=""><div><b>${u.name} ${n}/${u.max}</b><small>${u.info(n)}${full ? '' : `<br>ถัดไป: ${u.info(n + 1)}`}</small></div>${btn('up:' + k, upCost(S, k), 'อัปเกรด', full && 'เต็มแล้ว')}</div>`; }).join('');
  },
  wear() {
    $('extra').innerHTML = ''; const w = S.wear[who] || {}, nm = { boss: 'แมวส้มผมบ็อบ', straw: 'แมวชมพู', melon: 'แมวเขียว', pine: 'แมวเหลือง', mango: 'แมวน้ำเงิน' };
    return `<div id="stage"><canvas id="doll" aria-label="ตัวอย่างชุดของ${nm[who]}"></canvas><div><div id="who">${CATS.map(c => `<button type="button" data-act="who:${c}" class="${c === who ? 'on' : ''}" ${c !== 'boss' && !S.lvl[c] ? 'disabled' : ''} aria-label="${nm[c]}"><img src="${face(c)}" alt=""></button>`).join('')}</div><p><b>${nm[who]}</b>ซื้อครั้งเดียว ใส่ได้ทุกตัว แตะซ้ำเพื่อถอด</p></div></div>` +
      Object.entries(SLOTS).map(([sl, t]) => `<h3>${t}</h3><div class="grid">${Object.entries(WEAR).filter(([, v]) => v.slot === sl).map(([id, v]) => { const own = S.own[id], use = w[sl] === id; return `<button type="button" class="tile${use ? ' on' : ''}" data-act="wear:${id}" ${own || v.gift ? '' : `data-cost="${v.cost}"`} aria-pressed="${use}"><img src="${wearThumb(who, id)}" alt=""><span>${v.name}</span><em>${use ? 'ใส่อยู่' : own ? 'ใส่' : v.gift ? 'ของขวัญวันที่ 7' : fmt(v.cost) + ' เหรียญ'}</em></button>`; }).join('')}</div>`).join('');
  },
  decor() { $('extra').innerHTML = ''; return `<p>ของที่วางอยู่แต่ละชิ้นเพิ่มรายได้ ${DECOR_BONUS * 100}% และเรียกลูกค้าไวขึ้น</p>` + Object.entries(DECOR).map(([k, d]) => { const own = k in S.decor; return `<div class="row"><img src="${decorIcon(k)}" alt=""><div><b>${d.name}</b><small>${own ? S.decor[k] ? 'วางอยู่ในร้าน' : 'เก็บไว้ในห้องเก็บของ' : 'ยังไม่มี'}</small></div>${own ? `<button class="buy alt" type="button" data-act="decor:${k}">${S.decor[k] ? 'เก็บ' : 'วาง'}</button>` : btn('decor:' + k, d.cost, 'ซื้อ')}</div>`; }).join(''); },
  gift() {
    $('extra').innerHTML = ''; const got = S.daily.day === day(), n = streak(), cur = got ? S.daily.n : n;
    return `<p>${got ? 'รับของวันนี้แล้ว พรุ่งนี้แวะมาใหม่นะ' : 'แวะมาทุกวัน ของขวัญใหญ่ขึ้นเรื่อย ๆ วันที่ 7 ได้ผ้าพันคอสายรุ้ง'}</p><div class="days">${[1, 2, 3, 4, 5, 6, 7].map(d => `<div class="${d < cur || got && d === cur ? 'got' : d === cur ? 'now' : ''}"><span>วันที่ ${d}</span><img src="${d === 7 ? wearThumb('boss', 's_rain') : coinURL()}" alt=""><b>${fmt(giftOf(d))}</b></div>`).join('')}</div>${got ? '' : `<button class="buy wide" type="button" data-act="daily">รับของขวัญวันที่ ${n}</button>`}<h3>รายได้ตอนปิดเกม</h3><p>แก๊งแมวขายต่อให้เองที่ ${OFF_RATE * 100}% ของความเร็วปกติ ตอนนี้ประมาณ ${fmt(offlineCoins(S, 3600))} เหรียญต่อชั่วโมง สะสมได้สูงสุด ${OFF_CAP / 3600} ชั่วโมง</p>`;
  },
};
const coinURL = () => icon('coin', 44, 44, g => coin(g, 22, 21, 19));
const streak = () => { const y = new Date(); y.setDate(y.getDate() - 1); return S.daily.day === day(y) ? S.daily.n % 7 + 1 : 1; };
const giftOf = d => Math.round(Math.max(30, income(S) * 60) * (1 + d * .8));
function render() {
  if (!open) return; const l = $('list'), y = l.scrollTop, f = document.activeElement?.dataset?.act; $('panelT').textContent = TITLES[open]; l.innerHTML = VIEWS[open](); l.scrollTop = y; if (f) $('panel').querySelector(`[data-act="${f}"]`)?.focus({ preventScroll: true }); afford();
  const d = $('doll'); if (d) { const c = dressed(who, S.wear[who], 0); d.width = 417; d.height = 700; const g = d.getContext('2d'), k = Math.min(417 / c.width, 700 / c.height); g.imageSmoothingQuality = 'high'; shadow(g, 208, 680, 150, 18, .3); g.drawImage(c, (417 - c.width * k) / 2, 696 - c.height * k, c.width * k, c.height * k); }
}
function show(v) { open = open === v ? '' : v; $('panel').hidden = !open; for (const b of document.querySelectorAll('[data-open]')) { b.classList.toggle('on', b.dataset.open === open); b.setAttribute('aria-expanded', b.dataset.open === open); } if (open) { $('list').scrollTop = 0; render(); $('list').scrollTop = 0; } }
function afford() { for (const b of $('panel').querySelectorAll('[data-cost]')) b.classList.toggle('no', +b.dataset.cost > S.coins); }
function hud() {
  $('coinN').textContent = fmt(S.coins); $('rateN').textContent = '~' + fmt(income(S) * 60) + '/นาที'; const c = cafeLevel(S.hearts); $('lvN').textContent = 'ร้านระดับ ' + c.n; $('lvB').style.width = c.have / c.need * 100 + '%';
  const g = goalAt(S), G = $('goal'); { const [a, b] = g.p(S), done = a >= b; G.classList.toggle('done', done); $('goalT').textContent = done ? 'สำเร็จ! แตะรับรางวัล' : g.t; $('goalB').style.width = Math.min(1, a / b) * 100 + '%'; $('goalN').textContent = done ? '+' + fmt(g.r) : `${fmt(Math.min(a, b))}/${fmt(b)}`; }
  const B = $('bell'), live = sim.bell > 0, cd = sim.bellCd > 0; B.className = live ? 'live' : cd ? 'cool' : 'ready'; B.style.setProperty('--p', (live ? sim.bell / BELL_LEN : cd ? 1 - sim.bellCd / BELL_CD : 1) * 100 + '%'); $('bellT').textContent = live ? `×2 ${Math.ceil(sim.bell)} วิ` : cd ? `${Math.ceil(sim.bellCd)} วิ` : 'เร่งสปีด';
  const can = FRUITS.some(f => menuCost(S, f) <= S.coins) || Object.keys(UPS).some(k => S.up[k] < UPS[k].max && upCost(S, k) <= S.coins); document.querySelector('[data-open=shop]').classList.toggle('dot', can); document.querySelector('[data-open=gift]').classList.toggle('dot', S.daily.day !== day()); if (open) afford();
}
const spend = c => { if (c > S.coins) { sfx('no'); say(`ขาดอีก ${fmt(Math.ceil(c - S.coins))} เหรียญ`); return false; } S.coins -= c; sfx('buy'); return true; };
const ACT = {
  bulk(n) { bulk = n === 'max' ? n : +n; }, who(c) { who = c; },
  menu(f) { const { n, c } = menuBulk(S, f, bulk), a = S.lvl[f]; if (!spend(c)) return; S.lvl[f] += n; const m = MILES.find(q => a < q && S.lvl[f] >= q); sim.pet(f); if (m) say(`${MENU[f].fruit} Lv.${m} ราคาคูณ 2${m === ALT_LEVEL && MENU[f].drinks[1] ? ' เปิดเมนู' + MENU[f].drinks[1] + 'แล้ว' : ''}`, 1); },
  unlock(f) { if (!spend(MENU[f].unlock)) return; S.lvl[f] = 1; const w = sim.work[f]; w.x = L.cx[w.i]; w.y = L.backY; w.path = []; paint(); show(''); sfx('level'); sim.pet(f); modal(`<canvas class="cast" id="cast"></canvas><h2>${MENU[f].cat}เข้าทีมแล้ว!</h2><p>${MENU[f].drinks[0]}พร้อมเสิร์ฟ<br>${MENU[f].perk}</p><button class="buy wide" type="button" data-close>เริ่มงานกันเลย</button>`, [f]); },
  up(k) { if (S.up[k] < UPS[k].max && spend(upCost(S, k))) S.up[k]++; },
  wear(id) { const v = WEAR[id]; if (!S.own[id]) { if (v.gift) return say('รับได้จากของขวัญวันที่ 7'); if (!spend(v.cost)) return; S.own[id] = 1; } const w = S.wear[who] ||= {}; if (w[v.slot] === id) delete w[v.slot]; else { w[v.slot] = id; sim.pet(who); } },
  decor(k) { if (!(k in S.decor)) { if (!spend(DECOR[k].cost)) return; S.decor[k] = 1; say(`วาง${DECOR[k].name}แล้ว`, 1); } else S.decor[k] = S.decor[k] ? 0 : 1; paint(); },
  daily() { if (S.daily.day === day()) return; const n = streak(), v = giftOf(n); S.daily = { day: day(), n }; sim.earn(v); if (n === 7) S.own.s_rain = 1; sfx('level'); say(`ได้ ${fmt(v)} เหรียญ${n === 7 ? ' และผ้าพันคอสายรุ้ง' : ''}`, 1); },
};
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; wake(); const [a, v] = b.dataset.act.split(':'); ACT[a](v); if (!['bulk', 'who'].includes(a)) save(true); render(); hud(); });
$('close').onclick = () => show(open); addEventListener('keydown', e => { if (e.key === 'Escape' && open && !$('modal').open) show(open); });
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => { wake(); show(b.dataset.open); };
$('bell').onclick = () => { wake(); if (!sim.ring()) sfx('no'); hud(); };
$('goal').onclick = () => { wake(); const g = goalAt(S); const [a, b] = g.p(S); if (a < b) return say(g.t, 1); sim.earn(g.r); S.goal++; sfx('level'); say(`รับรางวัล ${fmt(g.r)} เหรียญ`, 1); for (let i = 0; i < 6; i++) puff({ s: 'coin', x: L.W / 2 + (i - 3) * 30, y: 110 / L.k, to: hudAt(), d: .7, t: -i * .05 }); save(true); hud(); };
const onoff = k => `<div class="set"><span>${k === 'sfx' ? 'เสียงเอฟเฟกต์' : 'ดนตรี'}</span><button class="buy ${S[k] ? '' : 'no'}" type="button" data-tog="${k}" aria-pressed="${!!S[k]}">${S[k] ? 'เปิดอยู่' : 'ปิดอยู่'}</button></div>`;
function settings(sure) { modal(`<h2>ตั้งค่า</h2>${onoff('music')}${onoff('sfx')}<p class="note">แตะผลไม้ในสวนเพื่อช่วยเก็บ แตะแมวเพื่อลูบให้ทำงานไวขึ้น และแตะทิปบนโต๊ะเพื่อรับสองเท่า</p>${sure ? '<p>ลบความคืบหน้าทั้งหมดและเริ่มร้านใหม่ ย้อนกลับไม่ได้</p><button class="buy wide" type="button" style="background:#b3202f;box-shadow:0 4px 0 #741018" data-reset="2">ยืนยันเริ่มใหม่</button>' : '<button class="buy max wide" type="button" data-reset="1">เริ่มเกมใหม่</button>'}<button class="buy wide" type="button" data-close>กลับไปที่ร้าน</button>`); }
$('gear').onclick = () => { wake(); settings(); };
function modal(html, cast) {
  const m = $('modal'); $('modalB').innerHTML = html; const c = $('cast'); if (c) { c.width = 680; c.height = 330; const g = c.getContext('2d'); cast.forEach((k, i) => { const d = dressed(k, S.wear[k], 2), n = cast.length, z = (n > 1 ? 250 : 320) / d.height * (k === 'boss' ? 1.12 : 1), x = 340 + (i - (n - 1) / 2) * Math.min(132, 640 / n); shadow(g, x, 318, 62, 9, .3); g.imageSmoothingQuality = 'high'; g.drawImage(d, x - (FIT[k].neck[0] - ART.cats[k].x0) * ART.s * z, 324 - d.height * z, d.width * z, d.height * z); }); }
  if (!m.open) m.showModal();
}
$('modal').addEventListener('click', e => { const t = e.target, d = t.closest('button')?.dataset; if (t === $('modal') && !$('modal').querySelector('[data-take]')) return $('modal').close(); if (!d) return; wake(); if (d.tog) { S[d.tog] = S[d.tog] ? 0 : 1; save(); settings(); } if (d.reset === '1') settings(1); if (d.reset === '2') { S = newSave(); owed = 0; start(); save(true); $('modal').close(); } if ('take' in d) claim(); if ('close' in d || 'take' in d) $('modal').close(); });
let owed = 0; // unclaimed offline coins; paid even if the dialog is dismissed with Esc
function claim() { if (!owed) return; sim.earn(owed); owed = 0; sfx('level'); bump('coins'); save(true); hud(); }
$('modal').addEventListener('close', claim);
function welcomeBack(sec) {
  if (sec < 60) return; const v = offlineCoins(S, sec); if (v < 1) return; if (sec < 300) { sim.earn(v); say(`แก๊งแมวขายได้ ${fmt(v)} เหรียญระหว่างที่คุณไม่อยู่`, 1); return; }
  owed += v; const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); show(''); modal(`<canvas class="cast" id="cast"></canvas><h2>กลับมาแล้วเหรอ!</h2><p>ระหว่าง ${h ? h + ' ชั่วโมง ' : ''}${m} นาทีที่คุณไม่อยู่ แก๊งแมวช่วยกันขายน้ำผลไม้ได้</p><div class="sum"><img src="${coinURL()}" alt="">${fmt(owed)}</div>${sec > OFF_CAP ? `<p class="note">สะสมเต็ม ${OFF_CAP / 3600} ชั่วโมงแล้ว</p>` : ''}<button class="buy wide" type="button" data-take>เก็บเหรียญ</button>`, CATS.filter(c => c === 'boss' || S.lvl[c]));
}

/* ---------- touching the garden ---------- */
cv.addEventListener('pointerdown', e => {
  wake(); const x = e.clientX / L.k, y = e.clientY / L.k, near = (a, b, r) => Math.hypot(a - x, b - y) < r;
  const t = sim.tips.find(t => near(t.x, t.y - 4, 48)); if (t) return sim.takeTip(t, true);
  const hit = CATS.map((c, i) => c === 'boss' ? [c, L.cx[2], L.backY] : [c, sim.work[c].x, sim.work[c].y]).filter(([c, a, b]) => (c === 'boss' || S.lvl[c]) && Math.abs(a - x) < 58 && y < b - 10 && y > b - L.CH && !(b === L.backY && y > L.cy + 10)).sort((a, b) => b[2] - a[2])[0]; if (hit) return sim.pet(hit[0]);
  for (const f of FRUITS) { const p = L.plot[f]; if (Math.abs(p.x - x) < p.w / 2 && y > p.y - (f === 'mango' && S.lvl[f] ? 180 : 70) && y < p.y + 40) { if (!S.lvl[f]) { if (open !== 'shop') show('shop'); return; } if (!sim.help(f)) say(sim.ripe[f] < 1 ? 'รอผลไม้สุกแป๊บนึงนะ' : `ตะกร้า${MENU[f].fruit}เต็มแล้ว`, 1); return; } }
  if (open) show(open);
});

/* ---------- saving: this browser, plus the player's account when hosted on claude.ai ---------- */
let cloud = null, cloudT = 0, busy = false, again = false;
const snap = () => ({ ...S, coins: S.coins + owed, total: S.total + owed }); // counts offline coins still waiting in the dialog
function save(now) { S.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(snap())); } catch {} if (cloud && (now || Date.now() - cloudT > 45000)) push(); }
async function push() { if (busy) { again = true; return; } busy = true; cloudT = Date.now(); try { await cloud.set(JSON.parse(JSON.stringify(snap()))); } catch {} busy = false; if (again) { again = false; setTimeout(push, 4000); } }
async function link() {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = db && user && await user.id(); if (!id) return;
    const doc = db.doc(`data/users/${id}/cafe`), got = await doc.get(); if (got.metadata?.fromCache) return;
    if (got.exists) { const r = fixSave(got.data()); if (r.total > S.total) { owed = 0; $('modal').close(); const away = (Date.now() - r.t) / 1000; S = r; start(); say('โหลดร้านจากบัญชีของคุณแล้ว', 1); welcomeBack(away); } }
    cloud = doc; save(true);
  } catch {}
}

/* ---------- start and main loop ---------- */
function start() { sim = new Sim(S, L, on); baked = {}; fx = []; paint(); for (let i = 0; i < 3; i++) { sim.spawn(); const g = sim.guests[i]; g.x = L.q[i][0]; g.y = L.q[i][1]; g.path = []; } hud(); if (open) render(); }
let hudT = 0, saveT = 0;
function tick(dt) { clock += dt; for (let r = dt; r > 0; r -= .05) sim.step(Math.min(r, .05)); for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d); if ((hudT += dt) > .2) { hudT = 0; hud(); } if ((saveT += dt) > 5) { saveT = 0; save(); } }
function frame(t) { const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; tick(dt); draw(); requestAnimationFrame(frame); }
let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); save(true); } else if (away) { welcomeBack((Date.now() - away) / 1000); away = 0; last = performance.now(); } });
addEventListener('pagehide', () => save(true)); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); }); setInterval(tune, 200);
const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function boot(hot) {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {} if (hot?.v && (!old || hot.t >= old.t)) old = hot; S = fixSave(old);
  await Promise.all(CATS.map(async c => { const [img, hat] = await Promise.all([pic(ART.cats[c].img), pic(ART.cats[c].hat)]); IMG[c] = { img, hat }; }));
  await Promise.race([document.fonts?.load('600 30px Mitr', 'Meowsom กข').catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  L = layout(); resize(); start(); $('coinIcon').src = coinURL(); $('heartIcon').src = icon('heart', 40, 40, g => heart(g, 20, 20, 16));
  const nav = { shop: shopIcon, wear: scarfIcon, decor: lampIcon, gift }; for (const k in nav) document.querySelector(`[data-open=${k}] img`).src = icon('n' + k, 64, 64, nav[k]); document.querySelector('#bell img').src = icon('bell', 64, 64, bell);
  if (old) welcomeBack((Date.now() - S.t) / 1000); requestAnimationFrame(t => { last = t; frame(t); }); link();
}
window.meowsom = { get save() { return S; }, get sim() { return sim; }, get L() { return L; }, tick: (s = 1) => { for (let i = 0; i < s * 20; i++) tick(.05); draw(); }, hud, show, paint }; // for tuning in the console
window.claude?.hot?.snapshot?.(snap);
if (window.claude?.hot?.ready) claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
