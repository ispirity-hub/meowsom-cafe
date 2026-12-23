// Meowsom Cafe: rules, economy and simulation. No drawing and no DOM here,
// so balance can be tuned (or run headless) without touching the visuals.
const FRUITS = ['orange', 'straw', 'melon', 'pine', 'mango']; // orange belongs to the boss, who never leaves the counter
const CATS = ['straw', 'melon', 'boss', 'pine', 'mango']; // left to right behind the counter

const MENU = {
  orange: { cat: 'Meowsom Bob', fruit: 'ส้ม', drinks: ['ส้มปั่นผ้าพันคอแดง'],
    perk: 'ยื่นให้ที่เคาน์เตอร์ทันที ทิปทั้งร้าน +20%', price: 5, make: 2.4, tip: .18, hearts: 1, cost: 10, unlock: 0 },
  straw: { cat: 'Meowberry', fruit: 'สตรอว์เบอร์รี', drinks: ['สตรอว์เบอร์รีสมูทตี้ฟองนุ่ม', 'สตรอว์เบอร์รีพาร์เฟต์'],
    perk: 'ทุกแปลงได้ผลฉ่ำและผลหายากง่ายขึ้น', price: 5, make: 4, tip: .12, hearts: 2, cost: 9, unlock: 0 },
  melon: { cat: 'Meowlon', fruit: 'แตงโม', drinks: ['แตงโมปั่นเกล็ดหิมะ'],
    perk: 'ปั่นไว และทุกแปลงได้ผลเพิ่มรอบละ 2 ลูก', price: 6, make: 1.9, tip: .12, hearts: 0, cost: 11, unlock: 0 },
  pine: { cat: 'Meowpine', fruit: 'สับปะรด', drinks: ['สับปะรดปั่นซ่าสดชื่น'],
    perk: 'ทุกเครื่องปั่นไวขึ้น 15% แต่ชอบแอบงีบ แตะเพื่อปลุก', price: 22, make: 4.4, tip: .6, hearts: 0, cost: 60, unlock: 320 },
  mango: { cat: 'Meowsteen', fruit: 'มังคุด', drinks: ['มังคุดปั่นนมเย็นเข้มข้น', 'ไอศกรีมมังคุด'],
    perk: 'สูตรผสมและแก้ว VIP ราคา +25%', price: 150, make: 6, tip: .24, hearts: 1, cost: 900, unlock: 22000 },
};
// Pacing: price gain and cost gain per menu level, and a multiplier on how fast station upgrades get dearer.
const TUNE = { price: 1.05, cost: 1.24, ups: 1.4 };
const ALT_LEVEL = 10;                       // second recipe unlocks at this menu level
const MILES = [10, 25, 50, 75, 100, 150];   // each one doubles the price

/* ---------- garden: sow, water, pick ----------
   A bed is bare, growing or ripe. Part-way through it gets thirsty and slows down until watered.
   Care decides quality: 0 nobody watered, 1 the helper did, 2 the player did. */
const CROP = { orange: 10, straw: 12, melon: 15, pine: 22, mango: 32 }; // seconds from sowing to ripe
const GROW = { sowWait: 6, dryAt: .35, drySlow: .55, luck: [[.08, .002], [.22, .008], [.42, .022]], pity: 70 }; // luck: chance of juicy, rare; pity: a rare one at least this often
const TIER = ['ธรรมดา', 'ฉ่ำพิเศษ', 'หายาก'], WORTH = [1, 1.25, 3], FROZEN = .7; // price by quality, and when the counter has run out
const RARE_MAX = 9;

/* ---------- two-fruit mixes, found by the player at the blending table ---------- */
const MIXES = {
  'orange+straw': 'ส้มเบอร์รีซันเซ็ต', 'orange+melon': 'ส้มแตงโมริมรั้ว', 'orange+pine': 'ส้มสับปะรดแดดจ้า', 'orange+mango': 'ส้มมังคุดหลังบ้าน',
  'straw+melon': 'เบอร์รีแตงโมสาดน้ำ', 'straw+pine': 'เบอร์รีสับปะรดทรอปิคอล', 'straw+mango': 'เบอร์รีมังคุดราชินี',
  'melon+pine': 'แตงโมสับปะรดริมหาด', 'melon+mango': 'แตงโมมังคุดเกล็ดหิมะ', 'pine+mango': 'สับปะรดมังคุดทองคำ',
};
const mixKey = (a, b) => FRUITS.indexOf(a) < FRUITS.indexOf(b) ? a + '+' + b : b + '+' + a;
const mixOpen = s => Object.keys(MIXES).filter(k => k.split('+').every(f => s.lvl[f] > 0)); // pairs the garden can make now
const MIX_PAY = .8; // of both fruits added together
const mixCount = s => Object.keys(s.mix).length, MIX_BONUS = .02;

