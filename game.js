// Meowsom Cafe: scene, interface, sound and saving.
{
const $ = id => document.getElementById(id), KEY = 'meowsom-cafe-v1';
const cv = $('world'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let S, sim, L, dpr = 1, bg, cnt, open = '', bulk = 1, who = 'boss', clock = 0, last = 0, fx = [], sprites = {}, baked = {}, bakeKey = '', shake = {}, happy = {}, plants = {};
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
  ['straw', 'melon', 'orange', 'pine', 'mango'].forEach((f, i, all) => {
    if (two) { const r = i < 2, x = W * (r ? [.245, .755][i] : { pine: .172, orange: .5, mango: .828 }[f]), y = hz + deep * (r ? .57 : .3), s = Math.sign(W / 2 - x); o.plot[f] = { x, y, w: W * (r ? .4 : .275), stand: [x + s * W * .05, y + 66], via: [[W / 2, cy - 90], [W / 2, y + 66]] }; }
    else { const u = land ? W - 118 / k : W, x = u * (i + .5) / all.length, y = hz + deep * .45; o.plot[f] = { x, y, w: u / all.length - (W < 1000 ? 16 : 34), stand: [x, y + 58], via: [] }; }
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
  L = n; if (sim) sim.relayout(L); baked = {}; paint(); if (party) party.T = stageLayout(); if (bench) benchSize();
}
function paint() { // static layers and prop sprites at the current pixel size
  const s = L.k * dpr; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const g = bg.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.scale(s, s); backdrop(g, L, S);
  cnt = mk(L.cw + 80, 150, s, g => { g.translate(40 - (L.W / 2 - L.cw / 2), 20 - L.cy); counter(g, L); });
  rand = rng(23); plants = {}; for (const f of FRUITS) if (!TREES[f]) { const p = L.plot[f], w = plantW(p); plants[f] = { at: plantsOf(p), im: [0, 1].map(row => mk(w, 52, s, g => plant(g, f, w, row))), board: mk(p.w + 16, 30, s, g => wood(g, 4, 4, p.w + 8, 22, '#b87840', 8)) }; }
  if (sprites.s !== s) {
    sprites = { s }; rand = rng(21); const add = (n, w, h, fn, k = 1) => { sprites[n] = mk(w * k, h * k, s, g => { g.scale(k, k); fn(g); }); };
    for (const f of FRUITS) { add(f, 64, 66, FRUIT_ART[f], .52); add('raw' + f, 64, 66, g => rawFruit(g, f), .52); add('big' + f, 64, 66, FRUIT_ART[f], .7); add('bl' + f, 60, 100, g => blender(g, f), .72); add('bk' + f, 90, 72, g => basket(g, f), .8); }
    for (const d in DRINK_ART) { add('d' + d, 64, 86, DRINK_ART[d], .5); add('D' + d, 64, 86, DRINK_ART[d], .62); }
    GUESTS.forEach((_, i) => { add('g' + i, 130, 150, g => guest(g, i, 0), .92); add('h' + i, 130, 150, g => guest(g, i, 1), .92); });
    add('table0', 130, 100, g => table(g, 0), 1.08); add('table1', 130, 100, g => table(g, 1), 1.08); add('stool', 70, 50, stool); add('pot', 70, 92, pot); add('box', 120, 112, box, .95); add('lantern', 50, 152, lantern, .95);
    add('drop', 40, 46, dropIcon, .85); add('sprout', 44, 46, sproutIcon, .85); add('star', 40, 40, g => { g.fillStyle = '#a8650a'; starAt(g, 20, 21, 19); g.fill(); g.fillStyle = '#ffc52e'; starAt(g, 20, 21, 15); g.fill(); }, .8); add('crown', 56, 48, g => crown(g, 28, 28, 21), .9);
    add('heart', 40, 40, g => heart(g, 20, 20, 15), .8); add('coin', 44, 44, g => coin(g, 22, 21, 19), .7); add('tip', 64, 50, g => { coin(g, 20, 32, 15); coin(g, 44, 33, 15); coin(g, 32, 20, 16); });
  }
}
function bake(c, eyes) {
  const key = JSON.stringify(S.wear) + L.k * dpr; if (key !== bakeKey) { baked = {}; bakeKey = key; }
  return baked[c + eyes] ||= (() => { const d = dressed(c, S.wear[c], eyes), k = catK(c) * L.k * dpr; return shrink(d, d.width * k, d.height * k); })();
}
const catK = c => L.CH / 660 * (c === 'boss' ? 1.12 : c === 'mango' ? 1.04 : 1);

/* ---------- drawing the live scene ---------- */
const mixCup = k => { const n = 'D' + k; if (!sprites[n]) { const [a, b] = k.split('+'); rand = rng(17); sprites[n] = mk(64 * .62, 86 * .62, L.k * dpr, g => { g.scale(.62, .62); cup(g, a, b); }); } return n; };
const cupOf = g => g.mix ? mixCup(g.mix) : 'D' + g.f + (g.alt ? 1 : 0);
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// One bed: plants grow, blossom, set green fruit, then ripen. Trees stand in the backdrop, so only their fruit is live.
function drawBed(f) {
  const p = L.plot[f], b = sim.bed[f], pl = plants[f], grown = b.sown ? .2 + .8 * smooth(b.p / .6) : 0, sag = b.dry ? .84 : 1;
  if (pl) for (const [i, [x, y, row]] of pl.at.entries()) if (grown) { const c = pl.im[row], z = grown, w = c.w * z, h = c.h * z * sag * (calm ? 1 : 1 + Math.sin(clock * 1.6 + i) * .015); ctx.drawImage(c, x - w / 2, y - h + 5, w, h); }
  if (b.sown && b.p < 1) for (let i = 0, n = ripeMax(S); i < n; i++) {
    const [x, y] = spotOf(L, f, i), q = b.p - i % 3 * .03;
    if (q > .42 && q < .66) { const r = 7 * Math.sin((q - .42) / .24 * Math.PI); ctx.fillStyle = f === 'melon' || f === 'pine' ? '#ffe27a' : '#fff'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * TAU / 5) * r * .7, y + Math.sin(k * TAU / 5) * r * .7, r * .55, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f0a01f'; ctx.beginPath(); ctx.arc(x, y, r * .42, 0, TAU); ctx.fill(); }
    if (q > .6) fruitAt('raw' + f, x, y, .3 + .62 * smooth((q - .6) / .37));
  }
  for (const { i, q } of b.on) {
    const [x, y0] = spotOf(L, f, i), y = y0 + (calm ? 0 : Math.sin(clock * 1.7 + i * 2) * 1.2);
    if (q === 2) glow(x, y, 34, 1); fruitAt(f, x, y, [1, 1.14, 1.24][q]);
    if (q) { const k = calm ? .8 : Math.max(0, Math.sin(clock * 2.6 + i * 1.7)); twinkle(ctx, x + 9, y - 9, 9 * k + (q === 2 ? 4 : 0), q === 2 ? '#fff3b0' : '#fff'); }
  }
  if (pl) ctx.drawImage(pl.board, p.x - p.w / 2 - 8, p.y + 6, pl.board.w, pl.board.h);
  if (b.sown && b.p < 1) { const w = p.w * .56; ctx.fillStyle = 'rgba(60,25,5,.45)'; ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y + 17, w, 8, 4); ctx.fill(); ctx.fillStyle = b.dry ? '#7cc7f5' : '#b6e36a'; ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y + 17, Math.max(8, w * b.p), 8, 4); ctx.fill(); }
}
function fruitAt(n, x, y, z) { const c = sprites[n]; ctx.drawImage(c, x - c.w * z / 2, y - c.h * z / 2, c.w * z, c.h * z); }
function bedCall(f) { // the little sign asking the player for something
  const b = sim.bed[f], h = S.up.helper, n = !b.sown && !h ? 'sprout' : b.dry && h < 2 ? 'drop' : ''; if (!n) return;
  const p = L.plot[f], x = p.x, y = p.y - (TREES[f] ? 108 * treeK(p) : 40) - (calm ? 0 : Math.abs(Math.sin(clock * 3.2 + p.x)) * 6); ctx.fillStyle = 'rgba(60,40,20,.2)'; ctx.beginPath(); ctx.arc(x - 2, y + 3, 29, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 28, 0, TAU); ctx.fill(); put(n, x, y, .5, .5);
}
const put = (n, x, y, ax = .5, ay = 1) => { const c = sprites[n]; ctx.drawImage(c, x - c.w * ax, y - c.h * ay, c.w, c.h); };
function soft(x, y, rx, ry, a) { ctx.fillStyle = `rgba(28,42,40,${a})`; ctx.beginPath(); ctx.ellipse(x - rx * .2, y, rx, ry, 0, 0, TAU); ctx.fill(); }
function cat(c, x, y, m = {}) {
  const A = ART.cats[c], k = catK(c), w = A.w * k, h = A.h * k, ax = (FIT[c].neck[0] - A.x0) * ART.s * k;
  const blink = m.nap || (clock * 1000 + c.charCodeAt(0) * 731) % 4300 < 140, eyes = happy[c] > clock ? 2 : blink ? 1 : 0, im = bake(c, eyes);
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
function rareTag(x, y, f) { const n = S.rare[f]; if (!n) return; x += f === 'orange' ? -44 : 44; put('star', x, y - 19, .5, .5); ctx.font = '600 16px Mitr, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a3204'; ctx.fillText(n, x, y - 17); }
function bar(x, y, p) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x - 44, y, 88, 13, 7); ctx.fill(); ctx.fillStyle = '#f0801f'; ctx.beginPath(); ctx.roundRect(x - 41, y + 3, Math.max(7, 82 * Math.min(1, p)), 7, 4); ctx.fill(); }
const hop = (t, v = 9) => calm ? {} : { up: Math.abs(Math.sin(t * v)) * 13, rot: Math.sin(t * v) * .075 };
function dusk() { const t = sim.time % 300 / 300; return Math.max(0, Math.min(1, (Math.sin((t - .32) * TAU) - .25) * 1.8)); } // a slow evening every five minutes
function draw() {
  const s = L.k * dpr, { cy, W, H } = L, D = [], add = (y, f) => D.push([y, f]), eve = dusk(), lamp = L.qy + (L.land ? 10 : 84); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bg, 0, 0); ctx.setTransform(s, 0, 0, s, 0, 0);
  if (eve > 0) { // sunset colours the scenery only; multiply keeps its detail, and everyone drawn after this stays crisp
    const q = ctx.createLinearGradient(0, 0, 0, H), z = L.hz / H; q.addColorStop(0, '#b9a8e6'); q.addColorStop(z * .8, '#ffc6a6'); q.addColorStop(Math.min(1, z + .12), '#f6d9c4'); q.addColorStop(1, '#dccbe6');
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = eve * .85; ctx.fillStyle = q; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (S.decor.lights) lights(eve, true); if (S.decor.lantern && eve > 0) for (const d of [-1, 1]) glow(W / 2 + d * 96, lamp - 114, 120, eve * .8); // light falls on the scenery, never as a haze over faces
  const talk = [];
  for (const f of FRUITS) {
    const p = L.plot[f]; if (S.lvl[f]) talk.push(() => bedCall(f));
    if (S.lvl[f]) add(p.y + 20, () => drawBed(f));
    else add(p.y, () => tag(p.x, p.y - 8, f, (p.w > 200 ? 'ปลดล็อก ' : '') + fmt(MENU[f].unlock)));
  }
  CATS.forEach((c, i) => {
    if (c === 'boss') return add(L.backY, () => { const live = sim.bell > 0, busy = sim.orderT > 0 || sim.boss.busy; if (sim.bossPet > 0) happy.boss = clock + .1; cat('boss', L.cx[2], L.backY, live ? { ...hop(clock, 13), hide: 1 } : { hide: 1, rot: Math.sin(clock * (busy ? 9 : 1.8)) * (busy ? .045 : .018), sy: 1 + Math.sin(clock * 2.2) * .008 }); });
    if (!S.lvl[c]) return; const w = sim.work[c], moving = w.path.length > 0;
    add(w.y, () => {
      const m = moving ? hop(clock + i, sim.bell > 0 ? 15 : 10) : w.st === 'make' && !calm ? { rot: Math.sin(clock * 16) * .022, sy: 1 + Math.sin(clock * 16) * .012 } : w.st === 'pick' && !calm ? { rot: Math.sin(clock * 9) * .07, up: Math.abs(Math.sin(clock * 9)) * 6 } : { sy: 1 + Math.sin(clock * 2 + i) * .01, rot: Math.sin(clock * 1.3 + i) * .012 };
      if (w.pet > 0) { happy[c] = clock + .1; if (!moving && !calm) m.up = Math.abs(Math.sin(clock * 9)) * 12; } if (w.nap > 0) { m.nap = 1; m.rot = calm ? .06 : .06 + Math.sin(clock * 1.2) * .03; m.up = -8; talk.push(() => { for (let k = 0; k < 3; k++) { const q = calm ? k / 3 : (clock * .5 + k / 3) % 1; ctx.globalAlpha = Math.min(1, (1 - q) * 2); ctx.font = `600 ${20 + q * 16}px Mitr, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#4a5fa8'; ctx.strokeText('z', w.x + 44 + q * 26, w.y - 170 - q * 50); ctx.fillStyle = '#fff'; ctx.fillText('z', w.x + 44 + q * 26, w.y - 170 - q * 50); } ctx.globalAlpha = 1; }); }
      m.hide = w.y < L.backY + 4 && w.y > L.backY - 4 && Math.abs(w.x - L.cx[i]) < 60;
      cat(c, w.x, w.y, m); const up = m.up || 0;
      if (w.st === 'serve') w.cups.forEach((q, j) => put('D' + c + (q.g.alt ? 1 : 0), w.x + (j - (w.cups.length - 1) / 2) * 27, w.y - 44 - up));
      if (w.st === 'toHome' && w.carry) put('bk' + c, w.x, w.y - 22 - up);
    });
  });
  add(cy + 70, () => {
    ctx.drawImage(cnt, W / 2 - L.cw / 2 - 40, cy - 20, cnt.w, cnt.h);
    CATS.forEach((c, i) => {
      const x = L.cx[i]; if (c === 'boss') {
        const B = sim.boss, j = B.busy && !calm ? Math.sin(clock * 60) * 1.5 : 0; put('blorange', x - L.sp * .36 + j, cy + 14); bellOnCounter(x + L.sp * .34, cy + 6);
        if (B.busy) bar(x, cy - 16, B.t / makeTime(S, 'orange')); return tag(x, cy + 24, 'orange', `${B.stock}/${basketCap(S)}`, B.stock < 1), rareTag(x, cy + 24, 'orange');
      } if (!S.lvl[c]) return tag(x, cy + 58, c, 'รอเพื่อน');
      const w = sim.work[c], on = w.st === 'make', j = on && !calm ? Math.sin(clock * 60) * 1.5 : 0; for (let n = Math.min(2, S.up.blend); n >= 0; n--) put('bl' + c, x + L.sp * .33 - n * 32 + j, cy + 14 - n % 2 * 4);
      if (on) bar(x, cy + 18, w.t / makeTime(S, c));
      tag(x, cy + 58, c, `${w.stock}/${basketCap(S)}`, w.stock < 1); rareTag(x, cy + 58, c);
    });
    if (S.decor.pots) for (const d of [-1, 1]) put('pot', W / 2 + d * (L.cw / 2 + 6), cy + 126);
  });
  const n = seatCount(S);
  L.tables.forEach(([x, y], t) => { if (t >= n) return; for (const i of [t, t + 4]) if (i < n) add(y - 6, () => put('stool', L.seat[i].x, y + 14)); add(y + 12, () => { put(S.decor.cloth ? 'table1' : 'table0', x, y + 34); const g = [sim.seats[t], sim.seats[t + 4]]; g.forEach((q, j) => { if (q && q.st === 'drink') put('D' + q.f + (q.alt ? 1 : 0), x + (j ? 26 : -26), y - 26); }); }); });
  if (S.decor.box) { const x = L.land ? W * .5 + 128 : W * .5 + 122, y = L.qy + (L.laneY - L.qy) * .78; add(y, () => put('box', x, y)); }
  if (S.decor.lantern) for (const d of [-1, 1]) add(lamp - 4, () => put('lantern', W / 2 + d * 96, lamp));
  for (const g of sim.guests) add(g.y, () => {
    const mv = g.path.length > 0, sit = g.st === 'wait' || g.st === 'drink', y = g.y - (sit ? 16 : 0), m = mv ? hop(clock + g.id, 11) : { up: g.st === 'drink' && !calm ? Math.abs(Math.sin(clock * 6)) * 4 : 0 };
    if (!sit) soft(g.x, g.y - 2, 32, 8, .2); ctx.save(); ctx.translate(g.x, y - (m.up || 0) * .8); ctx.rotate(m.rot || 0); put((g.st === 'drink' || g.st === 'leave' ? 'h' : 'g') + g.kind, 0, 6); if (g.vip) put('crown', 0, -124, .5, .5); if (g.cup && g.st !== 'drink') put(cupOf(g), 0, -10); ctx.restore();
    const at = sim.queue.indexOf(g);
    if (at >= 0 && (at === 0 || L.q[4][0] === L.q[0][0]) && g.x > 20) talk.push(() => bubble(g.x + 74, g.y - 92, 'd' + g.f + (g.alt ? 1 : 0)));
    if (!g.cup && (g.st === 'sit' || g.st === 'wait')) talk.push(() => bubble(g.x, y - 166, 'd' + g.f + (g.alt ? 1 : 0), Math.max(0, 1 - g.wait / 34)));
  });
  for (const t of sim.tips) add(t.y + 60, () => { const b = calm ? 0 : Math.abs(Math.sin(clock * 4 + t.x)) * 5; ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.beginPath(); ctx.arc(t.x, t.y - 4 - b, 27, 0, TAU); ctx.fill(); put('tip', t.x, t.y + 18 - b); });
  D.sort((a, b) => a[0] - b[0]); for (const d of D) d[1]();
  if (S.decor.lights) lights(eve);
  for (const f of talk) f();
  drawFx();
}
function bellOnCounter(x, y) { const r = sim.bell > 0 && !calm ? Math.sin(clock * 30) * .3 : 0; ctx.save(); ctx.translate(x, y - 34); ctx.rotate(r); const c = sprites.bell ||= mk(40, 40, L.k * dpr, g => { g.scale(.62, .62); bell(g); }); ctx.drawImage(c, -20, 0, 40, 40); ctx.restore(); }
function glow(x, y, r, a) { const q = ctx.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,214,120,${a * .7})`); q.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = q; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function lights(eve, halo) { // halo: only the glow, drawn behind everyone
  const { cy, cw, W } = L, x0 = W / 2 - cw / 2 - 22, x1 = W / 2 + cw / 2 + 22, y0 = cy - 196, n = 5, at = t => [x0 + (x1 - x0) * t, y0 + Math.abs(Math.sin(t * Math.PI * n)) * 30]; if (halo) { for (let i = 0; i < 20; i++) { const [x, y] = at((i + .5) / 20); glow(x, y + 9, 34 + eve * 30, .45 + eve * .4); } return; } ctx.strokeStyle = '#7d4a24'; ctx.lineCap = 'round'; ctx.lineWidth = 9; for (const x of [x0, x1]) { ctx.beginPath(); ctx.moveTo(x, y0 - 6); ctx.lineTo(x, cy + 88); ctx.stroke(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#4a3024'; ctx.beginPath(); for (let i = 0; i <= 60; i++) ctx.lineTo(...at(i / 60)); ctx.stroke();
  for (let i = 0; i < 20; i++) { const [x, y] = at((i + .5) / 20); ctx.fillStyle = '#4a3024'; ctx.fillRect(x - 3, y, 6, 6); ctx.fillStyle = '#ffe9a6'; ctx.beginPath(); ctx.ellipse(x, y + 12, 6.5, 8, 0, 0, TAU); ctx.fill(); }
}

/* ---------- floating effects ---------- */
const puff = o => { if (fx.length < 90) fx.push({ t: 0, d: 1.1, ...o }); };
function drawFx() {
  for (const f of fx) {
    const p = f.t / f.d; if (p < 0) continue; let x = f.x, y = f.y; ctx.globalAlpha = p > .75 ? Math.max(0, (1 - p) * 4) : 1;
    if (f.to) { const e = p * p * (3 - 2 * p); x += (f.to[0] - x) * e; y += (f.to[1] - y) * e - Math.sin(p * Math.PI) * (f.arc ?? 70); ctx.globalAlpha = 1; } else { x += (f.vx || 0) * f.t; y -= (f.v ?? 62) * f.t * (1 - p * .35); }
    if (f.s) put(f.s, x, y, .5, .5);
    if (f.text) { ctx.font = `600 ${f.size || 28}px Mitr, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const hw = ctx.measureText(f.text).width / 2 + 10; x = Math.max(hw, Math.min(L.W - (L.land ? 120 / L.k : 0) - hw, x)); ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = f.edge || '#8a4a06'; ctx.strokeText(f.text, x, y); ctx.fillStyle = '#fff7da'; ctx.fillText(f.text, x, y); }
    ctx.globalAlpha = 1;
  }
}
const hudAt = () => [70 / L.k, 30 / L.k], hearts = (x, y, n) => { for (let i = 0; i < n; i++) puff({ s: 'heart', x: x + (i - (n - 1) / 2) * 24, y, t: -i * .08, vx: (Math.random() - .5) * 20 }); };
function on(ev, a, b, c) {
  if (ev === 'pay') { puff({ text: '+' + fmt(b), x: a.x, y: a.y - 150, d: 1.3 }); hearts(a.x, a.y - 112, a.happy); for (let i = 0; i < 3; i++) puff({ s: 'coin', x: a.x, y: a.y - 90, to: hudAt(), d: .7, t: -.1 * i }); sfx('coin'); setTimeout(() => bump('coins'), 700); }
  else if (ev === 'tip') { puff({ text: (c ? 'ทิป ×2  +' : '+') + fmt(Math.max(1, b)), x: a.x, y: a.y - 40, size: c ? 28 : 22, edge: c ? '#b3202f' : '#8a4a06' }); puff({ s: 'coin', x: a.x, y: a.y, to: hudAt(), d: .6 }); if (c) sfx('tip'); }
  else if (ev === 'pick') { const [x, y] = spotOf(L, a.f, b.i); puff({ s: a.f, x, y, to: [a.x, a.y - 60], d: .35, arc: 40 }); }
  else if (ev === 'reap') { const [x, y] = spotOf(L, a.f, b.i); puff({ s: (c ? 'big' : '') + a.f, x, y, to: [L.cx[a.i], L.cy + (a.f === 'orange' ? 20 : 56)], d: c ? .55 : .7, arc: 50 }); if (c) { sfx('pluck'); if (b.q === 2) { puff({ s: 'star', x, y, d: 1 }); puff({ text: `${MENU[a.f].fruit}หายาก!`, x, y: y - 26, d: 1.5, edge: '#a8650a' }); sfx('tip'); } } }
  else if (ev === 'sow') { const p = L.plot[a]; for (let i = 0; i < 4; i++) puff({ s: 'sprout', x: p.x + (i - 1.5) * p.w * .2, y: p.y - 8, v: 40, d: .55, t: -i * .04 }); if (b) sfx('sow'); }
  else if (ev === 'water') { const p = L.plot[a], y = p.y - (TREES[a] ? 150 * treeK(p) : 70); for (let i = 0; i < 7; i++) puff({ s: 'drop', x: p.x + (i - 3) * p.w * .12, y, v: -110, d: .5, t: -(i * 3 % 7) * .04 }); if (b) sfx('water'); }
  else if (ev === 'vip') say('ลูกค้า VIP มาแล้ว! กดปั่นเองเพื่อเสิร์ฟผลไม้หายาก', 1);
  else if (ev === 'recipe') { sfx('level'); say(`สูตรใหม่ ${MIXES[a]}! โบนัส +${fmt(b)} และรายได้ทั้งร้าน +${MIX_BONUS * 100}%`, 1); }
  else if (ev === 'serve') { hearts(a.x, a.y - 130, 1); sfx('serve'); }
  else if (ev === 'hand') {
    puff({ text: '+' + fmt(b), x: a.x, y: a.y - 150, d: 1.3 }); for (let i = 0; i < 2 + c; i++) puff({ s: 'coin', x: a.x, y: a.y - 90, to: hudAt(), d: .7, t: -.08 * i }); setTimeout(() => bump('coins'), 700); sfx(c === 3 ? 'tip' : 'coin');
    if (sim.combo && sim.combo % HAND.fever === 0) { sfx('rush'); say(`คอมโบ ${sim.combo}! แมวทั้งร้านไวขึ้น 2 เท่า ${HAND.feverLen} วินาที`, 1); }
  }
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
  if (party) return;
  if (!AC || !S.sfx || document.hidden) return; const t = AC.currentTime; if (t - (lastS[n] || -1) < (n === 'pluck' ? .035 : .07)) return; lastS[n] = t;
  if (n === 'coin') { note(988, t, .09, 'triangle', .13); note(1319, t + .07, .22, 'triangle', .13); } else if (n === 'tip') [1047, 1319, 1568].forEach((f, i) => note(f, t + i * .05, .2, 'triangle', .15)); else if (n === 'pop') note(380, t, .11, 'sine', .28, out, 820); else if (n === 'pluck') { const f = 392 * 2 ** ([0, 2, 4, 7, 9][stroke ? stroke.n % 5 : 0] / 12 + (stroke ? Math.min(2, stroke.n / 5 | 0) : 0)); note(f, t, .13, 'triangle', .2, out, f * 1.5); } else if (n === 'sow') note(190, t, .16, 'sine', .3, out, 95); else if (n === 'water') for (let i = 0; i < 5; i++) note(900 + Math.random() * 700, t + i * .045, .09, 'sine', .08, out, 1900); else if (n === 'serve') note(660, t, .14, 'sine', .14, out, 880); else if (n === 'ding') note(1760, t, .3, 'sine', .07);
  else if (n === 'blend') note(95, t, .5, 'sawtooth', .025, out, 150); else if (n === 'purr') { note(540, t, .16, 'sine', .16, out, 820); note(820, t + .14, .26, 'sine', .14, out, 500); } else if (n === 'bell') for (let i = 0; i < 4; i++) { note(1568, t + i * .13, .5, 'sine', .15); note(3951, t + i * .13, .2, 'sine', .04); }
  else if (n === 'rush') [523, 659, 784, 1047].forEach((f, i) => note(f, t + i * .09, .2, 'triangle', .16)); else if (n === 'level' || n === 'buy') (n === 'buy' ? [659, 988] : [523, 659, 784, 1047, 1319]).forEach((f, i) => note(f, t + i * .08, .28, 'triangle', .15)); else if (n === 'no') note(220, t, .12, 'sine', .14, out, 170);
}
const CH4 = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 262, 349, 440], [196, 294, 349, 494]];
function tune() { // slow music-box loop, chords with a wandering melody
  if (!AC || AC.state !== 'running') return; if (!S.music || document.hidden || party) { nextN = AC.currentTime + .1; return; } if (nextN < AC.currentTime) nextN = AC.currentTime + .05;
  while (nextN < AC.currentTime + .5) { const c = CH4[(step >> 3) % 4], i = step % 8; if (i === 0) note(c[0] / 2, nextN, 2.2, 'triangle', .3, mus); if (i % 2 === 0) note(c[[0, 2, 1, 3][i / 2]], nextN, 1, 'sine', .22, mus); if (Math.random() < .42) note(c[Math.random() * 4 | 0] * 2, nextN, .9, 'sine', .26, mus); nextN += .3; step++; }
}

/* ---------- dance show: eight beats per move, six moves, everything timed off one beat clock ---------- */
const BEAT = .5, BEATS = 48, CROWD = 24; // 120 bpm, 24 seconds, taps for a full cheer meter
let party = null, noiseBuf;
function stageLayout() {
  const w = innerWidth, h = innerHeight, k = Math.min(w / 700, h / 900), W = w / k, H = h / k, u = Math.min(W / 700, 1.12), T = { k, W, H, u };
  T.fy = H * (W > H ? .6 : .58); T.top = W > H ? 78 : Math.max(120, T.fy - 620); T.rx = Math.min(W * .37, 430); T.ry = 62 * u; T.size = 285 * u;
  const s = k * dpr; T.bg = mk(W, H, s, g => stageArt(g, T)); T.ball = mk(100 * u, 100 * u, s, g => { g.scale(u, u); discoBall(g); });
  const n = Math.max(6, Math.round(W / 112)); T.crowd = Array.from({ length: n * 2 }, (_, i) => ({ x: (i % n + .5 + (i >= n ? .5 : 0)) * W / n, y: Math.min(H - (i < n ? 150 : 40) * Math.min(1, u) + 20, T.fy + (i < n ? 325 : 445) * u), k: (i * 5 + 2) % 7 })); T.backs = GUESTS.map((_, i) => mk(150, 173, s, g => { g.scale(1.15, 1.15); guest(g, i, 2); }));
  T.cats = {}; for (const c of CATS) { const d = dancer(c, S.wear[c]), z = T.size / 660 * (c === 'boss' ? 1.1 : 1), q = z * s; T.cats[c] = { z, ax: d.ax * z, ny: d.ny * z, w: d.w * z, h: d.h * z, body: shrink(d.body, d.w * q, d.h * q), heads: d.heads.map(e => shrink(e, d.w * q, d.h * q)) }; }
  return T;
}
function startShow() {
  if (party) return; const left = showWait(S); if (left > 0) { sfx('no'); return say(`แมว ๆ ขอพักก่อน อีก ${Math.ceil(left)} วินาที`); }
  closeBench(); if (open) show(open); party = { t: -1, cheer: 0, taps: 0, step: 0, bits: [], joy: 0, T: stageLayout() }; S.showAt = Date.now(); save(true);
  $('party').hidden = false; document.body.classList.add('party'); $('cheerB').style.width = '0'; $('cheer').focus({ preventScroll: true });
}
function cheer(x, y) {
  const p = party; if (!p) return; p.taps++; p.cheer = Math.min(1, p.taps / CROWD); p.joy = p.t + .8; $('cheerB').style.width = p.cheer * 100 + '%'; const { W, H } = p.T;
  for (let i = 0; i < 3; i++) p.bits.push({ x: x ?? W * (.2 + Math.random() * .6), y: y ?? H - 190, vx: (Math.random() - .5) * 160, vy: -320 - Math.random() * 220, g: 260, t: 0, d: 1.5, s: ['heart', 'coin', 'heart'][i] });
  if (AC && S.sfx) clap(AC.currentTime, .16);
}
function endShow() {
  const p = party; if (!p) return; const part = Math.max(0, Math.min(1, p.t / (BEATS * BEAT))), v = Math.round(showPay(S, p.cheer) * part), h = Math.round((8 + 12 * p.cheer) * part);
  party = null; $('party').hidden = true; document.body.classList.remove('party'); sim.earn(v); S.hearts += h; if (part > .5) { sim.rush = RUSH_LEN; } save(true); hud(); sfx('level'); $('dance').focus({ preventScroll: true });
  modal(`<canvas class="cast" id="cast"></canvas><h2>${p.cheer >= 1 ? 'คนดูกรี๊ดสนั่น!' : 'โชว์จบแล้ว!'}</h2><p>คนดูเชียร์ ${p.taps} ครั้ง ได้หัวใจ ${h} ดวง${part > .5 ? '<br>ลูกค้ากำลังแห่มาที่ร้านต่อเลย' : ''}</p><div class="sum"><img src="${coinURL()}" alt="">${fmt(v)}</div><button class="buy wide" type="button" data-close>กลับไปที่ร้าน</button>`, CATS);
}
// One cat's pose at beat b. i = place in line, so moves can ripple across the stage.
function pose(b, i) {
  const m = { a: i, x: 0, up: 0, rot: 0, skew: 0, sx: 1, sy: 1, head: 0, joy: 0 }; if (b < 0) return { ...m, sy: 1 + Math.sin(b * 4 + i) * .01 };
  const ph = Math.min(5, Math.floor(b / 8)), q = b % 8, s = Math.sin(Math.PI * b), land = Math.abs(s), amp = calm ? .35 : 1, side = i % 2 ? -1 : 1, ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  m.up = land * 12; m.sy = .965 + land * .05; m.sx = 1.025 - land * .035;
  if (ph === 0) { m.skew = s * .1; m.head = -s * .17; }                                                               // groove on the spot
  if (ph === 1) { m.x = Math.sin(Math.PI * b / 2) * 46; m.up = land * 26; m.rot = Math.cos(Math.PI * b / 2) * .07; m.head = -m.rot * 1.8; } // side steps
  if (ph === 2) { const j = ((q - i * .5) % 4 + 4) % 4, on = q >= i * .5; if (on && j < 1) { m.up = Math.sin(Math.PI * j) * 120; m.sy = 1.05; m.sx = .97; m.joy = 1; } m.head = s * .1; } // wave of jumps
  if (ph === 3) { const j = (q % 4) - i * .22, t = ease(j / 1.6); if (t > 0 && t < 1) { const c = Math.cos(t * TAU); m.sx = Math.sign(c || 1) * Math.max(.14, Math.abs(c)); m.up = Math.sin(Math.PI * t) * 46; } else { m.skew = s * .09 * side; m.head = -s * .15 * side; } } // spins
  if (ph === 4) { m.a = i + 5 * ease(q / 8); m.up = land * 24; m.rot = s * .05; m.head = -s * .1; m.joy = q > 6; }     // everyone circles the stage
  if (ph === 5) { if (q < 6) { const j = q % 2; m.up = Math.sin(Math.PI * Math.min(1, j / 1.2)) * 130 * (j < 1.2); m.rot = (Math.floor(q / 2) % 2 ? 1 : -1) * .1 * Math.sin(Math.PI * Math.min(1, j / 1.2)); m.head = m.rot; } else { const t = ease(q - 6); m.up = 0; m.sy = 1 + .05 * t; m.sx = 1; m.rot = -.06 * side * t; m.head = .16 * side * t; } m.joy = 1; } // finale and pose
  for (const k of ['x', 'up', 'rot', 'skew', 'head']) m[k] *= amp; if (calm) m.sx = 1; return m;
}
const LINE = { boss: 0, melon: 1, straw: 2, mango: 3, pine: 4 }; // places around the ellipse, boss in front
function drawShow() {
  const p = party, T = p.T, { W, H, u, fy, k } = T, s = k * dpr, b = p.t / BEAT, beat = b < 0 ? 0 : 1 - b % 1; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(T.bg, 0, 0, cv.width, cv.height); ctx.setTransform(s, 0, 0, s, 0, 0);
  // mirror ball and drifting light spots
  const by = T.top + 130 * u + (T.fy - T.top > 560 ? 40 : 0); ctx.strokeStyle = '#d8c8a0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2, T.top + 40 * u); ctx.lineTo(W / 2, by - 48 * u); ctx.stroke(); ctx.drawImage(T.ball, W / 2 - 50 * u, by - 50 * u, 100 * u, 100 * u);
  for (let i = 0; i < 22; i++) { const a = i * 2.4 + p.t * (calm ? .1 : .5), r = .3 + (i * 37 % 60) / 100, x = W / 2 + Math.cos(a) * r * (T.r - T.l) * .5, y = by + 60 * u + (i * 53 % 100) / 100 * (T.back - by - 40 * u); ctx.fillStyle = ['rgba(255,236,170,.4)', 'rgba(255,170,190,.36)', 'rgba(150,230,220,.36)'][i % 3]; ctx.beginPath(); ctx.ellipse(x, y, 11 * u, 8 * u, 0, 0, TAU); ctx.fill(); }
  // chasing bulbs around the sign
  const [sx, sy, sw, sh] = T.sign, n = 34; for (let i = 0; i < n; i++) { const d = i / n * 2 * (sw + sh), [x, y] = d < sw ? [sx + d, sy] : d < sw + sh ? [sx + sw, sy + d - sw] : d < 2 * sw + sh ? [sx + sw - (d - sw - sh), sy + sh] : [sx, sy + sh - (d - 2 * sw - sh)], on = (i + Math.floor(Math.max(0, b))) % 2; ctx.fillStyle = on ? '#fff3b8' : '#d98a2a'; ctx.beginPath(); ctx.arc(x, y, (on ? 6.5 : 5) * u, 0, TAU); ctx.fill(); }
  const L5 = CATS.map(c => { const i = LINE[c], m = pose(b, i), a = TAU / 4 + m.a * TAU / 5, d = Math.sin(a); return { c, m, x: W / 2 + Math.cos(a) * T.rx + m.x * u, y: fy + 40 * u + d * T.ry, z: .93 + d * .1 }; }).sort((a, b) => a.y - b.y);
  // spotlights sit behind the dancers so faces stay clear
  [['255,226,140', -.75, 0], ['255,150,175', .8, 2], ['140,228,220', .05, 4]].forEach(([c, x, o]) => { const X = W / 2 + x * (T.r - T.l) * .4, tx = W / 2 + Math.sin(p.t * (calm ? .2 : .9) + o) * T.rx * .8, q = ctx.createLinearGradient(0, T.top, 0, T.front); q.addColorStop(0, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},.1)`); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(X - 8, T.top + 50 * u); ctx.lineTo(X + 8, T.top + 50 * u); ctx.lineTo(tx + 105 * u, fy + 60 * u); ctx.lineTo(tx - 105 * u, fy + 60 * u); ctx.fill(); ctx.fillStyle = `rgba(${c},.28)`; ctx.beginPath(); ctx.ellipse(tx, fy + 60 * u, 118 * u, 30 * u, 0, 0, TAU); ctx.fill(); });
  for (const { c, m, x, y, z } of L5) {
    const d = T.cats[c], up = m.up * u, f = 1 - Math.min(.45, up / 260); soft(x, y, 74 * u * z * f, 15 * u * z * f, .3); ctx.save(); ctx.translate(x, y - up); ctx.transform(1, 0, m.skew, 1, 0, 0); ctx.rotate(m.rot); ctx.scale(m.sx * z, m.sy * z); ctx.translate(-d.ax, -d.h + 6);
    ctx.drawImage(d.body, 0, 0, d.w, d.h); ctx.translate(d.ax, d.ny); ctx.rotate(m.head); ctx.translate(-d.ax, -d.ny + Math.abs(m.head) * -8); ctx.drawImage(d.heads[m.joy || p.joy > p.t ? 1 : 0], 0, 0, d.w, d.h); ctx.restore();
  }
  T.crowd.forEach((g, i) => { const h = b < 0 || calm ? 0 : Math.abs(Math.sin(Math.PI * (b + i % 2 * .5))) * (10 + 16 * p.cheer), im = T.backs[g.k], w = 118, y = g.y - h, a = Math.sin(Math.PI * b / 2 + i) * .35; ctx.save(); ctx.translate(g.x + 34, y - 62); ctx.rotate(a); ctx.fillStyle = ['#ffe27a', '#ff9fc0', '#8ff0e0'][i % 3]; ctx.beginPath(); ctx.roundRect(-4, -58, 8, 50, 4); ctx.fill(); ctx.restore(); ctx.drawImage(im, g.x - w / 2, y - w * 1.09, w, w * 1.153); });
  for (const f of p.bits) { ctx.globalAlpha = Math.min(1, (f.d - f.t) * 2); if (f.s) put(f.s, f.x, f.y, .5, .5); else { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.t * f.r); ctx.fillStyle = f.c; ctx.fillRect(-6, -3.5 * Math.cos(f.t * 7), 12, 7 * Math.cos(f.t * 7)); ctx.restore(); } } ctx.globalAlpha = 1;
  if (b < 0) { ctx.font = `600 ${64 * u}px Mitr, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.strokeStyle = '#8a1424'; const y = by; ctx.strokeText('พร้อมนะ!', W / 2, y); ctx.fillStyle = '#fff7da'; ctx.fillText('พร้อมนะ!', W / 2, y); }
}
function stepShow(dt) {
  const p = party, T = p.T, a = Math.floor(p.t / BEAT); p.t += dt; const b = Math.floor(p.t / BEAT);
  if (!calm && b !== a && b >= 0 && (b % 8 === 0 || b >= 40)) for (let i = 0; i < 16; i++) p.bits.push({ x: Math.random() * T.W, y: T.top + 40, vx: (Math.random() - .5) * 120, vy: 60 + Math.random() * 120, g: 60, t: 0, d: 2.6, r: (Math.random() - .5) * 9, c: ['#ffd04a', '#ff8fa8', '#5cc9b8', '#f0801f', '#fff6e0'][i % 5] });
  for (const f of p.bits) { f.t += dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; } p.bits = p.bits.filter(f => f.t < f.d).slice(-160); band(); if (p.t > BEATS * BEAT + 1) endShow();
}
function clap(t, v, hi = 1500) { if (!noiseBuf) { noiseBuf = AC.createBuffer(1, AC.sampleRate * .2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const n = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hi; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .13); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + .15); }
const PROG = [[349, 440, 523, 87], [392, 494, 587, 98], [330, 392, 494, 82], [440, 523, 659, 110]]; // F G Em Am, bass last
const TUNE8 = [880, 0, 784, 880, 0, 1047, 880, 0, 784, 0, 659, 784, 0, 587, 659, 0, 784, 0, 659, 784, 0, 988, 784, 0, 880, 0, 784, 659, 0, 784, 880, 1047];
function band() { // sixteenth-note sequencer, scheduled just ahead of the beat clock
  const p = party; if (!AC || AC.state !== 'running' || !S.music) { p.step = Math.max(p.step, Math.ceil(p.t / (BEAT / 4))); return; }
  while (p.step < BEATS * 4 && p.step * BEAT / 4 < p.t + .12) {
    const n = p.step++, t = AC.currentTime + Math.max(0, n * BEAT / 4 - p.t), c = PROG[(n >> 4) % 4], i = n % 16; if (n * BEAT / 4 < p.t - .1) continue;
    if (i % 4 === 0) note(150, t, .16, 'sine', .5, out, 46); if (i % 4 === 2) clap(t, .05, 7000); if (i % 8 === 4) clap(t, .16); if (i % 2 === 0) note(c[3] * (i % 4 ? 2 : 1), t, .2, 'triangle', .26);
    if ([3, 6, 11, 14].includes(i)) for (const f of c.slice(0, 3)) note(f, t, .16, 'triangle', .06); const m = n % 2 === 0 && n >= 32 && TUNE8[(n >> 1) % 32]; if (m) note(m, t, .24, 'square', .035);
  }
  if (p.step === BEATS * 4) { p.step++; for (const f of [349, 440, 523, 698, 1047]) note(f, AC.currentTime + Math.max(0, BEATS * BEAT - p.t), 1.2, 'triangle', .09); }
}
$('dance').onclick = () => { wake(); startShow(); }; $('skip').onclick = endShow; $('cheer').onclick = () => cheer();

/* ---------- the player's blending table: fruit, ice, hold to blend, topping ---------- */
let bench = null, frozeAt = -99, benchHum = null, benchArt = {};
const HINT = { fruit: 'เลือกผลไม้ตามที่สั่ง', fruit2: 'ใส่ผลไม้อีกอย่างที่สั่ง', any: 'เซอร์ไพรส์หน่อย! เลือกผลไม้อะไรก็ได้', any2: 'เลือกอีกอย่างมาผสมกัน', ice: 'ใส่น้ำแข็งให้ถูกปริมาณ', blend: 'กดค้างไว้ แล้วปล่อยตอนเข็มถึงโซนเขียว', top: 'แต่งหน้าแก้วแล้วเสิร์ฟเลย' };
const GRADE = ['', 'พอดื่มได้', 'อร่อย!', 'เป๊ะมาก!'];
const iceURL = n => icon('ice' + n, 64, 64, g => iceIcon(g, n)), topURL = t => icon('top' + t, 64, 64, TOP_ART[t]), fruitURL = f => icon('fr' + f, 64, 66, FRUIT_ART[f]);
function openBench() {
  if (bench || party) return; if (open) show(open); bench = { g: null, t: 0, bits: [] }; sim.handOpen = true; sim.combo = 0;
  $('bench').hidden = false; document.body.classList.add('mixing'); $('mix').setAttribute('aria-expanded', true); benchSize(); nextOrder();
}
function closeBench(lost) { // lost: the shop itself was reloaded, so there is no guest to hand back
  if (!bench) return; hum(false); if (!lost) { if (stepOf(bench)) sim.putBack(bench.o.used); sim.unclaim(); sim.handOpen = false; sim.combo = 0; }
  bench = null; $('bench').hidden = true; document.body.classList.remove('mixing'); $('mix').setAttribute('aria-expanded', false); if (!lost) save(true);
}
function nextOrder() {
  const b = bench, g = sim.claim(); hum(false); Object.assign(b, { g, t: 0, i: 0, slips: 0, level: 0, hold: false, has: {}, stars: 0, pay: 0, o: g && handOrder(S, sim.combo, g) }); benchUI();
}
const stepOf = b => b.g && b.i < b.o.steps.length ? b.o.steps[b.i] : '';
function benchUI() {
  const b = bench, st = stepOf(b); $('combo').textContent = sim.combo > 1 ? `คอมโบ ${sim.combo}  ×${comboMul(sim.combo).toFixed(1)}` : 'โต๊ะปั่นน้ำ'; $('combo').className = sim.combo > 1 ? 'hot' : '';
  if (!b.g) { $('ticket').innerHTML = ''; $('hint').textContent = 'กำลังรอลูกค้าคนต่อไป'; $('picks').innerHTML = ''; return; }
  const o = b.o, wish = n => () => o.want[n] ? [fruitURL(o.want[n]), MENU[o.want[n]].fruit + (o.kind === 'vip' ? 'หายาก' : '')] : [anyURL(), 'อะไรก็ได้'], chip = { fruit: wish(0), fruit2: wish(1), any: wish(0), any2: wish(1), ice: () => [iceURL(o.ice), ICE[o.ice]], top: () => [topURL(o.top), TOPS[o.top]] };
  $('ticket').innerHTML = o.steps.filter(s => chip[s]).map(s => { const [src, name] = chip[s](), k = o.steps.indexOf(s); return `<span class="${k < b.i ? 'ok' : k === b.i ? 'now' : ''}"><img src="${src}" alt="">${name}</span>`; }).join('');
  if (!st) { $('hint').textContent = ''; $('picks').innerHTML = `<div class="grade g${b.stars}"><b>${'★'.repeat(b.stars)}<s>${'★'.repeat(3 - b.stars)}</s></b><span>${GRADE[b.stars]}</span><em>+${fmt(b.pay)}</em><small>${gradeNote(o)}</small></div>`; return; }
  $('hint').textContent = o.kind === 'vip' && st === 'fruit' ? 'ลูกค้า VIP ขอผลไม้หายากที่คุณเก็บไว้' : HINT[st];
  const pick = (v, src, name, sub = '', off = '') => `<button type="button" data-pick="${v}" ${off}><img src="${src}" alt=""><span>${name}</span>${sub}</button>`;
  $('picks').innerHTML = FRUIT_STEP[st] ? openFruits(S).map(f => pick(f, fruitURL(f), f === 'straw' ? 'สตรอว์<br>เบอร์รี' : MENU[f].fruit, stockNote(f), o.used.some(u => u.f === f) ? 'disabled' : '')).join('') : st === 'ice' ? ICE.map((n, i) => pick(i, iceURL(i), n.replace('น้ำแข็ง', ''))).join('') : st === 'top' ? Object.keys(TOPS).map(t => pick(t, topURL(t), TOPS[t])).join('')
    : `<div id="meter" aria-hidden="true"><i class="zone" style="left:${(o.zone - o.half) * 100}%;width:${o.half * 200}%"></i><i class="gold" style="left:${(o.zone - o.half * .42) * 100}%;width:${o.half * 84}%"></i><b id="needle"></b></div><button id="blendB" type="button">กดค้างเพื่อปั่น</button>`;
}
const FRUIT_STEP = { fruit: 1, fruit2: 1, any: 1, any2: 1 }, anyURL = () => icon('any', 64, 64, g => { FRUITS.slice(0, 3).forEach((f, i) => { g.save(); g.translate([2, 28, 14][i], [4, 4, 28][i]); g.scale(.54, .54); FRUIT_ART[f](g); g.restore(); }); });
function stockNote(f) { // what this fruit will bring to the glass
  const o = bench.o, w = sim.store(f), a = o.used[0]; if (a?.f === f) return '<small>ใส่แล้ว</small>';
  if (stepOf(bench) === 'any2' && !S.mix[mixKey(a.f, f)]) return '<small class="new">สูตรใหม่!</small>'; if (o.kind === 'vip' && f === o.want[0]) return `<small class="new">หายาก ${S.rare[f]}</small>`;
  return w.juicy ? `<small class="juicy">ฉ่ำ ${w.juicy}</small>` : w.stock ? `<small>มี ${w.stock}</small>` : '<small class="cold">แช่แข็ง</small>';
}
const gradeNote = o => { const q = quality(o), k = o.want.length > 1 && mixKey(...o.want); return [k && MIXES[k], o.kind === 'vip' ? `ผลหายาก ×${WORTH[2]}` : q > 1 ? `ผลฉ่ำ ×${+q.toFixed(2)}` : q < 1 ? `แช่แข็ง ×${+q.toFixed(2)}` : ''].filter(Boolean).join(' · '); };
function pickOne(v, el) {
  const b = bench, st = stepOf(b), o = b.o; if (!st || st === 'blend') return;
  if (FRUIT_STEP[st]) { // the two fruits of a mix can go in either way round
    if (o.used.some(u => u.f === v)) return; if (o.kind === 'free') { o.want.push(v); b.g.f = o.want[0]; b.g.alt = false; } else if (st === 'fruit' && v === o.want[1]) o.want.reverse();
    if (v === o.want[o.used.length]) { const q = sim.useBest(v, o.kind); o.used.push({ f: v, q }); if (q < 0 && clock > frozeAt + 60) { frozeAt = clock; say(`${MENU[v].fruit}หมด ใช้แช่แข็งไปก่อน เก็บสดในสวนได้ราคาดีกว่า`); } }
  }
  const want = FRUIT_STEP[st] ? o.want[st.endsWith('2') ? 1 : 0] : st === 'ice' ? String(b.o.ice) : b.o.top;
  if (v !== want) { b.slips++; b.sad = b.t + .7; sfx('no'); el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); $('hint').textContent = 'ยังไม่ใช่อันนี้ ดูใบสั่งอีกที'; return; }
  b.has[FRUIT_STEP[st] ? st.endsWith('2') ? 'fruit2' : 'fruit' : st] = b.t; sfx('pop'); b.i++; if (stepOf(b)) benchUI(); else finish();
}
function hold(on) {
  const b = bench; if (!b || stepOf(b) !== 'blend' || b.hold === on) return; b.hold = on; $('blendB')?.classList.toggle('on', on); hum(on);
  if (on) return; if (b.level < .08) { b.level = 0; needle(); return; } // a slip of the finger, not a pour
  b.mix = b.level; b.i++; sfx('ding'); if (stepOf(b)) benchUI(); else finish();
}
const needle = () => { const n = $('needle'); if (n) n.style.left = bench.level * 100 + '%'; };
function finish() {
  const b = bench; b.stars = handStars(b.o, b.mix, b.slips); b.doneAt = b.t; b.kind = b.g.kind; b.pay = sim.handServe(b.stars, b.o); b.i = b.o.steps.length; benchUI(); hud();
  const [n, s] = [[0, 0], [4, 'coin'], [8, 'coin'], [16, 'heart']][b.stars]; for (let i = 0; i < n; i++) b.bits.push({ s: i % 3 ? 'coin' : s, x: 400, y: 120, vx: (Math.random() - .5) * 330, vy: -140 - Math.random() * 210, t: 0 });
}
function hum(on) { // blender motor; the pitch climbs with the needle so it can be played by ear
  if (benchHum) { const { g, n } = benchHum, t = AC.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .03); for (const o of n) o.stop(t + .2); benchHum = null; }
  if (!on || !AC || !S.sfx) return; const t = AC.currentTime, g = AC.createGain(), f = AC.createBiquadFilter(), left = bench.o.time * (1 - bench.level); f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .05); f.connect(g).connect(out);
  benchHum = { g, n: [1, 1.5].map(k => { const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(90 * k, t); o.frequency.linearRampToValueAtTime(260 * k, t + left); o.connect(f); o.start(t); return o; }) };
}
function stepBench(dt) {
  const b = bench; b.t += dt; for (const f of b.bits) { f.t += dt; f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt; } b.bits = b.bits.filter(f => f.t < 1.4);
  if (!b.g) { if (b.t > .4) nextOrder(); return; }
  if (FRUIT_STEP[stepOf(b)]) { const k = openFruits(S).map(stockNote).join(); if (b.seen !== k) { b.seen = k; $('picks').querySelectorAll('[data-pick]').forEach(e => { e.querySelector('small').outerHTML = stockNote(e.dataset.pick); }); } } // picking in the garden shows up here at once
  if (b.hold) { b.level = Math.min(1, b.level + dt / b.o.time); needle(); if (b.level >= 1) hold(false); }
  if (!stepOf(b) && b.t - b.doneAt > (b.stars === 3 ? 1.15 : .95)) nextOrder();
}
function benchSize() { // logical scene: 560 x 270, always fully visible
  const c = $('benchC'), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const k = Math.min(w / 540, h / 262), W = w / k, H = h / k, s = k * dpr, A = benchArt = { k, W, H, s, cups: {}, bg: mk(W, H, s, g => benchBack(g, W, H)) }; rand = rng(5);
  A.base = mk(160, 250, s, bigBase); A.glass = mk(160, 250, s, bigGlass); A.fruit = Object.fromEntries(FRUITS.map(f => [f, mk(64, 66, s, FRUIT_ART[f])])); A.guest = GUESTS.map((_, i) => [0, 1].map(m => mk(182, 210, s, g => { g.scale(1.4, 1.4); guest(g, i, m); })));
  A.cat = [0, 2].map(e => { const d = dressed('boss', S.wear.boss, e), z = 262 / d.height, im = shrink(d, d.width * z * s, 262 * s); im.lw = d.width * z; return im; });
}
function drawBench() {
  const b = bench, A = benchArt; if (!A.k) return; const x = $('benchC').getContext('2d'), { W, H, s } = A, st = stepOf(b), tb = H - 62, o0 = (W - 540) / 2, done = b.g && !st, joy = done && b.stars > 1, wob = b.hold && !calm ? Math.sin(b.t * 70) * 2 : 0;
  x.setTransform(s, 0, 0, s, 0, 0); x.imageSmoothingQuality = 'high'; const im = (c, l, t, w = c.w, h = c.h) => x.drawImage(c, l, t, w, h); im(A.bg, 0, 0, W, H);
  x.save(); x.beginPath(); x.rect(0, 0, W, tb + 4); x.clip();
  const up = joy && !calm ? Math.abs(Math.sin(b.t * 9)) * 12 : 0, C = A.cat[joy ? 1 : 0]; im(C, o0 + 462 - C.lw / 2, tb - 196 - up + (calm ? 0 : Math.sin(b.t * 2) * 1.5), C.lw, 262);
  if (b.g) { const p = Math.min(1, b.t / .3), out = done ? Math.max(0, b.t - b.doneAt - .75) * 900 : 0, gy = tb - 158 - (joy && !calm ? Math.abs(Math.sin(b.t * 9 + 1)) * 14 : 0); im(A.guest[b.g.kind][joy ? 1 : 0], o0 + 8 - (1 - p * (2 - p)) * 230 - out + (b.sad > b.t && !calm ? Math.sin(b.t * 45) * 5 : 0), gy); }
  if (b.g && b.g.vip && !done) im(sprites.crown, o0 + 70, tb - 176, 58, 50);
  x.restore();
  if (b.g && !done) { const left = Math.max(0, 1 - b.g.wait / HAND.patience); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(o0 + 44, 12, 112, 18, 9); x.fill(); x.fillStyle = left > .5 ? '#4f9f45' : left > .2 ? '#f0a01f' : '#e2574e'; x.beginPath(); x.roundRect(o0 + 47, 15, Math.max(12, 106 * left), 12, 6); x.fill(); }
  // blender: chunks and ice drop in, then melt into juice as the needle climbs
  const bx = o0 + 196 + wob, by = H - 256; im(A.base, bx, by);
  if (b.g && b.has.fruit !== undefined) {
    const f = b.o.want[0], f2 = b.has.fruit2 !== undefined && b.o.want[1], lv = done || st === 'top' ? 1 : Math.min(1, b.level * 1.6), pour = done ? Math.max(0, 1 - (b.t - b.doneAt) * 4) : 1; x.save(); x.translate(bx, by); x.clip(P(JAR));
    if (lv > 0) { const y = 160 - (34 + 62 * lv) * pour, w = b.hold && !calm ? 9 : 2; x.fillStyle = f2 ? mix(PULP[f], PULP[f2], .5) : PULP[f]; x.beginPath(); x.moveTo(0, 170); for (let i = 0; i <= 16; i++) x.lineTo(i * 10, y + Math.sin(i * .8 + b.t * 16) * w - (b.hold && !calm ? Math.cos((i - 8) / 8 * 1.5) * -14 : 0)); x.lineTo(160, 170); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(46 + (i * 29 + b.t * (b.hold ? 160 : 8)) % 70, y + 16 + i * 9 % 44, 3 + i % 3, 0, TAU); x.fill(); } }
    if (lv < 1) { x.globalAlpha = 1 - lv; const fall = (t, i) => Math.min(0, -170 + Math.max(0, t - i * .06) * 900); [[36, 100], [74, 104], [54, 66]].forEach(([l, t], i) => im(A.fruit[i && f2 ? f2 : f], l + (b.hold ? Math.sin(b.t * 40 + i * 2) * 7 : 0), t + fall(b.t - (i && f2 ? b.has.fruit2 : b.has.fruit), i), 50, 52)); if (b.has.ice !== undefined && b.o.ice) { x.save(); x.translate(0, fall(b.t - b.has.ice, 0)); cubes(x, 62, 88, b.o.ice, 15); x.restore(); } x.globalAlpha = 1; }
    x.restore();
  }
  im(A.glass, bx, by);
  if (b.g && (st === 'top' || done)) { // the finished glass
    const key = b.o.want.join('+') + (b.o.ice || 0) + (done ? b.o.top || '' : ''), c = A.cups[key] ||= (rand = rng(12), mk(64, 92, s * 1.75, g => handCup(g, b.o.want[0], b.o.ice || 0, done ? b.o.top : '', b.o.want[1]))), q = done ? b.t - b.doneAt : 0, go = Math.max(0, q - .45) * 2.6, e = Math.min(1, go), pop = done && !calm ? 1 + Math.max(0, .22 - q) * .9 : 1, X = o0 + 372 - e * 268, Y = H - 20 - Math.sin(e * Math.PI) * 60;
    if (go < 1.4) im(c, X - 56 * pop, Y - 161 * pop, 112 * pop, 161 * pop);
  }
  if (done) { x.font = '600 46px Mitr, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 11; x.lineJoin = 'round'; x.strokeStyle = b.stars === 3 ? '#a11a2b' : b.stars === 2 ? '#2a6127' : '#7a5a45'; const y = 52 - (calm ? 0 : Math.max(0, .2 - (b.t - b.doneAt)) * 90); x.strokeText(GRADE[b.stars], W / 2, y); x.fillStyle = '#fff7da'; x.fillText(GRADE[b.stars], W / 2, y); }
  for (const f of b.bits) { x.globalAlpha = Math.min(1, (1.4 - f.t) * 2); const c = sprites[f.s]; x.drawImage(c, o0 + f.x - 16, f.y - 16, 32, 32 * c.h / c.w); } x.globalAlpha = 1;
}
$('mix').onclick = () => { wake(); if (bench) closeBench(); else openBench(); }; $('benchX').onclick = () => closeBench(); $('book').onclick = () => { wake(); hold(false); recipes(); };
$('picks').addEventListener('click', e => { const p = e.target.closest('[data-pick]'); wake(); if (p && bench) pickOne(p.dataset.pick, p); });
$('picks').addEventListener('pointerdown', e => { if (e.target.id !== 'blendB') return; e.preventDefault(); wake(); try { e.target.setPointerCapture(e.pointerId); } catch {} hold(true); });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => hold(false)); $('picks').addEventListener('contextmenu', e => e.preventDefault());
// keyboard: 1-5 pick, hold space to blend
addEventListener('keydown', e => { if (!bench || $('modal').open) return; if (e.key === 'Escape') return closeBench(); if (e.key === ' ' && stepOf(bench) === 'blend') { e.preventDefault(); if (!e.repeat) { wake(); hold(true); } return; } const p = !e.repeat && $('picks').querySelectorAll('[data-pick]')[e.key - 1]; if (p) { wake(); pickOne(p.dataset.pick, p); } });
addEventListener('keyup', e => { if (e.key === ' ') hold(false); }); addEventListener('blur', () => hold(false));

/* ---------- interface ---------- */
const icons = {}, icon = (k, w, h, fn, s = 2) => icons[k] ||= (rand = rng(9), mk(w, h, s, fn).toDataURL());
const drinkIcon = (f, a) => icon('d' + f + a, 64, 86, DRINK_ART[f + a]);
function upIcon(k) {
  if (k === 'hand') return icon('mix', 64, 64, mixIcon); if (k === 'helper') return icon('can', 64, 64, helperIcon);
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
    $('extra').innerHTML = ''; const w = S.wear[who] || {}, nm = Object.fromEntries(CATS.map(c => [c, MENU[c === 'boss' ? 'orange' : c].cat]));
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
function show(v) { if (v && open !== v) closeBench(); open = open === v ? '' : v; $('panel').hidden = !open; for (const b of document.querySelectorAll('[data-open]')) { b.classList.toggle('on', b.dataset.open === open); b.setAttribute('aria-expanded', b.dataset.open === open); } if (open) { $('list').scrollTop = 0; render(); $('list').scrollTop = 0; } }
function afford() { for (const b of $('panel').querySelectorAll('[data-cost]')) b.classList.toggle('no', +b.dataset.cost > S.coins); }
function hud() {
  $('coinN').textContent = fmt(S.coins); $('rateN').textContent = '~' + fmt(income(S) * 60) + '/นาที'; const c = cafeLevel(S.hearts); $('lvN').textContent = 'ร้านระดับ ' + c.n; $('lvB').style.width = c.have / c.need * 100 + '%';
  const g = goalAt(S), G = $('goal'); { const [a, b] = g.p(S), done = a >= b; G.classList.toggle('done', done); $('goalT').textContent = done ? 'สำเร็จ! แตะรับรางวัล' : g.t; $('goalB').style.width = Math.min(1, a / b) * 100 + '%'; $('goalN').textContent = done ? '+' + fmt(g.r) : `${fmt(Math.min(a, b))}/${fmt(b)}`; }
  const B = $('bell'), live = sim.bell > 0, cd = sim.bellCd > 0; B.className = live ? 'live' : cd ? 'cool' : 'ready'; $('bellT').textContent = live ? `×2 ${Math.ceil(sim.bell)} วิ` : cd ? `${Math.ceil(sim.bellCd)} วิ` : 'เร่งสปีด';
  $('mix').classList.toggle('call', !bench && S.hand < 3);
  const wait = Math.ceil(showWait(S)); $('dance').className = wait ? 'cool' : 'ready'; $('danceT').textContent = wait ? `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}` : 'โชว์เต้น';
  const can = FRUITS.some(f => menuCost(S, f) <= S.coins) || Object.keys(UPS).some(k => S.up[k] < UPS[k].max && upCost(S, k) <= S.coins); document.querySelector('[data-open=shop]').classList.toggle('dot', can); document.querySelector('[data-open=gift]').classList.toggle('dot', S.daily.day !== day()); if (open) afford();
}
const spend = c => { if (c > S.coins) { sfx('no'); say(`ขาดอีก ${fmt(Math.ceil(c - S.coins))} เหรียญ`); return false; } S.coins -= c; sfx('buy'); return true; };
const ACT = {
  bulk(n) { bulk = n === 'max' ? n : +n; }, who(c) { who = c; },
  menu(f) { const { n, c } = menuBulk(S, f, bulk), a = S.lvl[f]; if (!spend(c)) return; S.lvl[f] += n; const m = MILES.find(q => a < q && S.lvl[f] >= q); sim.pet(f === 'orange' ? 'boss' : f); if (m) say(`${MENU[f].fruit} Lv.${m} ราคาคูณ 2${m === ALT_LEVEL && MENU[f].drinks[1] ? ' เปิดเมนู' + MENU[f].drinks[1] + 'แล้ว' : ''}`, 1); },
  unlock(f) { if (!spend(MENU[f].unlock)) return; S.lvl[f] = 1; const w = sim.work[f]; w.x = L.cx[w.i]; w.y = L.backY; w.path = []; paint(); show(''); sfx('level'); sim.pet(f); modal(`<canvas class="cast" id="cast"></canvas><h2>${MENU[f].cat} เข้าทีมแล้ว!</h2><p>${MENU[f].drinks[0]}พร้อมเสิร์ฟ<br>${MENU[f].perk}</p><button class="buy wide" type="button" data-close>เริ่มงานกันเลย</button>`, [f]); },
  up(k) { if (S.up[k] < UPS[k].max && spend(upCost(S, k))) S.up[k]++; },
  wear(id) { const v = WEAR[id]; if (!S.own[id]) { if (v.gift) return say('รับได้จากของขวัญวันที่ 7'); if (!spend(v.cost)) return; S.own[id] = 1; } const w = S.wear[who] ||= {}; if (w[v.slot] === id) delete w[v.slot]; else { w[v.slot] = id; sim.pet(who); } },
  decor(k) { if (!(k in S.decor)) { if (!spend(DECOR[k].cost)) return; S.decor[k] = 1; say(`วาง${DECOR[k].name}แล้ว`, 1); } else S.decor[k] = S.decor[k] ? 0 : 1; paint(); },
  daily() { if (S.daily.day === day()) return; const n = streak(), v = giftOf(n); S.daily = { day: day(), n }; sim.earn(v); if (n === 7) S.own.s_rain = 1; sfx('level'); say(`ได้ ${fmt(v)} เหรียญ${n === 7 ? ' และผ้าพันคอสายรุ้ง' : ''}`, 1); },
};
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; wake(); const [a, v] = b.dataset.act.split(':'); ACT[a](v); if (!['bulk', 'who'].includes(a)) save(true); render(); hud(); });
$('close').onclick = () => show(open); addEventListener('keydown', e => { if (e.key === 'Escape' && !party && open && !$('modal').open) show(open); });
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => { wake(); show(b.dataset.open); };
$('bell').onclick = () => { wake(); if (!sim.ring()) sfx('no'); hud(); };
$('goal').onclick = () => { wake(); const g = goalAt(S); const [a, b] = g.p(S); if (a < b) return say(g.t, 1); sim.earn(g.r); S.goal++; sfx('level'); say(`รับรางวัล ${fmt(g.r)} เหรียญ`, 1); for (let i = 0; i < 6; i++) puff({ s: 'coin', x: L.W / 2 + (i - 3) * 30, y: 110 / L.k, to: hudAt(), d: .7, t: -i * .05 }); save(true); hud(); };
const onoff = k => `<div class="set"><span>${k === 'sfx' ? 'เสียงเอฟเฟกต์' : 'ดนตรี'}</span><button class="buy ${S[k] ? '' : 'no'}" type="button" data-tog="${k}" aria-pressed="${!!S[k]}">${S[k] ? 'เปิดอยู่' : 'ปิดอยู่'}</button></div>`;
function settings(sure) { modal(`<h2>ตั้งค่า</h2>${onoff('music')}${onoff('sfx')}<p class="note">กดปั่นเองหรือแตะลูกค้าในแถวเพื่อทำน้ำให้เอง ได้ราคาสูงสุด 3 เท่า ในสวน ลากนิ้วเก็บผลสุก แตะแปลงว่างเพื่อปลูก และรดน้ำตอนมีหยดน้ำเพื่อให้ได้ผลฉ่ำกับผลหายาก แตะแมวเพื่อลูบให้ทำงานไวขึ้น แตะทิปบนโต๊ะเพื่อรับสองเท่า และกดโชว์เต้นได้ทุก ${SHOW_CD / 60} นาที</p>${sure ? '<p>ลบความคืบหน้าทั้งหมดและเริ่มร้านใหม่ ย้อนกลับไม่ได้</p><button class="buy wide" type="button" style="background:#b3202f;box-shadow:0 4px 0 #741018" data-reset="2">ยืนยันเริ่มใหม่</button>' : '<button class="buy max wide" type="button" data-reset="1">เริ่มเกมใหม่</button>'}<button class="buy wide" type="button" data-close>กลับไปที่ร้าน</button>`); }
function recipes() {
  modal(`<h2>สมุดสูตร ${mixCount(S)}/${Object.keys(MIXES).length}</h2><p>รอลูกค้าที่ขอเซอร์ไพรส์ แล้วจับคู่ผลไม้ที่ยังไม่เคยลอง ทุกสูตรเพิ่มรายได้ทั้งร้าน ${MIX_BONUS * 100}%</p><div class="book">${Object.keys(MIXES).map(k => { const [a, b] = k.split('+'), got = S.mix[k]; return `<div class="${got ? 'got' : ''}"><img src="${icon('m' + k, 64, 86, g => cup(g, a, b))}" alt=""><span>${got ? MIXES[k] : `${MENU[a].fruit} + ${S.lvl[a] && S.lvl[b] ? '?' : 'ยังล็อกอยู่'}`}</span></div>`; }).join('')}</div><button class="buy wide" type="button" data-close>ปิดสมุด</button>`);
}
$('gear').onclick = () => { wake(); settings(); };
function modal(html, cast) {
  const m = $('modal'); $('modalB').innerHTML = html; $('modalB').scrollTop = 0; const c = $('cast'); if (c) { c.width = 680; c.height = 330; const g = c.getContext('2d'); cast.forEach((k, i) => { const d = dressed(k, S.wear[k], 2), n = cast.length, z = (n > 1 ? 250 : 320) / d.height * (k === 'boss' ? 1.12 : 1), x = 340 + (i - (n - 1) / 2) * Math.min(132, 640 / n); shadow(g, x, 318, 62, 9, .3); g.imageSmoothingQuality = 'high'; g.drawImage(d, x - (FIT[k].neck[0] - ART.cats[k].x0) * ART.s * z, 324 - d.height * z, d.width * z, d.height * z); }); }
  if (!m.open) m.showModal();
}
$('modal').addEventListener('click', e => { const t = e.target, d = t.closest('button')?.dataset; if (t === $('modal') && !$('modal').querySelector('[data-take]')) return $('modal').close(); if (!d) return; wake(); if (d.tog) { S[d.tog] = S[d.tog] ? 0 : 1; save(); settings(); } if (d.reset === '1') settings(1); if (d.reset === '2') { S = newSave(); owed = 0; start(); save(true); $('modal').close(); } if ('take' in d) claim(); if ('close' in d || 'take' in d) $('modal').close(); });
let owed = 0; // unclaimed offline coins; paid even if the dialog is dismissed with Esc
function claim() { if (!owed) return; sim.earn(owed); owed = 0; sfx('level'); bump('coins'); save(true); hud(); }
$('modal').addEventListener('close', claim);
function welcomeBack(sec) {
  if (sec < 60) return; const v = offlineCoins(S, sec); if (v < 1) return; if (sec < 300) { sim.earn(v); say(`แก๊งแมวขายได้ ${fmt(v)} เหรียญระหว่างที่คุณไม่อยู่`, 1); return; }
  if (party) endShow(); owed += v; const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); show(''); modal(`<canvas class="cast" id="cast"></canvas><h2>กลับมาแล้วเหรอ!</h2><p>ระหว่าง ${h ? h + ' ชั่วโมง ' : ''}${m} นาทีที่คุณไม่อยู่ แก๊งแมวช่วยกันขายน้ำผลไม้ได้</p><div class="sum"><img src="${coinURL()}" alt="">${fmt(owed)}</div>${sec > OFF_CAP ? `<p class="note">สะสมเต็ม ${OFF_CAP / 3600} ชั่วโมงแล้ว</p>` : ''}<button class="buy wide" type="button" data-take>เก็บเหรียญ</button>`, CATS.filter(c => c === 'boss' || S.lvl[c]));
}

/* ---------- touching the garden: one stroke can water, sow and pick across every bed ---------- */
let stroke = null; // { id, x, y, n picked, done: beds emptied by this stroke, told: already said the counter is full }
function tend(x, y, first) { // true when something in a bed answered
  for (const f of FRUITS) {
    const p = L.plot[f], b = sim.bed[f]; if (!S.lvl[f] || Math.abs(p.x - x) > p.w / 2 + 8 || y > p.y + 42 || y < p.y - (TREES[f] ? 185 * treeK(p) : 74)) continue;
    if (!b.sown) { if (!stroke.done.has(f)) { stroke.did = true; return sim.sow(f, true); } return false; }
    if (b.dry) { stroke.did = true; return sim.water(f, true); }
    if (b.p < 1) return false;
    const near = b.on.map((o, k) => { const [a, c] = spotOf(L, f, o.i); return [Math.abs(a - x) + (first ? Math.abs(c - y) * .4 : 0), o]; }).sort((a, c) => a[0] - c[0]), hit = near.filter(([d], k) => d < 36 || first && !k); // a stroke clears whatever is above or below the finger, so low sweeps reach tree fruit too
    let any = false;
    for (const [, o] of hit) if (sim.reap(f, b.on.indexOf(o), true)) { any = true; stroke.n++; } else if (!stroke.told) { stroke.told = true; say(`ลัง${MENU[f].fruit}เต็มแล้ว ปั่นขายก่อนนะ`, 1); }
    if (!b.sown) stroke.done.add(f); if (any) stroke.did = true; return any || hit.length > 0;
  }
  return false;
}
const world = e => [e.clientX / L.k, e.clientY / L.k];
cv.addEventListener('pointerdown', e => {
  wake(); if (party) return cheer(e.clientX / party.T.k, e.clientY / party.T.k); const [x, y] = world(e), near = (a, b, r) => Math.hypot(a - x, b - y) < r;
  stroke = { id: e.pointerId, x, y, n: 0, done: new Set(), told: false }; try { cv.setPointerCapture(e.pointerId); } catch {}
  const t = sim.tips.find(t => near(t.x, t.y - 4, 48)); if (t) return sim.takeTip(t, true);
  if (tend(x, y, true)) return;
  const q = sim.guests.find(g => g.st === 'queue' && Math.abs(g.x - x) < 52 && y < g.y + 8 && y > g.y - 138); if (q && !bench) return openBench();
  const hit = CATS.map((c, i) => c === 'boss' ? [c, L.cx[2], L.backY] : [c, sim.work[c].x, sim.work[c].y]).filter(([c, a, b]) => (c === 'boss' || S.lvl[c]) && Math.abs(a - x) < 58 && y < b - 10 && y > b - L.CH && !(b === L.backY && y > L.cy + 10)).sort((a, b) => b[2] - a[2])[0]; if (hit) return sim.pet(hit[0]);
  for (const f of FRUITS) { const p = L.plot[f]; if (!S.lvl[f] && Math.abs(p.x - x) < p.w / 2 && y > p.y - 70 && y < p.y + 40) { if (open !== 'shop') show('shop'); return; } }
  if (open) show(open);
});
cv.addEventListener('pointermove', e => {
  if (!stroke || stroke.id !== e.pointerId || party) return; const [x, y] = world(e), d = Math.hypot(x - stroke.x, y - stroke.y), n = Math.ceil(d / 26); if (d < 5) return;
  for (let i = 1; i <= n; i++) { const a = stroke.x + (x - stroke.x) * i / n, b = stroke.y + (y - stroke.y) * i / n; tend(a, b); const t = sim.tips.find(t => !t.done && Math.hypot(t.x - a, t.y - 4 - b) < 44); if (t) sim.takeTip(t, true); }
  stroke.x = x; stroke.y = y;
});
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { if (stroke?.id !== e.pointerId) return; if (stroke.n > 4) puff({ text: `เก็บได้ ${stroke.n} ลูก!`, x: stroke.x, y: stroke.y - 60, d: 1.2, size: 34, edge: '#2a6127' }); if (stroke.did) hud(); stroke = null; });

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
function start() { closeBench(true); sim = new Sim(S, L, on); baked = {}; fx = []; paint(); for (let i = 0; i < 3; i++) { sim.spawn(); const g = sim.guests[i]; g.x = L.q[i][0]; g.y = L.q[i][1]; g.path = []; } hud(); if (open) render(); }
let hudT = 0, saveT = 0;
function tick(dt) { clock += dt; if (party) stepShow(dt); if (bench) stepBench(dt); const held = bench?.g && $('modal').open ? bench.g.wait : -1; for (let r = dt; r > 0; r -= .05) sim.step(Math.min(r, .05)); if (held >= 0 && bench?.g) bench.g.wait = held; for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < f.d); if ((hudT += dt) > .2) { hudT = 0; hud(); } if ((saveT += dt) > 5) { saveT = 0; save(); } }
const render1 = () => { if (party) return drawShow(); draw(); if (bench) drawBench(); };
function frame(t) { const dt = Math.min(.1, (t - last) / 1000 || 0); last = t; tick(dt); render1(); requestAnimationFrame(frame); }
let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { away = Date.now(); save(true); } else if (away) { welcomeBack((Date.now() - away) / 1000); away = 0; last = performance.now(); } });
addEventListener('pagehide', () => save(true)); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); }); setInterval(tune, 200);
const pic = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function boot(hot) {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {} if (hot?.v && (!old || hot.t >= old.t)) old = hot; S = fixSave(old);
  await Promise.all(CATS.map(async c => { const [img, hat] = await Promise.all([pic(ART.cats[c].img), pic(ART.cats[c].hat)]); IMG[c] = { img, hat }; }));
  await Promise.race([document.fonts?.load('600 30px Mitr', 'Meowsom กข').catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  L = layout(); resize(); start(); $('coinIcon').src = coinURL(); $('heartIcon').src = icon('heart', 40, 40, g => heart(g, 20, 20, 16));
  const nav = { shop: shopIcon, wear: scarfIcon, decor: lampIcon, gift }; for (const k in nav) document.querySelector(`[data-open=${k}] img`).src = icon('n' + k, 64, 64, nav[k]); $('dance').querySelector('img').src = icon('show', 64, 64, showIcon); $('book').querySelector('img').src = icon('book', 40, 40, bookIcon); document.querySelector('#mix img').src = icon('mix', 64, 64, mixIcon); document.querySelector('#bell img').src = icon('bell', 64, 64, bell);
  if (old) welcomeBack((Date.now() - S.t) / 1000); requestAnimationFrame(t => { last = t; frame(t); }); link();
}
window.meowsom = { get save() { return S; }, get sim() { return sim; }, get L() { return L; }, tick: (s = 1) => { for (let i = 0; i < s * 20; i++) tick(.05); render1(); }, hud, show, paint }; // for tuning in the console
window.claude?.hot?.snapshot?.(snap);
if (window.claude?.hot?.ready) claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
