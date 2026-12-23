/* Son Kandil: odalar ve oyuncu fiziği. Karo = 40 px. Bu dosya çizim bilmez, tek başına test edilebilir. */
const T = 40;
const EMPTY = 0, SOLID = 1, PLAT = 2, GRILLE = 3, SPIKE = 4, GATE = 5;

/* Her oda: s = dolu bloklar, p = tek yönlü raflar, g = parmaklıklar, k = diken çukurları (zemini oyar),
   doors = [taraf, üst satır, hedef oda, hedef kapı no], things = [tür, x, y, ek] (y: üzerinde durulan satır) */
const ROOMS = {
  A: {
    name: 'Kuyu Ağzı', w: 44, h: 18, pal: 0, dark: .5,
    doors: [['r', 12, 'B', 0]],
    s: [[10, 14, 4, 2], [17, 13, 3, 3], [28, 5, 6, 1]],
    p: [[24, 12, 3], [35, 13, 3], [37, 9, 3]],
    k: [[22, 16, 4, 1]],
    things: [['tas', 7, 15, 'l1'], ['lamba', 12, 13], ['lamba', 30, 15], ['damla', 33, 15], ['damla', 38, 15], ['testi', 30, 4, 'v1']]
  },
  B: {
    name: 'Şadırvan', w: 56, h: 24, pal: 0, dark: .42,
    doors: [['l', 18, 'A', 0], ['r', 8, 'C', 0], ['r', 18, 'D', 0]],
    s: [[42, 12, 14, 6], [4, 13, 7, 1]],
    p: [[33, 19, 3], [28, 16, 3], [34, 13, 4], [22, 14, 3], [15, 13, 3]],
    g: [[44, 18, 4]],
    k: [],
    things: [['bench', 13, 21], ['npc', 19, 21], ['lamba', 8, 21], ['lamba', 50, 11], ['lamba', 50, 21], ['damla', 27, 21], ['damla', 37, 21], ['kurum', 30, 10], ['cini', 6, 12, 'c1', 30], ['tas', 40, 21, 'l2']]
  },
  C: {
    name: 'Su Kemeri', w: 62, h: 20, pal: 1, dark: .4,
    doors: [['l', 14, 'B', 1], ['r', 14, 'O', 0]],
    s: [[13, 15, 3, 4], [19, 13, 3, 6], [25, 15, 3, 4], [31, 12, 3, 7], [37, 14, 3, 5], [43, 15, 3, 4], [52, 8, 8, 1]],
    p: [[46, 12, 3], [48, 9, 3]],
    g: [[53, 2, 6]],
    k: [[11, 18, 36, 1]],
    things: [['lamba', 8, 17], ['lamba', 32, 11], ['lamba', 50, 17], ['kurum', 23, 9], ['kurum', 35, 8], ['agiz', 28, 2], ['agiz', 41, 2], ['damla', 51, 17], ['item', 56, 17, 'kor'], ['testi', 57, 7, 'v2']]
  },
  D: {
    name: 'Mozaik Galerisi', w: 66, h: 22, pal: 2, dark: .5,
    doors: [['l', 16, 'B', 2], ['r', 16, 'E', 0], ['r', 5, 'F', 0]],
    s: [[10, 18, 3, 2], [16, 16, 3, 4], [26, 2, 1, 14], [4, 8, 8, 1], [56, 9, 10, 1]],
    p: [[11, 13, 3], [15, 10, 3], [46, 17, 3], [41, 14, 3], [46, 11, 3], [51, 10, 2]],
    g: [[26, 16, 4]],
    k: [[36, 20, 4, 1]],
    gates: [[63, 5, 4, 'boss1']],
    things: [['lamba', 7, 19], ['lamba', 30, 19], ['lamba', 58, 8], ['nobetci', 21, 19], ['nobetci', 44, 19], ['kurum', 38, 14], ['agiz', 33, 2], ['damla', 11, 17], ['bench', 54, 19], ['testi', 6, 7, 'v3'], ['tas', 59, 19, 'l3'], ['cini', 24, 19, 'c2', 20]]
  },
  E: {
    name: 'Devrik Baş', w: 28, h: 15, pal: 2, dark: .34, boss: 'bas',
    doors: [['l', 9, 'D', 1]],
    s: [], p: [[4, 9, 4], [20, 9, 4]],
    gates: [[2, 9, 4, '!']],
    things: [['lamba', 6, 8], ['lamba', 21, 8], ['item', 14, 12, 'buhar']]
  },
  F: {
    name: 'Bacalar', w: 26, h: 46, pal: 3, dark: .5,
    doors: [['l', 40, 'D', 2], ['r', 6, 'G', 0]],
    s: [[15, 40, 9, 1], [3, 36, 8, 1], [15, 32, 5, 1], [2, 28, 7, 1], [13, 24, 4, 1], [19, 20, 5, 1], [9, 17, 5, 1], [2, 13, 5, 1], [13, 10, 13, 1]],
    p: [], k: [[8, 44, 6, 1]],
    things: [['lamba', 5, 43], ['lamba', 17, 39], ['kurum', 12, 33], ['lamba', 4, 27], ['nobetci', 7, 35], ['kurum', 17, 26], ['agiz', 23, 15], ['lamba', 21, 19], ['damla', 11, 16], ['kurum', 8, 9], ['bench', 20, 9], ['cini', 22, 43, 'c3', 40], ['tas', 16, 9, 'l4']]
  },
  G: {
    name: 'Işıksız', w: 62, h: 20, pal: 4, dark: .93,
    doors: [['l', 14, 'F', 1], ['r', 14, 'H', 0]],
    s: [[11, 16, 3, 2], [27, 8, 6, 1], [40, 2, 1, 12], [48, 2, 1, 12], [40, 9, 9, 1]],
    p: [[18, 14, 3], [22, 11, 3], [36, 13, 3], [36, 6, 3]],
    g: [[40, 14, 4], [48, 14, 4], [40, 5, 4]],
    k: [[16, 18, 8, 1], [32, 18, 4, 1]],
    gates: [[59, 14, 4, 'muhur']],
    things: [['tas', 5, 17, 'l5'], ['muhur', 12, 15, 'm1'], ['muhur', 30, 7, 'm2'], ['muhur', 44, 8, 'm3'], ['nobetci', 28, 17], ['kurum', 20, 8], ['kurum', 34, 10], ['agiz', 25, 2], ['nobetci', 44, 17], ['damla', 52, 17], ['damla', 55, 17], ['lamba', 57, 17]]
  },
  H: {
    name: 'Kör Bekçi', w: 32, h: 16, pal: 4, dark: .72, boss: 'bekci',
    doors: [['l', 10, 'G', 1], ['r', 10, 'I', 0]],
    s: [], p: [[5, 10, 4], [23, 10, 4], [14, 8, 4]],
    gates: [[2, 10, 4, '!'], [29, 10, 4, 'ates']],
    things: [['lamba', 6, 9], ['lamba', 25, 9], ['lamba', 16, 7], ['buyuk', 16, 13]]
  },
  /* ---- İkinci perde ---- */
  I: {
    name: 'Batık Çarşı', w: 64, h: 22, pal: 5, dark: .42,
    doors: [['l', 16, 'H', 1], ['r', 16, 'J', 0]],
    s: [[12, 17, 4, 3], [22, 14, 4, 6], [33, 17, 3, 3], [40, 13, 5, 7]],
    p: [[17, 14, 3], [28, 11, 3], [35, 10, 3], [47, 15, 3]],
    k: [[28, 20, 4, 1]],
    things: [['bench', 7, 19], ['tas', 10, 19, 'l6'], ['lamba', 14, 16], ['zip', 19, 19], ['okcu', 24, 13], ['kurum', 30, 7], ['cini', 36, 9, 'c4', 50], ['okcu', 42, 12], ['lamba', 38, 19], ['zip', 50, 19], ['zip', 56, 19], ['lamba', 59, 19]]
  },
  J: {
    name: 'Sandal Geçidi', w: 74, h: 20, pal: 5, dark: .5,
    doors: [['l', 14, 'I', 1], ['r', 14, 'K', 0]],
    s: [[13, 15, 3, 4], [21, 12, 3, 7], [29, 14, 2, 5], [33, 2, 1, 16], [36, 11, 3, 8], [43, 14, 2, 5], [50, 12, 3, 7], [57, 15, 3, 4], [65, 7, 7, 1]],
    p: [[61, 11, 3]],
    g: [[33, 9, 5]],
    k: [[9, 18, 54, 1]],
    things: [['lamba', 6, 17], ['lamba', 22, 11], ['agiz', 18, 2], ['kurum', 26, 7], ['okcu', 37, 10], ['agiz', 46, 2], ['lamba', 51, 11], ['kurum', 55, 8], ['zip', 67, 17], ['lamba', 69, 17], ['testi', 69, 6, 'v4']]
  },
  K: {
    name: 'Sandık Ağa', w: 30, h: 16, pal: 5, dark: .34, boss: 'sandik',
    doors: [['l', 10, 'J', 1], ['r', 10, 'L', 0]],
    s: [], p: [[5, 10, 4], [21, 10, 4]],
    gates: [[2, 10, 4, '!'], [27, 10, 4, 'boss3']],
    things: [['lamba', 6, 9], ['lamba', 23, 9], ['item', 15, 13, 'duvar']]
  },
  L: {
    name: 'Saat Kulesi', w: 24, h: 52, pal: 6, dark: .5,
    doors: [['l', 46, 'K', 1], ['r', 6, 'M', 0]],
    s: [[11, 14, 2, 32], [16, 39, 6, 1], [13, 30, 4, 1], [18, 22, 4, 1], [2, 36, 4, 1], [7, 27, 4, 1], [2, 19, 4, 1], [14, 10, 10, 1]],
    p: [], k: [],
    things: [['lamba', 5, 49], ['zip', 17, 49], ['lamba', 19, 38], ['okcu', 14, 29], ['kurum', 16, 26], ['lamba', 20, 21], ['lamba', 4, 35], ['kurum', 6, 31], ['okcu', 9, 26], ['cini', 3, 18, 'c5', 60], ['kurum', 8, 12], ['bench', 19, 9], ['tas', 15, 9, 'l7']]
  },
  M: {
    name: 'Çan Odası', w: 66, h: 24, pal: 6, dark: .62,
    doors: [['l', 18, 'L', 1], ['r', 18, 'N', 0]],
    s: [[12, 8, 2, 9], [2, 9, 6, 1], [20, 17, 3, 5], [33, 12, 10, 1], [33, 13, 1, 9], [42, 13, 1, 9], [54, 7, 6, 1]],
    p: [[16, 14, 3], [46, 18, 3], [50, 15, 3], [46, 11, 3]],
    g: [[33, 18, 4], [42, 18, 4]],
    k: [[25, 22, 6, 1]],
    gates: [[63, 18, 4, 'can']],
    things: [['lamba', 6, 21], ['muhur', 4, 8, 'm4'], ['kurum', 10, 13], ['okcu', 21, 16], ['agiz', 28, 2], ['muhur', 38, 21, 'm5'], ['nobetci', 36, 21], ['lamba', 40, 11], ['muhur', 57, 6, 'm6'], ['kurum', 52, 10], ['zip', 48, 21], ['nobetci', 54, 21], ['lamba', 60, 21], ['bench', 17, 21]]
  },
  N: {
    name: 'Pusun Kalbi', w: 34, h: 16, pal: 7, dark: .4, boss: 'golge',
    doors: [['l', 10, 'M', 1]],
    s: [], p: [[6, 10, 4], [24, 10, 4], [15, 8, 4]],
    gates: [[2, 10, 4, '!']],
    things: [['lamba', 7, 9], ['lamba', 26, 9], ['lamba', 17, 7], ['son', 17, 13]]
  },
  O: {
    name: 'Kayıp Mahzen', w: 42, h: 18, pal: 3, dark: .72,
    doors: [['l', 12, 'C', 1]],
    s: [[13, 12, 3, 4], [23, 9, 3, 7], [31, 6, 9, 1]],
    p: [[18, 12, 3], [28, 9, 2]],
    k: [[16, 16, 7, 1]],
    things: [['lamba', 6, 15], ['tas', 10, 15, 'l8'], ['nobetci', 28, 15], ['zip', 34, 15], ['kurum', 20, 7], ['cini', 38, 15, 'c6', 80], ['testi', 36, 5, 'v5'], ['lamba', 25, 8]]
  }
};