const UPS = {
  hand:   { name: 'ฝีมือคนปั่น',       max: 10, base: 50, grow: 1.6, info: n => `น้ำที่คุณปั่นเองราคา +${n * 15}% โซนเขียวกว้างขึ้น ${n * 4}%` },
  speed:  { name: 'เครื่องปั่นแรงสูง', max: 12, base: 40, grow: 1.75, info: n => `เวลาปั่น ${Math.round(100 * .9 ** n)}% ของปกติ` },
  blend:  { name: 'เครื่องปั่นเพิ่ม',  max: 3,  base: 350, grow: 7,   info: n => `ปั่นพร้อมกันได้ ${1 + n} แก้วต่อตัว` },
  seats:  { name: 'ที่นั่งลูกค้า',     max: 6,  base: 45, grow: 2.6,  info: n => `มี ${2 + n} ที่นั่งบนลานหญ้า` },
  basket: { name: 'ตะกร้าผลไม้',      max: 8,  base: 35, grow: 2,    info: n => `เก็บผลไม้ไว้ที่เคาน์เตอร์ได้ ${10 + 2 * n} ลูกต่อชนิด` },
  walk:   { name: 'รองเท้าเหมียว',    max: 10, base: 45, grow: 1.85, info: n => `เดินเร็วขึ้น ${n * 10}%` },
  garden: { name: 'ขยายสวน',         max: 8,  base: 60, grow: 2.1,  info: n => `ได้ผลรอบละ ${5 + n} ลูก โตไวขึ้น ${n * 15}%` },
  helper: { name: 'ผู้ช่วยสวน',       max: 3,  base: 700, grow: 9,    info: n => ['ยังไม่มี คุณดูแลสวนเอง', 'ปลูกรอบใหม่ให้เองทันที', 'ปลูกและรดน้ำให้เอง', 'ปลูก รดน้ำ และเก็บให้เอง'][n] },
};

/* ---------- drinks the player makes by hand ----------
   Steps: fruit, ice, blend (hold and release inside the zone), topping. Ice and toppings join after a few drinks. */
const ICE = ['ไม่ใส่น้ำแข็ง', 'น้ำแข็งน้อย', 'น้ำแข็งปกติ', 'น้ำแข็งเยอะ'];
const TOPS = { whip: 'วิปครีม', boba: 'ไข่มุก', mint: 'ใบมินต์', cherry: 'เชอร์รี' };
const HAND = { iceAt: 3, topAt: 6, mixAt: 8, patience: 22, fever: 5, feverLen: 8, pay: [0, 1, 2, 3] }; // pay by stars, times the cats' price
const comboMul = n => 1 + Math.min(10, n) * .1; // ten in a row doubles the price
// Order kinds: plain, vip (wants a rare fruit), mix (a known pair), free (any two fruits, which is how pairs are found).
function handOrder(s, combo, g) {
  const o = { steps: ['fruit'], zone: .52 + Math.random() * .32, half: Math.max(.07, .12 - combo * .003) * (1 + .04 * s.up.hand), time: Math.max(1.25, 1.8 - combo * .03) };
  o.want = [g.f]; o.used = []; o.kind = g.vip && s.rare[g.f] > 0 ? 'vip' : 'plain';
  if (o.kind === 'plain' && s.hand >= HAND.mixAt) {
    const left = mixOpen(s).some(k => !s.mix[k]), known = Object.keys(s.mix).filter(k => k.split('+').includes(g.f)), x = Math.random();
    if (left && (!mixCount(s) || x < .22)) { o.kind = 'free'; o.want = []; o.steps = ['any', 'any2']; }
    else if (known.length && x > .65) { o.kind = 'mix'; const k = known[Math.random() * known.length | 0].split('+'); o.want.push(k[0] === g.f ? k[1] : k[0]); o.steps.push('fruit2'); }
  }
  if (s.hand >= HAND.iceAt) { o.steps.push('ice'); o.ice = Math.random() * 4 | 0; }
  o.steps.push('blend');
  if (s.hand >= HAND.topAt) { o.steps.push('top'); o.top = Object.keys(TOPS)[Math.random() * 4 | 0]; }
  return o;
}
function handStars(o, level, slips) { // gold middle of the zone 3, green 2, outside 1; each wrong pick costs one star
  const d = Math.abs(level - o.zone); return Math.max(1, (d <= o.half * .42 ? 3 : d <= o.half ? 2 : 1) - slips);
}
const quality = o => o.used.reduce((a, u) => a + (u.q < 0 ? FROZEN : WORTH[u.q]), 0) / (o.used.length || 1);
function handPay(s, g, stars, combo, left, o) {
  const base = o.want.length > 1 ? (price(s, o.want[0]) + price(s, o.want[1])) * MIX_PAY : price(s, g.f, g.alt), queen = o.kind !== 'plain' && s.lvl.mango ? 1.25 : 1;
  return base * quality(o) * queen * HAND.pay[stars] * comboMul(combo) * (1 + .15 * s.up.hand) * (1 + .3 * left);
}

const DECOR = {
  pots:    { name: 'กระถางดอกไม้',         cost: 120 },
  rug:     { name: 'พรมลายกราฟิก',         cost: 450 },
  cloth:   { name: 'ผ้าปูโต๊ะลายตาราง',     cost: 1500 },
  box:     { name: 'กล่องลังกับลูกแมว',     cost: 5000 },
  lights:  { name: 'ไฟราววอร์มไวท์',        cost: 18000 },
  lantern: { name: 'ตะเกียงสวน',           cost: 60000 },
  flags:   { name: 'ธงราวงานวัด',          cost: 200000 },
};
const DECOR_BONUS = .06;

// slot: scarf, glass, hat (helmet colour), pin (beside the ear). Bought once, wearable by all five cats.
const WEAR = {
  s_red:   { slot: 'scarf', name: 'ผ้าพันคอแดง', cost: 60 },
  s_sky:   { slot: 'scarf', name: 'ผ้าพันคอฟ้า', cost: 90 },
  s_must:  { slot: 'scarf', name: 'ผ้าพันคอมัสตาร์ด', cost: 250 },
  s_dot:   { slot: 'scarf', name: 'ผ้าพันคอลายจุด', cost: 900 },
  s_rain:  { slot: 'scarf', name: 'ผ้าพันคอสายรุ้ง', cost: 0, gift: 1 },
  g_sun:   { slot: 'glass', name: 'แว่นกันแดด', cost: 400 },
  g_round: { slot: 'glass', name: 'แว่นกลมสีทอง', cost: 1800 },
  g_heart: { slot: 'glass', name: 'แว่นหัวใจ', cost: 9000 },
  p_daisy: { slot: 'pin', name: 'ดอกเดซี่', cost: 200 },
  p_bow:   { slot: 'pin', name: 'โบว์แดง', cost: 700 },
  p_crown: { slot: 'pin', name: 'มงกุฎจิ๋ว', cost: 40000 },
  h_mint:  { slot: 'hat', name: 'หมวกรุ่นมินต์', cost: 3000 },
  h_sakura:{ slot: 'hat', name: 'หมวกรุ่นซากุระ', cost: 12000 },
  h_night: { slot: 'hat', name: 'หมวกรุ่นเที่ยงคืน', cost: 50000 },
  h_gold:  { slot: 'hat', name: 'หมวกรุ่นทองคำ', cost: 250000 },
};
const SLOTS = { scarf: 'ผ้าพันคอ', glass: 'แว่น', pin: 'ที่ติดหู', hat: 'หมวกลิมิเต็ด' };

const GOALS = [ // n: the update that added it (none = first release); older saves skip the ones already passed
  { n: 1, t: 'กด "ปั่นเอง" แล้วเสิร์ฟแก้วแรก', p: s => [s.hand, 1], r: 20 },
  { n: 2, t: 'ลากนิ้วผ่านแปลง เก็บผลไม้ 8 ลูก', p: s => [s.picked, 8], r: 25 },
  { n: 2, t: 'แตะแปลงว่างเพื่อปลูก 2 ครั้ง', p: s => [s.sown, 2], r: 25 },
  { n: 2, t: 'รดน้ำแปลงที่กระหาย 3 ครั้ง', p: s => [s.watered, 3], r: 35 },
  { t: 'เสิร์ฟน้ำผลไม้ 5 แก้ว', p: s => [s.served, 5], r: 25 },
  { t: 'อัปเกรดเมนูสตรอว์เบอร์รีเป็น Lv.4', p: s => [s.lvl.straw, 4], r: 30 },
  { t: 'กดกระดิ่งเหมียวเร่งสปีด', p: s => [s.bells, 1], r: 30 },
  { n: 1, t: 'ปั่นเองให้ได้คอมโบ 5', p: s => [s.best, 5], r: 80 },
  { n: 2, t: 'ปั่นเองจนเจอสูตรผสมแรก', p: s => [mixCount(s), 1], r: 90 },
  { t: 'เพิ่มที่นั่งลูกค้าเป็น 3 ที่', p: s => [2 + s.up.seats, 3], r: 60 },
  { t: 'รับ Meowpine เข้าทีม', p: s => [s.lvl.pine, 1], r: 80 },
  { t: 'ซื้อชุดชิ้นแรกให้แก๊งแมว', p: s => [Object.keys(s.own).length, 1], r: 100 },
  { t: 'วางของตกแต่งร้านชิ้นแรก', p: s => [Object.keys(s.decor).length, 1], r: 150 },
  { n: 2, t: 'เสิร์ฟผลไม้หายากให้ลูกค้า VIP', p: s => [s.vip, 1], r: 250 },
  { t: 'เสิร์ฟให้ครบ 80 แก้ว', p: s => [s.served, 80], r: 250 },
  { n: 1, t: 'ปั่นเองให้ครบ 40 แก้ว', p: s => [s.hand, 40], r: 500 },
  { t: 'สตรอว์เบอร์รี Lv.10 เปิดเมนูพาร์เฟต์', p: s => [s.lvl.straw, 10], r: 400 },
  { t: 'รับ Meowsteen เข้าทีม', p: s => [s.lvl.mango, 1], r: 1500 },
  { n: 2, t: 'สะสมสูตรผสม 5 สูตร', p: s => [mixCount(s), 5], r: 2500 },
  { t: 'เสิร์ฟให้ครบ 300 แก้ว', p: s => [s.served, 300], r: 4000 },
  { t: 'มังคุด Lv.10 เปิดเมนูไอศกรีม', p: s => [s.lvl.mango, 10], r: 15000 },
  { t: 'มีของตกแต่งครบ 5 ชิ้น', p: s => [Object.keys(s.decor).length, 5], r: 40000 },
  { n: 2, t: 'สมุดสูตรครบ 10 สูตร', p: s => [mixCount(s), 10], r: 70000 },
  { t: 'ร้านถึงระดับ 12', p: s => [cafeLevel(s.hearts).n, 12], r: 100000 },
];