function buildRoom(id, flags) {
  const d = ROOMS[id], w = d.w, h = d.h, g = new Uint8Array(w * h);
  const rect = (x, y, rw, rh, v) => { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) if (i >= 0 && j >= 0 && i < w && j < h) g[j * w + i] = v; };
  rect(0, 0, w, 2, SOLID); rect(0, h - 2, w, 2, SOLID); rect(0, 0, 2, h, SOLID); rect(w - 2, 0, 2, h, SOLID);
  for (const k of d.k || []) rect(...k, SPIKE);
  for (const s of d.s) rect(...s, SOLID);
  for (const p of d.p) rect(p[0], p[1], p[2], 1, PLAT);
  for (const q of d.g || []) rect(q[0], q[1], 1, q[2], GRILLE);
  for (const q of d.doors) rect(q[0] === 'l' ? 0 : w - 2, q[1], 2, 4, EMPTY);
  const R = { id, def: d, w, h, g, W: w * T, H: h * T };
  R.at = (x, y) => { x = Math.floor(x / T); y = Math.floor(y / T); if (y < 0) return SOLID; if (y >= h) return SOLID; if (x < 0) x = 0; if (x >= w) x = w - 1; return g[y * w + x]; };
  R.setGates = f => { for (const q of d.gates || []) rect(q[0], q[1], 1, q[2], f(q[3]) ? GATE : EMPTY); };
  R.setGates(fl => fl !== '!' && !flags[fl]);
  return R;
}
const isWall = v => v === SOLID || v === GRILLE || v === GATE;
function boxHits(R, x, y, w, h) {
  for (let j = Math.floor(y / T); j <= Math.floor((y + h - .01) / T); j++)
    for (let i = Math.floor(x / T); i <= Math.floor((x + w - .01) / T); i++)
      if (isWall(R.at(i * T + 1, j * T + 1))) return true;
  return false;
}
/* Kutu hareketi: x,y sol üst köşe. Döner: {wall, ground, ceil} */
function moveBox(R, b, vx, vy, drop) {
  const o = { wall: 0, ground: false, ceil: false };
  let nx = b.x + vx;
  if (boxHits(R, nx, b.y, b.w, b.h)) {
    if (vx > 0) nx = Math.floor((nx + b.w) / T) * T - b.w - .01; else if (vx < 0) nx = Math.floor(nx / T) * T + T;
    if (boxHits(R, nx, b.y, b.w, b.h)) nx = b.x;
    o.wall = Math.sign(vx);
  }
  b.x = nx;
  let ny = b.y + vy;
  if (boxHits(R, b.x, ny, b.w, b.h)) {
    if (vy > 0) { ny = Math.floor((ny + b.h) / T) * T - b.h; o.ground = true; }
    else if (vy < 0) { ny = Math.floor(ny / T) * T + T; o.ceil = true; }
    if (boxHits(R, b.x, ny, b.w, b.h)) ny = b.y;
  } else if (vy >= 0 && !drop) {
    const f0 = b.y + b.h, f1 = ny + b.h, row = Math.floor(f1 / T) * T;
    if (f0 <= row + .5 && f1 >= row)
      for (let i = Math.floor(b.x / T); i <= Math.floor((b.x + b.w - .01) / T); i++)
        if (R.at(i * T + 1, row + 1) === PLAT) { ny = row - b.h; o.ground = true; break; }
  }
  b.y = ny;
  return o;
}