// After the list runs out, goals keep coming: serve 400 more cups for about four minutes of income.
function goalAt(s) {
  if (GOALS[s.goal]) return GOALS[s.goal];
  const n = 300 + 400 * (s.goal - GOALS.length + 1);
  return { t: `เสิร์ฟให้ครบ ${n.toLocaleString('en-US')} แก้ว`, p: q => [q.served, n], r: Math.round(income(s) * 240) };
}

function newSave() {
  return { v: 1, coins: 15, total: 0, hearts: 0, served: 0, bells: 0, goal: 0,
    lvl: { orange: 1, straw: 1, melon: 1, pine: 0, mango: 0 }, showAt: 0, hand: 0, best: 0,
    sown: 0, watered: 0, picked: 0, vip: 0, rare: { orange: 0, straw: 0, melon: 0, pine: 0, mango: 0 }, mix: {},
    up: { hand: 0, speed: 0, blend: 0, seats: 0, basket: 0, walk: 0, garden: 0, helper: 0 },
    own: {}, wear: {}, decor: {}, daily: { day: '', n: 0 }, sfx: 1, music: 1, t: Date.now() };
}
// Accept older or damaged saves: keep known keys, fill the rest with defaults.
function fixSave(o) {
  const s = newSave(); if (!o || typeof o !== 'object') return s;
  for (const k in s) {
    const d = s[k], v = o[k];
    if (typeof d === 'number') { if (Number.isFinite(v)) s[k] = Math.max(0, v); }
    else if (k === 'lvl' || k === 'up' || k === 'rare') { for (const j in d) if (Number.isFinite(v?.[j])) d[j] = Math.max(0, Math.floor(v[j])); }
    else if (v && typeof v === 'object') s[k] = JSON.parse(JSON.stringify(v));
  }
  const ver = o.hand === undefined ? 0 : o.sown === undefined ? 1 : 2;
  if (ver < 2) { // goals were inserted: find where this save now stands
    const old = GOALS.map((g, i) => (g.n || 0) > ver ? -1 : i).filter(i => i >= 0); s.goal = old[s.goal] ?? s.goal + GOALS.length - old.length;
  }
  for (const k in UPS) s.up[k] = Math.min(s.up[k], UPS[k].max);
  s.lvl.orange ||= 1; s.lvl.straw ||= 1; s.lvl.melon ||= 1;
  for (const k in s.own) if (!WEAR[k]) delete s.own[k];
  for (const k in s.mix) if (!MIXES[k]) delete s.mix[k]; else s.mix[k] = +s.mix[k] || 1;
  for (const f in s.rare) s.rare[f] = Math.min(RARE_MAX, s.rare[f]);
  for (const k in s.decor) if (!DECOR[k]) delete s.decor[k];
  s.daily = { day: String(s.daily.day || ''), n: +s.daily.n || 0 };
  return s;
}

function cafeLevel(h) { // hearts raise the cafe level: more guests, +5% income each
  let n = 1, need = 20, acc = 0;
  while (h >= acc + need) { acc += need; need = Math.round(need * 1.42); n++; }
  return { n, have: h - acc, need };
}
const decorOn = s => Object.values(s.decor).filter(Boolean).length;
const bonus = s => (1 + .05 * (cafeLevel(s.hearts).n - 1)) * (1 + DECOR_BONUS * decorOn(s)) * (1 + MIX_BONUS * mixCount(s));
function price(s, f, alt, lv = s.lvl[f]) {
  const m = MENU[f]; let p = m.price * TUNE.price ** (Math.max(1, lv) - 1);
  for (const q of MILES) if (lv >= q) p *= 2;
  return p * (alt ? 1.6 : 1) * bonus(s);
}
const menuCost = (s, f, lv = s.lvl[f]) => lv < 1 ? MENU[f].unlock : Math.ceil(MENU[f].cost * TUNE.cost ** (lv - 1));
const upCost = (s, k) => Math.ceil(UPS[k].base * (UPS[k].grow * TUNE.ups) ** s.up[k]);
function menuBulk(s, f, want) { // cost of `want` levels ('max' = as many as affordable, at least one)
  let lv = s.lvl[f], c = 0, n = 0;
  if (lv < 1) return { n: 1, c: menuCost(s, f) };
  for (;;) {
    const q = menuCost(s, f, lv);
    if (want === 'max' ? n && c + q > s.coins : n >= want) break;
    c += q; n++; lv++; if (n >= 200) break;
  }
  return { n, c };
}
const makeTime = (s, f) => MENU[f].make * .9 ** s.up.speed * (s.lvl.pine ? .85 : 1);
const walkSpeed = s => 190 * (1 + .1 * s.up.walk);
const basketCap = s => 10 + 2 * s.up.basket;
const ripeMax = s => 5 + s.up.garden;
const cropTime = (s, f) => CROP[f] / (1 + .15 * s.up.garden); // when it never goes thirsty
const seatCount = s => 2 + s.up.seats;
const arrival = s => Math.max(1, 4.6 * .93 ** (cafeLevel(s.hearts).n - 1) / (1 + .04 * decorOn(s)));
const openFruits = s => FRUITS.filter(f => s.lvl[f] > 0);
const SHOW_CD = 180; // seconds between dance shows
const showWait = (s, now = Date.now()) => now < s.showAt ? 0 : Math.max(0, SHOW_CD - (now - s.showAt) / 1000); // a clock set back never locks the button
const showPay = (s, cheer) => Math.round(Math.max(20, income(s) * 25) * (1 + cheer)); // full cheering doubles it
const DRINK = 3.2, RUSH_EVERY = 95, RUSH_LEN = 16, BELL_LEN = 15, BELL_CD = 60;

// Estimated coins per second with nobody tapping; used for offline earnings.
function income(s) {
  const fs = openFruits(s), w = 1 / fs.length, v = walkSpeed(s), batch = 1 + s.up.blend;
  const trip = 1150 / v, pick = 700 / v + .35 * Math.min(basketCap(s), ripeMax(s));
  let cap = Math.min(1 / arrival(s), seatCount(s) / (DRINK + 6 + trip / 2 + 2.5));
  cap = Math.min(cap, 1 / (1 + w * makeTime(s, 'orange'))); // the boss takes every order and squeezes the oranges
  const h = s.up.helper; for (const f of fs) cap = Math.min(cap, ripeMax(s) / ((h ? .5 : GROW.sowWait) + cropTime(s, f) * (h > 1 ? 1 : 1.55)) / w); // what the beds can give
  for (const f of fs) {
    if (f === 'orange') continue;
    const per = (makeTime(s, f) + trip) / Math.min(batch, 2.2) + pick / Math.min(basketCap(s), ripeMax(s));
    cap = Math.min(cap, 1 / per / w);
  }
  let sum = 0;
  for (const f of fs) {
    const alt = MENU[f].drinks[1] && s.lvl[f] >= ALT_LEVEL ? 1.3 : 1;
    sum += w * price(s, f) * alt * (1 + MENU[f].tip * .8);
  }
  return cap * sum;
}
const OFF_RATE = .5, OFF_CAP = 8 * 3600;
const offlineCoins = (s, sec) => Math.floor(income(s) * OFF_RATE * Math.min(sec, OFF_CAP));