function newPlayer(x, y) {
  return { x: x - 11, y: y - 44, w: 22, h: 44, vx: 0, vy: 0, f: 1, ground: false, coy: 0, buf: 0, air: 0, dash: 0, dashCd: 0, canDash: true, drop: 0, em: null, emUsed: false, safe: { x: x - 11, y: y - 44 } };
}
/* i: {l,r,u,d,jump,jumpP,dashP,emP} · ab: {kor,buhar,duvar} · Döner: olay listesi */
function stepPlayer(p, i, R, ab) {
  const ev = [];
  const ax = (i.r ? 1 : 0) - (i.l ? 1 : 0);
  if (p.wj > 0) p.wj--;
  if (p.kb > 0) { p.kb--; }
  else if (!p.dash) {
    if (ax && !p.lock) p.f = ax;
    p.vx += (ax * 4.3 - p.vx) * (p.wj ? .05 : p.ground ? .32 : .2);
    if (Math.abs(p.vx) < .05) p.vx = 0;
  }
  if (p.dashCd > 0) p.dashCd--;
  if (i.dashP && !p.dash && !p.dashCd && p.canDash) { p.dash = 14; p.dashCd = 34; p.canDash = false; if (ax) p.f = ax; ev.push('dash'); }
  if (i.jumpP) p.buf = 7; else if (p.buf > 0) p.buf--;
  if (p.ground) { p.coy = 6; p.air = 0; if (!p.dash) p.canDash = true; if (!p.em) p.emUsed = false; } else if (p.coy > 0) p.coy--;
  if (p.drop > 0) p.drop--;
  if (p.buf && i.d && p.ground && standsOnPlat(p, R)) { p.drop = 9; p.buf = 0; p.coy = 0; p.ground = false; }
  else if (p.buf && p.coy) { p.vy = -12; p.buf = 0; p.coy = 0; p.ground = false; p.dash = 0; p.cut = true; ev.push('jump'); }
  else if (p.buf && ab.duvar && p.wt > 0 && !p.ground) { p.vy = -11.6; p.vx = -p.wl * 6.4; p.f = -p.wl; p.wj = 10; p.buf = 0; p.wt = 0; p.air = 0; p.dash = 0; p.cut = true; ev.push('jump'); }
  else if (p.buf && ab.buhar && !p.air && !p.ground) { p.vy = -11; p.air = 1; p.buf = 0; p.dash = 0; p.cut = true; ev.push('jump2'); }
  if (p.cut && !i.jump && p.vy < -4) { p.vy = -4; p.cut = false; }
  if (p.dash) { p.dash--; p.vx = p.f * 9.6; p.vy = 0; if (!p.dash) p.vx = p.f * 4.3; }
  else p.vy = Math.min(13, p.vy + (Math.abs(p.vy) < 1.4 && i.jump ? .38 : .56));
  const was = p.ground, fall = p.vy;
  const o = moveBox(R, p, p.vx, p.vy, p.drop > 0);
  if (o.wall) p.vx = 0;
  if (o.ground) { if (!was && fall > 4) ev.push('land'); p.vy = 0; p.cut = false; }
  if (o.ceil) p.vy = 0;
  p.slide = false; if (ab.duvar && !o.ground && o.wall && ax === o.wall && !p.dash) { p.wl = o.wall; p.wt = 7; if (p.vy > 2.2) p.vy = 2.2; p.slide = p.vy > 0; p.canDash = true; } else if (p.wt > 0) p.wt--;
  p.ground = o.ground;
  if (o.ground && !p.dash) {
    const l = R.at(p.x - 14, p.y + p.h + 4), r = R.at(p.x + p.w + 14, p.y + p.h + 4);
    if (l === SOLID && r === SOLID) p.safe = { x: p.x, y: p.y };
  }
  // Kor: fırlat, sonra yerine geç
  if (i.emP && ab.kor) {
    if (p.em) { if (emberSwap(p, R)) ev.push('swap'); else ev.push('fizz'); p.em = null; }
    else if (!p.emUsed) {
      const vx = i.u || (i.d && !p.ground) ? (ax ? ax * 9.2 : 0) : p.f * 13, vy = i.u ? (ax ? -9.2 : -13) : (i.d && !p.ground ? (ax ? 9.2 : 13) : 0);
      p.em = { x: p.x + 11, y: p.y + 18, vx, vy, t: 0 }; p.emUsed = true; ev.push('throw');
    }
  }
  if (p.em) { stepEmber(p.em, R); if (p.em.t > 95) { p.em = null; ev.push('fizz'); } }
  // Diken
  for (const [cx, cy] of [[p.x + 3, p.y + p.h - 2], [p.x + p.w - 3, p.y + p.h - 2]])
    if (R.at(cx, cy) === SPIKE && (cy % T) > 12) { ev.push('spike'); break; }
  return ev;
}
function standsOnPlat(p, R) {
  let plat = false;
  for (const x of [p.x + 1, p.x + p.w - 1]) { const v = R.at(x, p.y + p.h + 2); if (isWall(v)) return false; if (v === PLAT) plat = true; }
  return plat;
}
function stepEmber(e, R) {
  e.t++;
  if (e.stuck) return;
  if (e.t > 24 && R.at(e.x, e.y) !== GRILLE && R.at(e.x - 14, e.y) !== GRILLE && R.at(e.x + 14, e.y) !== GRILLE) { e.stuck = true; return; }
  for (let s = 0; s < 3; s++) {
    const nx = e.x + e.vx / 3, ny = e.y + e.vy / 3, v = R.at(nx, ny);
    if (v === SOLID || v === GATE || nx < 6 || nx > R.W - 6) { e.stuck = true; e.hit = true; return; }
    e.x = nx; e.y = ny;
  }
}
function emberSwap(p, R) {
  const e = p.em, bx = e.x - 11, by = e.y - 22;
  const free = (x, y) => !boxHits(R, x, y, p.w, p.h) && x >= 0 && x <= R.W - p.w;
  let best = null, bd = 1e9;
  for (let dx = -26; dx <= 26; dx += 2) for (let dy = -28; dy <= 28; dy += 2) {
    const d = dx * dx + dy * dy; if (d < bd && free(bx + dx, by + dy)) { bd = d; best = [bx + dx, by + dy]; }
  }
  if (!best) return false;
  p.x = best[0]; p.y = best[1]; p.vy = -5.5; p.vx = 0; p.dash = 0; p.ground = false; p.coy = 0; p.canDash = true; p.cut = false;
  return true;
}
if (typeof module !== 'undefined') module.exports = { T, ROOMS, buildRoom, newPlayer, stepPlayer, boxHits, moveBox, SPIKE, isWall };