/* ---------- live simulation ---------- */
class Sim {
  constructor(save, L, emit = () => {}) {
    this.s = save; this.emit = emit; this.L = L;
    this.guests = []; this.queue = []; this.tips = []; this.orders = {}; this.work = {};
    this.seats = Array(8).fill(null); this.spawnT = .3; this.orderT = 0; this.id = 1;
    this.rushIn = RUSH_EVERY; this.rush = 0; this.bell = 0; this.bellCd = 0; this.time = 0;
    this.bed = {}; this.dryRun = 0; this.reapT = 0;
    FRUITS.forEach((f, i) => { this.bed[f] = { sown: true, p: 0, care: 0, dry: false, t: 0, on: [] }; if (i === 2) this.bed[f].p = GROW.dryAt - .05; else this.ripen(f); });
    CATS.forEach((c, i) => {
      if (c === 'boss') return;
      this.orders[c] = [];
      this.work[c] = { f: c, i, st: 'idle', stock: 3, juicy: 0, carry: 0, cj: 0, nap: 0, cups: [], t: 0, pet: 0, idle: 0, x: L.cx[i], y: L.backY, path: [] };
    });
    this.boss = { f: 'orange', i: 2, stock: 3, juicy: 0, t: 0, roll: 0, busy: false };
    this.bossPet = 0; this.hand = null; this.combo = 0; this.handOpen = false;
  }
  relayout(L) {
    const a = this.L; this.L = L;
    const kx = L.W / a.W, ky = L.H / a.H;
    for (const e of [...this.guests, ...Object.values(this.work), ...this.tips]) { e.x *= kx; e.y *= ky; }
    for (const w of Object.values(this.work)) this.route(w, true);
    for (const g of this.guests) this.guide(g, true);
    for (const t of this.tips) [t.x, t.y] = this.tipSpot(t.seat);
  }
  tipSpot(seat) { const q = this.L.seat[seat]; return [q.x - q.side * 34, q.y - 46]; }
  move(e, dt, v) {
    let d = v * dt;
    while (d > 0 && e.path.length) {
      const [x, y] = e.path[0], dx = x - e.x, dy = y - e.y, l = Math.hypot(dx, dy);
      if (l <= d) { e.x = x; e.y = y; e.path.shift(); d -= l; }
      else { e.x += dx / l * d; e.y += dy / l * d; e.dir = dx; d = 0; }
    }
    return !e.path.length;
  }
  // Work out a cat's path from its state.
  route(w, snap) {
    const L = this.L, home = [L.cx[w.i], L.backY], pl = L.plot[w.f];
    const inFront = w.y > L.backY + 5, side = x => x < L.W / 2 ? L.gap[0] : L.gap[1];
    if (w.st === 'idle' || w.st === 'make') { w.path = []; if (snap) [w.x, w.y] = home; }
    else if (w.st === 'pick') { w.path = []; if (snap) [w.x, w.y] = pl.stand; }
    else if (w.st === 'toGarden') w.path = [...pl.via, pl.stand];
    else if (w.st === 'toHome') w.path = [...[...pl.via].reverse(), home];
    else if (w.st === 'serve') {
      const q = L.seat[w.cups[0].g.seat], to = [q.x + q.side * 6, q.y + 26], g = side(q.x);
      w.path = inFront ? [to] : [[g, L.backY], [g, L.frontY], to];
    } else if (w.st === 'back') { const g = side(w.x); w.path = inFront ? [[g, L.frontY], [g, L.backY], home] : [home]; }
  }
  set(w, st) { w.st = st; w.t = 0; w.idle = 0; this.route(w); }
  guide(g, snap) {
    const L = this.L;
    if (g.st === 'queue') { const to = L.q[Math.min(4, this.queue.indexOf(g))], c = L.W / 2 - 40; g.path = g.x < c - 5 && to[0] > c ? [[c, L.laneY], to] : [to]; }
    else if (g.st === 'sit') g.path = [[L.seat[g.seat].x, L.seat[g.seat].y]];
    else if (g.st === 'hand') g.path = [[L.W / 2 - 96, L.qy + 6]];
    else if (g.st === 'leave') g.path = [[g.x, L.laneY], [L.W + 90, L.laneY]];
    else { g.path = []; if (snap) { g.x = L.seat[g.seat].x; g.y = L.seat[g.seat].y; } }
  }
  store(f) { return f === 'orange' ? this.boss : this.work[f]; }
  ripen(f) {
    const b = this.bed[f], [j, x] = GROW.luck[b.care]; b.p = 1; b.dry = false;
    b.on = Array.from({ length: ripeMax(this.s) }, (_, i) => { const r = Math.random(), q = ++this.dryRun >= GROW.pity || r < x ? 2 : r < x + j ? 1 : 0; if (q === 2) this.dryRun = 0; return { i, q }; });
  }
  sow(f, mine) { const b = this.bed[f]; if (b.sown) return false; Object.assign(b, { sown: true, p: 0, care: 0, dry: false, t: 0 }); if (mine) this.s.sown++; this.emit('sow', f, mine); return true; }
  water(f, mine) { const b = this.bed[f]; if (!b.dry) return false; b.dry = false; b.care = mine ? 2 : 1; if (mine) this.s.watered++; this.emit('water', f, mine); return true; }
  // Take one fruit off the bed. Rare ones go to their own shelf, so a full counter never blocks them.
  pluck(f, k) { const b = this.bed[f], [x] = b.on.splice(k, 1); if (!b.on.length) { b.sown = false; b.p = 0; b.t = 0; } return x; }
  shelve(f) { const s = this.s; if (s.rare[f] >= RARE_MAX) return false; s.rare[f]++; return true; }
  reap(f, k, mine) { // straight to the counter; false when there is no room
    const w = this.store(f), x = this.bed[f].on[k]; if (!x) return false; const room = w.stock < basketCap(this.s);
    if (x.q === 2 && this.shelve(f)) this.pluck(f, k); else if (!room) return false; else { this.pluck(f, k); w.stock++; if (x.q) w.juicy++; }
    if (mine) this.s.picked++; this.emit('reap', w, x, mine); return true;
  }
  use(w) { w.stock--; if (w.juicy > w.stock) { w.juicy = w.stock; return 1; } return 0; } // the cats keep juicy fruit for the player when they can
  useBest(f, kind) { // for the player's glass: 2 rare, 1 juicy, 0 plain, -1 frozen because the counter is empty
    const w = this.store(f); if (kind === 'vip' && this.s.rare[f] > 0) { this.s.rare[f]--; return 2; }
    if (w.stock < 1) return -1; w.stock--; if (w.juicy > 0) { w.juicy--; return 1; } return 0;
  }
  putBack(used) { for (const { f, q } of used) { const w = this.store(f); if (q === 2) this.s.rare[f]++; else if (q >= 0) { w.stock++; if (q) w.juicy++; } } used.length = 0; }
  garden(dt, boost) {
    const s = this.s, h = s.up.helper;
    for (const f of openFruits(s)) {
      const b = this.bed[f];
      if (!b.sown) { if ((b.t += dt * boost) >= (h ? .5 : GROW.sowWait)) this.sow(f); continue; }
      if (b.p >= 1) continue;
      if (b.dry && h > 1 && (b.t += dt) > .8) this.water(f);
      const a = b.p; b.p += dt * boost / cropTime(s, f) * (b.dry ? GROW.drySlow : 1);
      if (a < GROW.dryAt && b.p >= GROW.dryAt) { b.dry = true; b.t = 0; }
      if (b.p >= 1) { this.ripen(f); this.emit('ripe', f); }
    }
    if (h > 2 && (this.reapT += dt * boost) >= .3) { this.reapT = 0; for (const f of openFruits(s)) if (this.bed[f].on.length) this.reap(f, 0); }
  }
  spawn() {
    const vips = this.guests.some(g => g.vip) ? [] : openFruits(this.s).filter(f => this.s.rare[f] > 0);
    if (vips.length && Math.random() < .3) { const g = this.enter(vips[Math.random() * vips.length | 0], false); g.vip = true; this.emit('vip', g); return; }
    const fs = openFruits(this.s), f = fs[Math.random() * fs.length | 0];
    const alt = !!MENU[f].drinks[1] && this.s.lvl[f] >= ALT_LEVEL && Math.random() < .5;
    this.emit('spawn', this.enter(f, alt));
  }
  enter(f, alt) {
    const g = { id: this.id++, kind: Math.random() * 7 | 0, f, alt, st: 'queue', x: -80, y: this.L.laneY, path: [], wait: 0, t: 0, seat: -1, happy: 0 };
    this.guests.push(g); this.queue.push(g); this.guide(g); return g;
  }
  step(dt) {
    const s = this.s, L = this.L; this.time += dt;
    // rush hour
    if (this.rush > 0) this.rush -= dt;
    else if (s.served >= 8 && (this.rushIn -= dt) <= 0) { this.rush = RUSH_LEN; this.rushIn = RUSH_EVERY; this.emit('rush'); }
    if (this.bell > 0) { this.bell -= dt; if (this.bell <= 0) this.emit('bellEnd'); }
    if (this.bellCd > 0) this.bellCd -= dt;
    this.bossPet = Math.max(0, this.bossPet - dt);
    const boost = this.bell > 0 ? 2 : 1;
    // guests arrive
    this.spawnT -= dt * (this.rush > 0 ? 3 : 1) * (this.handOpen && this.queue.length < 3 ? 3 : 1);
    if (this.spawnT <= 0) { this.spawnT = arrival(s) * (.75 + Math.random() * .5); if (this.queue.length < 5) this.spawn(); }
    this.garden(dt, boost);
    // boss takes the order at the front of the line
    const B = this.boss; // ripe oranges roll down by themselves when her crate runs low; the rest wait for the player
    if (B.stock < 3 && this.bed.orange.on.length && (B.roll += dt * boost) >= 1.2) { B.roll = 0; this.reap('orange', 0); }
    const q0 = this.queue[0]; B.busy = false;
    if (q0 && !q0.path.length) {
      let seat = -1; for (let i = 0; i < seatCount(s); i++) if (!this.seats[i]) { seat = i; break; }
      if (seat >= 0) this.orderT += dt * boost;
      const own = q0.f === 'orange'; let ok = seat >= 0 && this.orderT >= 1;
      if (ok && own) { // squeeze it on the spot, then hand it over the counter
        if (!B.t && B.stock > 0) { q0.q = this.use(B); B.t = .001; this.emit('make', B); }
        if (B.t) { B.busy = true; B.t += dt * boost * (this.bossPet > 0 ? 1.5 : 1); }
        ok = B.t >= makeTime(s, 'orange');
      }
      if (ok) {
        this.orderT = 0; B.t = 0; B.busy = false; this.queue.shift(); this.seats[seat] = q0; q0.seat = seat; q0.st = 'sit'; q0.wait = 0;
        this.guide(q0); if (own) { q0.cup = true; s.served++; q0.happy = 3 + MENU.orange.hearts; this.emit('serve', q0, B); } else this.orders[q0.f].push(q0); this.queue.forEach(g => this.guide(g)); this.emit('order', q0);
      }
    }
    for (const w of Object.values(this.work)) if (s.lvl[w.f]) this.cat(w, dt, boost);
    // guests
    for (const g of this.guests) {
      const there = this.move(g, dt, 135);
      if (g.st === 'sit') { g.wait += dt; if (there) { g.st = g.cup ? 'drink' : 'wait'; g.t = 0; } }
      else if (g.st === 'wait' || g.st === 'hand') g.wait += dt;
      else if (g.st === 'drink' && (g.t += dt) >= DRINK) this.pay(g);
      else if (g.st === 'leave' && there) g.gone = true;
    }
    this.guests = this.guests.filter(g => !g.gone);
    for (const t of this.tips) if ((t.t -= dt) <= 0) this.takeTip(t, false);
    this.tips = this.tips.filter(t => !t.done);
  }
  cat(w, dt, boost) {
    const s = this.s; if (w.pet > 0) w.pet -= dt;
    const k = boost * (w.pet > 0 ? 1.5 : 1), v = walkSpeed(s) * k, cap = basketCap(s), od = this.orders[w.f];
    switch (w.st) {
      case 'idle':
        if (w.nap > 0) { w.nap = w.pet > 0 || boost > 1 ? 0 : w.nap - dt; break; }
        w.idle += dt;
        if (od.length && w.stock > 0) {
          const n = Math.min(od.length, w.stock, 1 + s.up.blend);
          w.cups = od.splice(0, n).map(g => { g.q = this.use(w); return { g }; }); this.set(w, 'make'); this.emit('make', w);
        } else if (w.stock < 1 || (!od.length && w.stock < 3 && w.idle > 2.5 && this.bed[w.f].on.length)) this.set(w, 'toGarden');
        break;
      case 'toGarden': if (this.move(w, dt, v)) this.set(w, 'pick'); break;
      case 'pick':
        w.t += dt * k;
        if (w.t >= .35) {
          w.t = 0;
          const b = this.bed[w.f], j = Math.max(0, b.on.findIndex(x => x.q !== 1));
          if (b.on.length && w.stock + w.carry < cap) { const x = this.pluck(w.f, j); if (x.q < 2 || !this.shelve(w.f)) { w.carry++; if (x.q) w.cj++; } this.emit('pick', w, x); }
          else if (!b.sown && !w.carry) this.sow(w.f);
          else if (w.carry || w.stock) this.set(w, 'toHome');
        }
        break;
      case 'toHome': if (this.move(w, dt, v)) { w.stock = Math.min(cap, w.stock + w.carry); w.juicy = Math.min(w.stock, w.juicy + w.cj); w.carry = w.cj = 0; this.set(w, 'idle'); } break;
      case 'make': w.t += dt * k; if (w.t >= makeTime(s, w.f)) { this.set(w, 'serve'); this.emit('made', w); } break;
      case 'serve':
        // The guest may still be walking to the table; hand over once both are there.
        if (this.move(w, dt, v) && w.cups[0].g.st === 'wait') {
          const { g } = w.cups.shift(); g.st = 'drink'; g.t = 0;
          g.happy = (g.wait < 14 ? 3 : g.wait < 26 ? 2 : 1) + MENU[w.f].hearts;
          s.served++; this.emit('serve', g, w);
          if (w.cups.length) this.route(w); else this.set(w, 'back');
        }
        break;
      case 'back': if (this.move(w, dt, v)) { this.set(w, 'idle'); if (w.f === 'pine' && Math.random() < .15) w.nap = 7; } break;
    }
  }
  earn(n) { this.s.coins += n; this.s.total += n; }
  love(n) { const s = this.s, a = cafeLevel(s.hearts).n; s.hearts += n; const b = cafeLevel(s.hearts).n; if (b > a) this.emit('level', b); }
  // The player takes the next guest in line, unless the boss is already squeezing for them.
  claim() {
    if (this.hand) return this.hand;
    const free = this.queue.filter((g, i) => i || !this.boss.t), here = free.filter(g => !g.path.length), g = here.find(g => g.vip) || here[0] || free[0]; if (!g) return null;
    if (g === this.queue[0]) this.orderT = 0;
    this.queue.splice(this.queue.indexOf(g), 1); g.st = 'hand'; g.wait = 0; this.guide(g); this.queue.forEach(q => this.guide(q)); return this.hand = g;
  }
  unclaim() { // put the guest back at the front of the line
    const g = this.hand; if (!g) return; this.hand = null; g.st = 'queue'; g.wait = 0;
    this.queue.splice(this.boss.t ? 1 : 0, 0, g); this.queue.forEach(q => this.guide(q));
  }
  handServe(stars, o) {
    const s = this.s, g = this.hand, left = Math.max(0, 1 - g.wait / HAND.patience); this.hand = null;
    this.combo = stars > 1 ? this.combo + 1 : 0; let v = handPay(s, g, stars, Math.max(0, this.combo - 1), left, o);
    if (o.want.length > 1) { const k = g.mix = mixKey(...o.want); if (!s.mix[k]) { o.fresh = Math.round(Math.max(30, income(s) * 45)); v += o.fresh; s.mix[k] = 0; } s.mix[k]++; }
    if (o.kind === 'vip') s.vip++;
    s.hand++; s.served++; s.best = Math.max(s.best, this.combo); g.cup = true; g.st = 'leave'; this.guide(g); this.earn(v);
    if (this.combo && this.combo % HAND.fever === 0) this.bell = Math.max(this.bell, HAND.feverLen);
    this.emit('hand', g, v, stars); this.love([0, 1, 3, 4][stars] + MENU[g.f].hearts + (o.kind === 'vip' ? 6 : 0)); if (o.fresh) this.emit('recipe', g.mix, o.fresh); return v;
  }
  pay(g) {
    const s = this.s, p = price(s, g.f, g.alt) * WORTH[g.q || 0]; this.earn(p);
    const tip = p * MENU[g.f].tip * Math.min(1, g.happy / 3), [x, y] = this.tipSpot(g.seat);
    this.tips.push({ x, y, v: tip, t: 7, seat: g.seat });
    this.emit('pay', g, p);
    this.seats[g.seat] = null; g.st = 'leave'; this.guide(g);
    this.love(g.happy);
  }
  takeTip(t, tapped) { if (t.done) return; t.done = true; const v = t.v * (tapped ? 2 : 1); this.earn(v); this.emit('tip', t, v, tapped); }
  ring() { if (this.bellCd > 0) return false; this.bell = BELL_LEN; this.bellCd = BELL_CD; this.s.bells++; this.emit('bell'); return true; }
  pet(c) { if (c === 'boss') this.bossPet = 4; else this.work[c].pet = 4; this.emit('pet', c); }
}
