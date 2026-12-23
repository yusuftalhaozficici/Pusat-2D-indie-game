/* Pusat: çizim ve ses. Oyun kuralı içermez. */
const PAL = [
  { far: '#6f9a94', mid: '#2c5452', near: '#12302f', stone: '#1b3b3b', edge: '#a9d6c6', deep: '#050f11', accent: '#c9a565' },
  { far: '#8aa6b8', mid: '#36586c', near: '#152f3e', stone: '#1f4051', edge: '#c3dfe6', deep: '#060f17', accent: '#d8d0b4' },
  { far: '#b3706c', mid: '#66303d', near: '#331320', stone: '#491c2a', edge: '#eab594', deep: '#12060c', accent: '#6fae9f' },
  { far: '#bd9c6e', mid: '#6d4e35', near: '#33221a', stone: '#4c3426', edge: '#ecd0a2', deep: '#110a07', accent: '#86aca4' },
  { far: '#42566a', mid: '#1c2a38', near: '#0d151d', stone: '#1c2833', edge: '#8ba3b4', deep: '#030507', accent: '#b9525a' },
  { far: '#8f86b0', mid: '#4a3f68', near: '#231c38', stone: '#342a4c', edge: '#cdbfe6', deep: '#0b0814', accent: '#e0b04f' },
  { far: '#a3b088', mid: '#4d5a3c', near: '#232b1d', stone: '#37422c', edge: '#d8e0a8', deep: '#0b0e08', accent: '#d98a4a' },
  { far: '#a03c4c', mid: '#4a1a28', near: '#1e0c14', stone: '#331420', edge: '#f0a8a8', deep: '#0a0407', accent: '#f2e8ee' }
];
// 0-3 oyuncu sisleri, 4 dünyadaki ateşler
const FLAMES = [['#5fd4ff', '#eafaff'], ['#ff3d5a', '#ffe0e4'], ['#a9f03a', '#f8ffd8'], ['#ffb02e', '#fff3cf'], ['#ff7a3d', '#ffe0a8'], ['#f4eef6', '#ffffff']];
const CAPES = [['#b3152f', '#5e0a1c'], ['#23202e', '#0e0c14'], ['#5a2a86', '#2c1246'], ['#1f3f8f', '#0f1f4c'], ['#b3152f', '#5e0a1c'], ['#e9e2ea', '#8d8494']];
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rnd = s => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const hex = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return 'rgb(' + p.map((v, i) => Math.round(v + (q[i] - v) * t)).join() + ')'; };
const glowCache = {};
function glow(col) {
  if (glowCache[col]) return glowCache[col];
  const c = mk(256, 256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128), [r, gg, b] = hex(col);
  for (const [s, a] of [[0, 1], [.25, .72], [.55, .28], [.8, .07], [1, 0]]) g.addColorStop(s, `rgba(${r},${gg},${b},${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 256, 256); return glowCache[col] = c;
}
let QL = 1; // çizim kalitesi: 2 yüksek, 1 sade (varsayılan), 0 en hafif
/* Mürekkep kontur: şekli ayrı tuvale çizip titreyen koyu bir hatla basar */
const inkA = mk(8, 8), inkB = mk(8, 8), iA = inkA.getContext('2d'), iB = inkB.getContext('2d');
const sprites = new Map; // key -> hazır sprite; şekiller her karede değil, birkaç adımda bir yeniden çizilir
function ink(x, X, Y, R, t, fn, w, key, every, sig) {
  const k = Math.abs(x.getTransform().a) || 1, n = Math.ceil(R * 2 * k), z = n / k, q = Math.floor(t / every);
  let c = sprites.get(key);
  if (!c || c.n !== n || c.q !== q || c.sig !== sig) {
    if (!c || c.n !== n) { c = { c: mk(n, n), n }; c.x = c.c.getContext('2d'); if (sprites.size > 90) sprites.clear(); sprites.set(key, c); }
    c.q = q; c.sig = sig;
    for (const u of [inkA, inkB]) if (u.width < n) { u.width = u.height = n; }
    iA.setTransform(1, 0, 0, 1, 0, 0); iA.clearRect(0, 0, n, n); iA.setTransform(k, 0, 0, k, (R - X) * k, (R - Y) * k); iA.globalAlpha = 1; fn(iA);
    iB.globalCompositeOperation = 'source-over'; iB.clearRect(0, 0, n, n); iB.drawImage(inkA, 0, 0, n, n, 0, 0, n, n); iB.globalCompositeOperation = 'source-in'; iB.fillStyle = '#07060b'; iB.fillRect(0, 0, n, n);
    c.x.clearRect(0, 0, n, n); const b = Math.floor(t / 8) * 1.7, m = QL ? 6 : 4;
    for (let i = 0; i < m; i++) { const a = i * 6.283 / m + b, d = w * k * (.8 + .35 * Math.sin(b * 3 + i * 2.1)); c.x.drawImage(inkB, 0, 0, n, n, Math.cos(a) * d, Math.sin(a) * d, n, n); }
    c.x.drawImage(inkA, 0, 0, n, n, 0, 0, n, n);
  }
  x.drawImage(c.c, X - R, Y - R, z, z);
}
/* Film greni, köşe karartması, ön plan siluetleri */
const grain = (() => { const c = mk(256, 256), x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 18; } x.putImageData(d, 0, 0); return c; })();
let vig = null, grainP = null;
function vignette(VW, VH) {
  if (!vig || vig.w !== VW) { vig = mk(VW / 4, VH / 4); vig.w = VW; const v = vig.getContext('2d'), g = v.createRadialGradient(VW / 8, VH / 8, VH / 11, VW / 8, VH / 8, VW / 6.4); g.addColorStop(0, 'rgba(3,3,8,0)'); g.addColorStop(1, 'rgba(3,3,8,.72)'); v.fillStyle = g; v.fillRect(0, 0, VW / 4, VH / 4); }
  return vig;
}
function finish(x, VW, VH, t, still) {
  vignette(VW, VH);
  x.drawImage(vig, 0, 0, VW, VH); const n = still ? 0 : Math.floor(t / 4), ox = n * 97 % 256, oy = n * 61 % 256; x.save(); x.translate(-ox, -oy); x.fillStyle = grainP || (grainP = x.createPattern(grain, 'repeat')); x.fillRect(ox, oy, VW, VH); x.restore();
}
const foreCache = {};
function fore(x, pi, cx, cy, VW, VH, RH) {
  const W = 1900; if (!foreCache[pi]) {
    const c = foreCache[pi] = mk(W / 2, 330), q = c.getContext('2d'), r = rnd(41 + pi * 13); q.scale(.5, .5); q.filter = 'blur(2px)'; q.strokeStyle = q.fillStyle = PAL[pi].deep; q.lineCap = 'round';
    for (const X of [150, 980, 1540]) { // yerden yükselen otlar ve kırık taş
      for (let k = 0; k < 13; k++) { const a = X + (r() - .5) * 230, h = 34 + r() * 62, l = (r() - .5) * 90; q.lineWidth = 5 + r() * 6; q.beginPath(); q.moveTo(a, 670); q.quadraticCurveTo(a + l * .1, 660 - h * .7, a + l, 660 - h); q.stroke(); if (r() > .6) { q.beginPath(); q.ellipse(a + l, 660 - h, 9, 14, l / 60, 0, 7); q.fill(); } }
      q.beginPath(); q.moveTo(X - 130, 670); q.lineTo(X - 90, 632 - r() * 14); q.lineTo(X - 10, 626 - r() * 12); q.lineTo(X + 60, 645); q.lineTo(X + 120, 670); q.fill();
    }
    for (const X of [520, 1290, 1800]) for (let k = 0; k < 3; k++) { const a = X + k * 34, h = 90 + r() * 150; q.lineWidth = 6; q.setLineDash([12, 11]); q.beginPath(); q.moveTo(a, -8); q.quadraticCurveTo(a + 8, h / 2, a, h); q.stroke(); q.setLineDash([]); }
  }
  let ox = -((cx * 1.35) % W); if (ox > 0) ox -= W; const oy = VH - 615 + (RH > VH ? (1 - cy / (RH - VH)) * 90 : 0); for (; ox < VW; ox += W) x.drawImage(foreCache[pi], ox, oy, W, 660);
}
const fogC = mk(160, 90), fogX = fogC.getContext('2d');
function fog(x, pi, cx, cy, VW, VH, t, a, sp) { const g = glow(PAL[pi].far), out = x; x = fogX; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 160, 90); x.setTransform(160 / VW, 0, 0, 90 / VH, 0, 0); for (let i = 0; i < 6; i++) { const w = 520 + i * 60, X = ((i * 371 + t * (.18 + i * .04) - cx * sp) % (VW + w) + VW + w) % (VW + w) - w; x.drawImage(g, X, VH * (.52 + .07 * (i % 4)) + Math.sin(t / 130 + i) * 14, w, 190); } out.globalAlpha = a; out.drawImage(fogC, 0, 0, VW, VH); out.globalAlpha = 1; }
/* Paralaks sütun sıraları */
const layerCache = {};
function layers(pi) {
  if (layerCache[pi]) return layerCache[pi]; const ks = Object.keys(layerCache); if (ks.length > 2) delete layerCache[ks[0]];
  const P = PAL[pi], H = 760, out = [];
  const sky = mk(8, H), s = sky.getContext('2d'), g = s.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(P.far, '#ffffff', .12)); g.addColorStop(.45, P.far); g.addColorStop(1, P.mid); s.fillStyle = g; s.fillRect(0, 0, 8, H);
  [[200, 26, mix(P.far, P.mid, .38), .12, 190, 560], [300, 44, mix(P.mid, P.far, .12), .28, 170, 610], [450, 70, mix(P.mid, P.near, .75), .5, 130, 680]].forEach(([per, cw, col, spd, top, wl], li) => {
    const W = per * (li ? 4 : 6), c = mk(W * .6, H * .6), x = c.getContext('2d'), r = rnd(99 + li * 7 + pi);
    const lite = mix(P.far, '#ffffff', .25); x.scale(.6, .6);
    const rad = (per - cw) / 2;
    // üst duvar, sonra kemer açıklıkları
    x.fillStyle = col; x.fillRect(0, 0, W, top + rad + 24); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i <= W / per; i++) { x.beginPath(); x.arc(i * per, top + rad + 20, rad, Math.PI, 0); x.lineTo(i * per + rad, top + rad + 30); x.lineTo(i * per - rad, top + rad + 30); x.fill(); }
    x.globalCompositeOperation = 'source-over'; x.fillStyle = col;
    for (let i = 0; i < W / per; i++) {
      const cx = i * per + per / 2;
      x.fillRect(cx - cw / 2, top, cw, wl - top);
      // başlık ve kaide
      const cy = top + rad + 20;
      x.beginPath(); x.moveTo(cx - cw * .85, cy - 6); x.lineTo(cx + cw * .85, cy - 6); x.lineTo(cx + cw * .5, cy + cw * .7); x.lineTo(cx - cw * .5, cy + cw * .7); x.fill();
      x.fillRect(cx - cw * .8, wl - cw * .5, cw * 1.6, cw * .5);
      x.save(); x.globalAlpha = .2; x.fillStyle = lite; x.fillRect(cx - cw / 2, cy + cw * .7, cw * .16, wl - cy - cw * 1.2); x.fillRect(cx - cw * .85, cy - 6, cw * 1.7, 4);
      x.fillStyle = P.deep; x.globalAlpha = .28; x.fillRect(cx + cw * .14, cy + cw * .7, cw * .36, wl - cy - cw * 1.2);
      x.globalAlpha = .16; for (let k = 0; k < 5; k++) x.fillRect(cx - cw / 2, cy + cw + r() * (wl - cy - cw * 2), cw * (.3 + r() * .7), 3);
      // kemer taşları
      x.strokeStyle = lite; x.globalAlpha = .13; x.lineWidth = 5; x.beginPath(); x.arc(i * per, top + rad + 20, rad + 9, Math.PI, 0); x.stroke();
      x.restore();
    }
    // su ve yansıma
    x.save(); x.globalAlpha = .45; x.translate(0, wl * 2); x.scale(1, -1); x.drawImage(c, 0, (wl - 160) * .6, W * .6, 96, 0, wl - 160, W, 160); x.restore();
    const wg = x.createLinearGradient(0, wl, 0, H); wg.addColorStop(0, mix(P.far, P.mid, .5)); wg.addColorStop(1, P.near);
    x.globalAlpha = li ? .62 : .5; x.fillStyle = wg; x.fillRect(0, wl, W, H - wl); x.globalAlpha = .4; x.fillStyle = lite;
    for (let k = 0; k < 40; k++) { const d = r(); x.fillRect(r() * W, wl + d * d * 90, 20 + r() * 60 * (d + .3), 1.5); }
    x.globalAlpha = 1; out.push({ c, W, spd });
  });
  return layerCache[pi] = { sky, out };
}
function drawBG(x, pi, cx, cy, VW, VH, RH, t) {
  const L = layers(pi), k = RH > VH ? cy / (RH - VH) : 0;
  x.drawImage(L.sky, 0, 0, 8, 760, 0, 0, VW, VH);
  L.out.forEach((l, i) => {
    const oy = -(760 - VH) * (.35 + .65 * k); let ox = -((cx * l.spd) % l.W); if (ox > 0) ox -= l.W;
    for (; ox < VW; ox += l.W) x.drawImage(l.c, ox, oy, l.W, 760);
    if (i < (QL > 1 ? 2 : 1)) { // süzülen ışık
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .06 + .015 * Math.sin(t / 90 + i); x.fillStyle = PAL[pi].edge;
      for (let j = 0; j < 3; j++) { const a = ((j * 430 + i * 190 - cx * l.spd * .8) % 1300 + 1300) % 1300 - 150; x.beginPath(); x.moveTo(a, -10); x.lineTo(a + 60 + j * 25, -10); x.lineTo(a - 60 + j * 20, VH); x.lineTo(a - 230, VH); x.fill(); }
      x.restore();
    }
  });
}
/* Oda dokusu: bir kez çizilir */
function paintRoom(R, S) {
  const c = mk(R.W * S, R.H * S), x = c.getContext('2d'), P = PAL[R.def.pal], r = rnd(R.id.charCodeAt(0) * 977); x.scale(S, S);
  const sol = (i, j) => i < 0 || j < 0 || i >= R.w || j >= R.h ? true : R.g[j * R.w + i] === SOLID;
  const get = (i, j) => R.g[j * R.w + i];
  const depth = (i, j) => { for (let d = 1; d < 4; d++) for (let a = -d; a <= d; a++) for (let b = -d; b <= d; b++) if (!sol(i + a, j + b)) return d - 1; return 3; };
  const wob = (x0, y0, x1, y1, a) => { x.beginPath(); x.moveTo(x0, y0); const h = y0 === y1; for (let k = 1; k <= 4; k++) { const u = k / 4, z = k === 4 ? 0 : (r() - .5) * a; x.lineTo(x0 + (x1 - x0) * u + (h ? 0 : z), y0 + (y1 - y0) * u + (h ? z : 0)); } x.stroke(); };
  for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) {
    if (get(i, j) !== SOLID) continue; const d = depth(i, j); x.fillStyle = mix(P.stone, P.deep, Math.min(1, .2 + d * .42)); x.fillRect(i * T, j * T, T + .5, T + .5);
  }
  for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) { // elle yontulmuş, düzensiz taşlar
    if (get(i, j) !== SOLID) continue; const d = depth(i, j); if (d > 1) continue; const X = i * T, Y = j * T;
    for (let q = 0; q < 2; q++) {
      const w = 20 + r() * 17, h = 13 + r() * 5, a = X + r() * (T - w), b = Y + 2 + q * 19, J = () => (r() - .5) * 6, f = r(); if (r() > .74) continue;
      x.beginPath(); x.moveTo(a + J(), b + J() * .5); x.lineTo(a + w + J() * .5, b + J() * .4); x.lineTo(a + w + J() * .5, b + h + J() * .4); x.lineTo(a + J(), b + h); x.closePath();
      x.globalAlpha = (.07 + f * .13) * (d ? .45 : 1); x.fillStyle = f > .45 ? P.edge : '#000'; x.fill(); x.globalAlpha = d ? .3 : .6; x.strokeStyle = P.deep; x.lineWidth = 1.5; x.stroke();
    } x.globalAlpha = 1;
  }
  x.lineCap = 'round';
  for (let j = 0; j < R.h; j++) for (let i = 0; i < R.w; i++) {
    const v = get(i, j), X = i * T, Y = j * T;
    if (v === SOLID) {
      if (!sol(i, j - 1)) {
        x.fillStyle = mix(P.stone, P.edge, .38); for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(X + 4 + k * 8, Y + 3, 5 + r() * 4, 3 + r() * 3.5, 0, 0, 7); x.fill(); }
        x.strokeStyle = P.edge; x.lineWidth = 2.4; x.globalAlpha = .9; wob(X, Y, X + T, Y, 2.4); x.globalAlpha = 1;
        if (r() > .82) { x.fillStyle = P.accent; x.globalAlpha = .6; for (let k = 0; k < 3; k++) x.fillRect(X + 6 + k * 9, Y + 11 + r() * 3, 6, 5); x.globalAlpha = 1; }
        if (r() > .35) for (let k = 0, n = 2 + r() * 6; k < n; k++) { const a = X + r() * T, h = 7 + r() * 17, l = (r() - .5) * 18; x.strokeStyle = mix(P.near, P.edge, r() * .55); x.lineWidth = 1.2 + r() * 1.3; x.beginPath(); x.moveTo(a, Y); x.quadraticCurveTo(a, Y - h * .7, a + l, Y - h); x.stroke(); if (r() > .9) { x.fillStyle = P.accent; x.beginPath(); x.arc(a + l, Y - h, 2.4, 0, 7); x.fill(); } }
      }
      x.strokeStyle = P.edge; x.lineWidth = 2; x.globalAlpha = .38;
      if (!sol(i - 1, j)) wob(X, Y, X, Y + T, 4); if (!sol(i + 1, j)) wob(X + T, Y, X + T, Y + T, 4); x.globalAlpha = 1;
      if (!sol(i, j + 1)) { x.strokeStyle = P.deep; x.lineWidth = 5; wob(X, Y + T - 1, X + T, Y + T - 1, 4); if (r() > .5) for (let k = 0; k < 3; k++) { const a = X + r() * T, h = 12 + r() * r() * 80; x.lineWidth = 1 + r() * 2; x.strokeStyle = mix(P.deep, P.stone, r()); x.beginPath(); x.moveTo(a, Y + T); x.quadraticCurveTo(a + (r() - .5) * 12, Y + T + h * .6, a + (r() - .5) * 9, Y + T + h); x.stroke(); } }
    } else if (v === PLAT) {
      const L = get(i - 1, j) !== PLAT, Rr = get(i + 1, j) !== PLAT;
      x.fillStyle = mix(P.stone, P.edge, .22); x.fillRect(X + (L ? 2 : 0), Y, T - (L ? 2 : 0) - (Rr ? 2 : 0), 13);
      x.fillStyle = P.edge; x.fillRect(X, Y, T, 3); x.fillStyle = P.deep; x.globalAlpha = .5; x.fillRect(X, Y + 10, T, 3); x.globalAlpha = 1;
      if (L || Rr) { x.strokeStyle = mix(P.stone, P.edge, .3); x.lineWidth = 5; x.beginPath(); const a = L ? X + 6 : X + T - 6; x.moveTo(a, Y + 12); x.quadraticCurveTo(a, Y + 30, a + (L ? 18 : -18), Y + 13); x.stroke(); }
    } else if (v === GRILLE) {
      x.fillStyle = P.deep; for (const a of [6, 18, 30]) x.fillRect(X + a, Y, 6, T); x.fillStyle = P.accent; x.globalAlpha = .7; for (const a of [6, 18, 30]) x.fillRect(X + a, Y, 2, T); x.globalAlpha = 1;
      x.fillStyle = P.deep; x.fillRect(X + 2, Y + 17, 36, 6); x.fillStyle = P.accent; x.fillRect(X + 2, Y + 17, 36, 1.5);
    } else if (v === SPIKE) {
      x.fillStyle = P.near; x.globalAlpha = .8; x.fillRect(X, Y + 18, T, 22); x.globalAlpha = 1;
      for (let k = 0; k < 3; k++) { const a = X + k * 13.3 + 6.6, h = 24 + r() * 10; x.fillStyle = mix(P.edge, P.stone, .35); x.beginPath(); x.moveTo(a - 6, Y + T); x.lineTo(a + (r() - .5) * 4, Y + T - h); x.lineTo(a + 6, Y + T); x.fill(); x.fillStyle = '#fff'; x.globalAlpha = .35; x.fillRect(a - 1, Y + T - h + 5, 1.5, h * .5); x.globalAlpha = 1; }
    }
  }
  return c;
}
/* ---- Karakterler ---- */
function flame(x, X, Y, s, ci, t, lean = 0) {
  const [a, b] = FLAMES[ci] || FLAMES[0], w = Math.sin(t / 5) * 2.2 * s, h = (15 + Math.sin(t / 3.3) * 2.5) * s;
  for (const [c, k] of [[a, 1], [b, .55]]) { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y + 3 * s); x.bezierCurveTo(X + 7 * s * k, Y + 1 * s, X + 6 * s * k, Y - 6 * s * k, X + w * k + lean * k, Y - h * k); x.bezierCurveTo(X - 6 * s * k, Y - 6 * s * k, X - 7 * s * k, Y + 1 * s, X, Y + 3 * s); x.fill(); }
}
/* Kılıç: başlangıç noktası kabza, +x yönüne uzanır */
function drawSword(x, L, ci) {
  const c = FLAMES[ci] || FLAMES[0]; x.fillStyle = '#2a1a20'; x.fillRect(-8, -1.8, 11, 3.6); x.fillStyle = '#d9b26a'; x.fillRect(2, -5.5, 3, 11); x.beginPath(); x.arc(-9, 0, 2.6, 0, 7); x.fill();
  x.fillStyle = '#eef4f6'; x.beginPath(); x.moveTo(5, -2.6); x.quadraticCurveTo(L * .6, -5.5, L + 5, 3.5); x.quadraticCurveTo(L * .55, 3.4, 5, 2.6); x.fill();
  x.fillStyle = '#8fa0ac'; x.beginPath(); x.moveTo(5, 0); x.quadraticCurveTo(L * .6, -1.4, L + 5, 3.5); x.quadraticCurveTo(L * .55, 3.4, 5, 2.6); x.fill();
  x.strokeStyle = c[0]; x.lineWidth = 1.3; x.beginPath(); x.moveTo(5, -2.8); x.quadraticCurveTo(L * .6, -5.8, L + 5, 3.5); x.stroke();
}
function drawThrown(x, X, Y, a, ci, t) { x.save(); x.translate(X, Y); x.globalAlpha = .55; const g = glow((FLAMES[ci] || FLAMES[0])[0]); x.drawImage(g, -30, -30, 60, 60); x.globalAlpha = 1; x.rotate(a); if (Math.cos(a) < 0) x.scale(1, -1); x.translate(-20, 0); drawSword(x, 36, ci); x.restore(); }
/* Pelerin (zincir) ve sis her kahraman için ayrı tutulur */
const rigs = new Map;
function rig(key, ax, ay, f, floor, t, fast) {
  let r = rigs.get(key); if (!r || Math.hypot(r.n[0].x - ax, r.n[0].y - ay) > 130) { r = { n: Array.from({ length: 7 }, (_, i) => ({ x: ax - f * i * 2, y: ay + i * 6, px: ax - f * i * 2, py: ay + i * 6 })), m: [], t: -1 }; if (rigs.size > 12) rigs.clear(); rigs.set(key, r); }
  if (r.t === t) return r; const n = r.n, steps = r.t < 0 ? 1 : Math.max(1, Math.min(4, t - r.t)); r.t = t; n[0].x = ax; n[0].y = ay;
  for (let z = 0; z < steps; z++) {
  for (let i = 1; i < 7; i++) { const q = n[i], vx = (q.x - q.px) * .86, vy = (q.y - q.py) * .86; q.px = q.x; q.py = q.y; q.x += vx - f * (.16 + i * .035) + Math.sin(t / 11 + i * .9) * .2; q.y += vy + .42; }
  for (let k = 0; k < 4; k++) for (let i = 1; i < 7; i++) { const a = n[i - 1], b = n[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, e = (d - 6.4) / d; if (i > 1) { a.x += dx * e * .5; a.y += dy * e * .5; b.x -= dx * e * .5; b.y -= dy * e * .5; } else { b.x -= dx * e; b.y -= dy * e; } const lim = ax - f * i * 1.3; if ((b.x - lim) * f > 0) b.x = lim; if (b.y > floor - 1) b.y = floor - 1; }
  for (let q = fast ? 2 : 1; q && r.m.length < 80; q--) { const j = Math.floor(Math.random() * 7); r.m.push({ x: n[j].x + (Math.random() - .5) * 12, y: n[j].y - Math.random() * 8, vx: -f * (.25 + Math.random() * .7), vy: -.1 - Math.random() * .45, t: 0, l: 36 + Math.random() * 40, r: 9 + Math.random() * 9 }); }
  for (const m of r.m) { m.t++; m.x += m.vx; m.y += m.vy; m.vx *= .985; } r.m = r.m.filter(m => m.t < m.l); } return r;
}
/* X = orta, Y = ayak. a: 0 dur 1 koş 2 zıpla 3 düş 4 atıl. armed: kılıç elde mi */
function drawHero(x, X, Y, f, a, ci, t, vx = 0, key = 'me', armed = true) {
  const run = a === 1 ? Math.sin(t / 3) : 0, bob = a === 1 ? Math.abs(run) * 2 : Math.sin(t / 22) * .9, C = CAPES[ci] || CAPES[0], [mist, lite] = FLAMES[ci] || FLAMES[0], lean = a === 1 ? .14 : a === 4 ? .5 : a === 3 ? -.06 : 0;
  const sx = X + f * (Math.sin(lean) * 36 - 3), sy = Y - 38 - bob + (a === 4 ? 7 : 0), r = rig(key, sx, sy, f, a >= 2 ? Y + 40 : Y, t, a === 1 || a === 4), n = r.n;
  // sis
  const g = glow(mist); x.save(); for (const m of r.m) { const k = m.t / m.l, s = m.r * (1 + k * 1.9); x.globalAlpha = (key === 'menu' ? .2 : .4) * Math.min(1, k * 6) * (1 - k); x.drawImage(g, m.x - s, m.y - s * .8, s * 2, s * 1.6); } x.globalAlpha = 1;
  x.restore(); ink(x, X, Y - 26, 78, t, x => {
  // pelerin
  x.save(); const L = [], R = []; for (let i = 0; i < 7; i++) { const p = n[Math.max(0, i - 1)], q = n[Math.min(6, i + 1)], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, w = 5 + i * 1.5; L.push([n[i].x - dy / d * w, n[i].y + dx / d * w]); R.push([n[i].x + dy / d * w, n[i].y - dx / d * w]); }
  const strip = (A, B, col, e) => { x.fillStyle = col; x.beginPath(); x.moveTo(...A[0]); for (let i = 1; i < 7; i++) x.lineTo(...A[i]); const p = A[6], q = B[6], vx = n[6].x - n[5].x, vy = n[6].y - n[5].y; for (let k = 1; k < 6; k++) { const u = k / 6, z = k % 2 ? e : 0; x.lineTo(p[0] + (q[0] - p[0]) * u + vx * z, p[1] + (q[1] - p[1]) * u + vy * z); } for (let i = 6; i >= 0; i--) x.lineTo(...B[i]); x.fill(); };
  strip(L, R, C[0], 1.5); strip(f > 0 ? L : R, n.map(q => [q.x, q.y]), C[1], 1);
  // gövde
  x.translate(X, Y); x.scale(f, 1); if (a === 4) x.translate(0, 5); x.rotate(lean); x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = '#14131c'; x.lineWidth = 5.5; x.beginPath(); if (a >= 2) { x.moveTo(-3, -17); x.lineTo(-7, -9); x.lineTo(-11, -4); x.moveTo(3, -17); x.lineTo(7, -10); x.lineTo(4, -3); } else { x.moveTo(-3, -17); x.lineTo(-3.5 + run * 4, -9); x.lineTo(-4 + run * 9, -2.5); x.moveTo(3, -17); x.lineTo(4 - run * 4, -9); x.lineTo(4 - run * 9, -2.5); } x.stroke();
  x.fillStyle = '#23222f'; x.beginPath(); x.moveTo(-8, -38 - bob); x.lineTo(7, -38 - bob); x.lineTo(6, -24 - bob); x.lineTo(9, -12); x.lineTo(2, -14); x.lineTo(-3, -10); x.lineTo(-9, -13); x.lineTo(-6, -24 - bob); x.fill();
  x.fillStyle = '#8c98a4'; x.beginPath(); x.moveTo(-4, -37 - bob); x.lineTo(8, -37 - bob); x.lineTo(6, -28 - bob); x.lineTo(0, -26 - bob); x.fill(); x.fillStyle = '#c9d3d8'; x.beginPath(); x.moveTo(3, -37 - bob); x.lineTo(8, -37 - bob); x.lineTo(6, -28 - bob); x.fill(); x.fillStyle = '#d9b26a'; x.fillRect(-7, -23 - bob, 14, 2.6);
  // kılıç
  if (armed) { x.save(); x.translate(9, -24 - bob); x.rotate(a === 1 ? 2.75 : a === 4 ? 3.0 : a === 2 ? 2.3 : a === 3 ? -2.5 : .95); drawSword(x, 40, ci); x.restore(); }
  x.strokeStyle = '#2f2d3d'; x.lineWidth = 4.6; x.beginPath(); x.moveTo(3, -34 - bob); x.quadraticCurveTo(10, -31 - bob, 9, -24 - bob); x.stroke();
  // kukuleta: sivri ucu arkaya sarkar
  const by = -bob; x.fillStyle = C[1]; x.beginPath(); x.moveTo(9, -40 + by); x.quadraticCurveTo(13, -52 + by, 3, -57 + by); x.quadraticCurveTo(-8, -60 + by, -19, -50 + by + Math.sin(t / 14) * 1.5); x.quadraticCurveTo(-11, -49 + by, -11, -37 + by); x.quadraticCurveTo(0, -33 + by, 9, -40 + by); x.fill();
  x.fillStyle = C[0]; x.beginPath(); x.moveTo(3, -57 + by); x.quadraticCurveTo(-8, -60 + by, -19, -50 + by + Math.sin(t / 14) * 1.5); x.quadraticCurveTo(-9, -51 + by, -6, -36 + by); x.lineTo(-11, -37 + by); x.quadraticCurveTo(-10, -34 + by, 7, -36 + by); x.lineTo(0, -40 + by); x.quadraticCurveTo(-2, -51 + by, 3, -57 + by); x.fill();
  x.fillStyle = '#06060b'; x.beginPath(); x.ellipse(5.4, -46 + by, 5, 7, -.15, 0, 7); x.fill();
  x.globalAlpha = .8; x.drawImage(g, 0, -53 + by, 14, 12); x.globalAlpha = 1; x.fillStyle = lite; x.beginPath(); x.moveTo(2.5, -48.5 + by); x.lineTo(10, -46.6 + by); x.lineTo(9.6, -44.8 + by); x.lineTo(4, -46 + by); x.fill();
  // omuzluk
  x.fillStyle = '#5d6874'; x.beginPath(); x.ellipse(-3, -36 + by, 7.5, 5, -.25, 0, 7); x.fill(); x.fillStyle = '#c9d3d8'; x.beginPath(); x.ellipse(-2, -38 + by, 5.5, 2, -.25, 0, 7); x.fill();
  x.restore(); }, 1.7, 'h' + key, 1, f * 100 + a * 10 + (armed ? 1 : 0) + ci * 1000);
}
function drawSlash(x, X, Y, f, dir, k, ci, id = 0) { // k 0..1
  const [a, b] = FLAMES[ci] || FLAMES[0]; x.save(); x.translate(X, Y - 24);
  if (dir === 1) x.rotate(-Math.PI / 2); else if (dir === 2) x.rotate(Math.PI / 2); else x.scale(f, 1);
  if (dir && f < 0) x.scale(1, -1); if (id % 2) x.scale(1, -1);
  const e = 1 - Math.pow(1 - Math.min(1, k * 2.4), 2), al = 1 - Math.max(0, k - .3) / .7, a0 = -1.55, a1 = a0 + 2.9 * e;
  x.globalAlpha = al * .85; x.fillStyle = a; x.beginPath(); x.arc(2, 0, 80, a0, a1); x.arc(-20, 0, 74, a1 * .93, a0, true); x.fill();
  x.globalAlpha = al; x.fillStyle = b; x.beginPath(); x.arc(2, 0, 80, a0 + .35, a1); x.arc(-5, 0, 80, a1, a0 + .35, true); x.fill();
  x.rotate(a1); x.translate(12, 0); if (id % 2) x.scale(1, -1); drawSword(x, 54, ci); x.restore();
}
function drawEnemy(x, e, t, P) {
  if (e.k === 'golge') { // oyuncunun beyaz yansıması
    if (e.st === 'gone') return; const k = 1.45, air = e.st === 'drop' || e.st === 'hang'; x.save(); x.scale(k, k); if (e.st === 'swap') x.globalAlpha = Math.min(1, e.t / 8);
    const w = e.st.endsWith('W') ? Math.sin(t * 1.4) * 1.2 : 0; drawHero(x, (e.x + e.w / 2) / k + w, (e.y + e.h) / k, e.f, air ? 3 : e.st === 'slash' ? 4 : e.st === 'idle' && Math.abs(e.x - (e.lx || e.x)) > .4 ? 1 : 0, 5, t, 0, 'golge', e.st !== 'slash' && e.st !== 'throw'); e.lx = e.x;
    if (e.st === 'slash') drawSlash(x, (e.x + e.w / 2) / k, (e.y + e.h) / k, e.f, 0, Math.min(.98, e.t / 16), 5, 0);
    if (e.fl > 0) { x.globalAlpha = .5; x.drawImage(glow('#ff4a5a'), (e.x + e.w / 2) / k - 34, e.y / k - 10, 68, 68); } x.restore(); return;
  }
  const big = e.w > 45; ink(x, e.x + e.w / 2, e.y + e.h / 2, big ? 200 : 62, t + e.i * 5, x => enemyArt(x, e, t, P), big ? 2.4 : 1.8, 'e' + e.i, big ? 1 : 2, e.st + e.f + (e.fl > 0)); }
function enemyArt(x, e, t, P) {
  const cx = e.x + e.w / 2, fy = e.y + e.h; x.save(); x.translate(cx, fy); x.scale(e.f || 1, 1);
  const hot = e.fl > 0, C = (c) => hot ? '#fff6e0' : c;
  if (e.k === 'damla') {
    const s = 1 + Math.sin(t / 8 + e.i) * .09; x.scale(1 / s, s); x.fillStyle = C('#14303a'); x.beginPath(); x.moveTo(-20, 0); x.bezierCurveTo(-24, -20, -8, -30, 2, -34); x.bezierCurveTo(4, -26, 22, -22, 20, 0); x.fill();
    x.fillStyle = C('#4f8f97'); x.beginPath(); x.ellipse(-8, -14, 4, 8, .4, 0, 7); x.fill(); x.fillStyle = '#e8f6da'; x.beginPath(); x.arc(9, -13, 4, 0, 7); x.fill(); x.fillStyle = '#0a1418'; x.beginPath(); x.arc(10.5, -13, 1.8, 0, 7); x.fill();
  } else if (e.k === 'kurum') {
    x.fillStyle = C('#1a1420'); x.strokeStyle = C('#1a1420'); x.lineWidth = 3; for (let k = -2; k < 3; k++) { x.beginPath(); x.moveTo(k * 6, -16); x.quadraticCurveTo(k * 7 + Math.sin(t / 9 + k) * 6, -4, k * 6 + Math.sin(t / 9 + k + 1) * 8, 10); x.stroke(); }
    x.beginPath(); x.arc(0, -20, 18, Math.PI, 0); x.quadraticCurveTo(14, -10, 9, -15); x.quadraticCurveTo(0, -8, -9, -15); x.quadraticCurveTo(-14, -10, -18, -20); x.fill();
    x.fillStyle = C('#5b4468'); x.beginPath(); x.ellipse(-6, -30, 5, 3, -.5, 0, 7); x.fill(); x.fillStyle = '#ffcf6b'; x.fillRect(1, -23, 4, 5); x.fillRect(9, -23, 4, 5);
  } else if (e.k === 'nobetci') {
    const w = e.st === 'wind', c = e.st === 'charge', st = e.st === 'walk' ? Math.sin(t / 7) * 5 : c ? Math.sin(t / 2) * 9 : 0; if (w) x.translate(Math.sin(t) * 1.5 - 4, 0); if (c) x.rotate(.14);
    x.fillStyle = C('#4a4f52'); x.fillRect(-13 + st, -12, 10, 12); x.fillRect(3 - st, -12, 10, 12);
    x.fillStyle = C('#b9b5a4'); x.beginPath(); x.moveTo(-19, -10); x.lineTo(-15, -52); x.lineTo(15, -52); x.lineTo(19, -10); x.fill(); x.fillStyle = C('#85857a'); x.fillRect(-15, -52, 9, 42); for (const a of [-3, 4, 11]) x.fillRect(a, -48, 2.5, 36);
    x.fillStyle = C('#d6d0ba'); x.fillRect(-23, -66, 46, 9); x.beginPath(); x.moveTo(-17, -57); x.lineTo(17, -57); x.lineTo(13, -46); x.lineTo(-13, -46); x.fill();
    x.fillStyle = w || c ? '#ff5b3a' : '#2b1b20'; x.beginPath(); x.ellipse(7, -36, 5, w || c ? 5 : 3, 0, 0, 7); x.fill();
  } else if (e.k === 'agiz') {
    x.scale(e.f || 1, 1); x.fillStyle = C('#8f8f84'); x.beginPath(); x.moveTo(-22, -40); x.lineTo(22, -40); x.lineTo(16, -12); x.quadraticCurveTo(0, 6, -16, -12); x.fill(); x.fillStyle = C('#c6c1ad'); x.beginPath(); x.arc(-9, -27, 6, 0, 7); x.arc(9, -27, 6, 0, 7); x.fill();
    x.fillStyle = e.t > 85 ? '#ff5b3a' : '#20272b'; x.beginPath(); x.arc(-9, -26, 2.6, 0, 7); x.arc(9, -26, 2.6, 0, 7); x.fill(); x.fillStyle = '#152a33'; x.beginPath(); x.ellipse(0, -10, 8, e.t > 85 ? 8 : 4, 0, 0, 7); x.fill();
  } else if (e.k === 'zip') { // sıçrayan taş kurbağa
    const air = e.st === 'air', q = e.st === 'crouch' ? .72 : air ? 1.12 : 1 + Math.sin(t / 12 + e.i) * .04; x.scale(2 - q > 1.2 ? 1.18 : 1, q);
    x.fillStyle = C('#3a4a3c'); x.beginPath(); x.ellipse(-13, -6, 9, air ? 10 : 6, -.4, 0, 7); x.ellipse(13, -6, 8, air ? 10 : 6, .4, 0, 7); x.fill(); x.fillStyle = C('#6f8568'); x.beginPath(); x.moveTo(-19, -4); x.bezierCurveTo(-22, -24, -8, -30, 4, -28); x.bezierCurveTo(20, -27, 22, -10, 17, -3); x.fill();
    x.fillStyle = C('#a9bd94'); x.beginPath(); x.ellipse(3, -7, 12, 5, 0, 0, 7); x.fill(); x.fillStyle = C('#6f8568'); x.beginPath(); x.arc(8, -29, 6.5, 0, 7); x.fill(); x.fillStyle = '#ffd86b'; x.beginPath(); x.arc(9, -29, 4, 0, 7); x.fill(); x.fillStyle = '#120f14'; x.fillRect(6, -30, 7, 2.2);
  } else if (e.k === 'okcu') { // taş okçu
    const w = e.t > 85; x.fillStyle = C('#5b4a63'); x.beginPath(); x.moveTo(-15, 0); x.quadraticCurveTo(-15, -36, -6, -44); x.lineTo(8, -44); x.quadraticCurveTo(14, -30, 14, 0); x.fill(); x.fillStyle = C('#8a7596'); x.beginPath(); x.moveTo(3, -44); x.lineTo(8, -44); x.quadraticCurveTo(14, -30, 14, 0); x.lineTo(6, 0); x.fill();
    x.fillStyle = C('#c9bda6'); x.beginPath(); x.ellipse(2, -51, 10, 11, 0, 0, 7); x.fill(); x.fillStyle = C('#3a2c42'); x.beginPath(); x.arc(0, -54, 12, Math.PI * .95, Math.PI * 1.95); x.fill(); x.fillStyle = w ? '#ff5b3a' : '#20151f'; x.beginPath(); x.ellipse(7, -51, 3, w ? 3.4 : 2, 0, 0, 7); x.fill();
    x.strokeStyle = C('#d9a35a'); x.lineWidth = 3.5; x.beginPath(); x.arc(9, -28, 19, -1.25, 1.25); x.stroke(); x.strokeStyle = '#efe6d2'; x.lineWidth = 1.2; const pl = w ? -8 : 13; x.beginPath(); x.moveTo(15, -46); x.lineTo(pl, -28); x.lineTo(15, -10); x.stroke(); if (w) { x.strokeStyle = '#a8e6df'; x.lineWidth = 3; x.beginPath(); x.moveTo(pl, -28); x.lineTo(32, -28); x.stroke(); }
  } else if (e.k === 'sandik') { // dişli dev sandık
    const mad = e.hp < e.mh * .5, open = e.st === 'bite' ? .1 + Math.abs(Math.sin(e.t / 3)) * .5 : e.st === 'coin' || e.st === 'rain' ? .62 : e.st.endsWith('W') ? .3 : e.st === 'stun' ? .5 : .07 + Math.sin(t / 20) * .03; if (e.st.endsWith('W')) x.translate(Math.sin(t * 1.4) * 3, 0); if (e.st === 'hop') x.scale(.95, 1.06);
    x.fillStyle = C('#2a1a20'); for (const a of [-40, -14, 14, 40]) { x.beginPath(); x.ellipse(a, -5, 8, 7 + Math.sin(t / 6 + a) * 1.5, 0, 0, 7); x.fill(); }
    x.fillStyle = C('#5b2f2a'); x.fillRect(-55, -50, 110, 44); x.fillStyle = C('#8a4a34'); x.fillRect(-55, -50, 110, 10); x.fillStyle = C('#e0b04f'); for (const a of [-55, -6, 43]) x.fillRect(a, -50, 12, 44); x.fillStyle = '#1a0a10'; x.fillRect(-49, -58, 98, 9);
    x.fillStyle = C('#f0e6d0'); for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(-48 + k * 12, -49); x.lineTo(-42 + k * 12, -62); x.lineTo(-36 + k * 12, -49); x.fill(); }
    x.save(); x.translate(-55, -54); x.rotate(-open); x.fillStyle = '#1a0a10'; x.fillRect(4, -8, 102, 10); x.fillStyle = C('#f0e6d0'); for (let k = 0; k < 8; k++) { x.beginPath(); x.moveTo(8 + k * 12, -4); x.lineTo(14 + k * 12, 9); x.lineTo(20 + k * 12, -4); x.fill(); }
    x.fillStyle = C('#74402f'); x.beginPath(); x.moveTo(0, -4); x.lineTo(0, -18); x.quadraticCurveTo(4, -44, 55, -44); x.quadraticCurveTo(106, -44, 110, -18); x.lineTo(110, -4); x.fill(); x.fillStyle = C('#e0b04f'); x.fillRect(0, -9, 110, 6); for (const a of [2, 49, 96]) x.fillRect(a, a === 49 ? -44 : -36, 12, 36);
    x.fillStyle = '#140a10'; x.beginPath(); x.ellipse(34, -24, 8, 7, 0, 0, 7); x.ellipse(80, -24, 8, 7, 0, 0, 7); x.fill(); x.fillStyle = e.st === 'stun' ? '#8a8f80' : mad ? '#ff4a2e' : '#ffe08a'; x.beginPath(); x.arc(37, -24, 3.6, 0, 7); x.arc(83, -24, 3.6, 0, 7); x.fill(); x.restore();
  } else if (e.k === 'bas') {
    // Baş aşağı duran yaralı sütun başı: çene yukarıda
    const w = e.st.endsWith('W'); if (w) x.translate(Math.sin(t * 1.3) * 3, 0); if (e.st === 'roll') { x.translate(0, -55); x.rotate((e.x * (e.f || 1)) / 55); x.translate(0, 55); }
    if (e.st === 'slamW') x.scale(1.08, .88); if (e.st === 'stun') x.rotate(Math.sin(t / 6) * .05);
    const g = x.createLinearGradient(-55, 0, 55, 0); g.addColorStop(0, C('#6f6a63')); g.addColorStop(.45, C('#cfc6b0')); g.addColorStop(1, C('#ece2c8')); x.fillStyle = g;
    x.beginPath(); x.moveTo(-50, -8); x.bezierCurveTo(-64, -46, -56, -88, -30, -106); x.quadraticCurveTo(0, -118, 28, -106); x.bezierCurveTo(56, -88, 64, -46, 50, -8); x.quadraticCurveTo(0, 6, -50, -8); x.fill();
    x.strokeStyle = C('#4b6f66'); x.lineWidth = 9; x.lineCap = 'round'; for (let k = 0; k < 8; k++) { const a = -49 + k * 14; x.beginPath(); x.moveTo(a, -12); x.bezierCurveTo(a - 8, -4, a + 9 + Math.sin(t / 10 + k) * 4, 2, a + 2, -26 - (k % 2) * 6); x.stroke(); }
    const mad = e.hp < e.mh * .5; x.fillStyle = '#1c1118'; x.beginPath(); x.ellipse(-20, -48, 12, 8, .15, 0, 7); x.ellipse(22, -48, 12, 8, -.15, 0, 7); x.fill(); x.fillStyle = e.st === 'stun' ? '#8a8f80' : mad ? '#ff4a2e' : '#ffc35c'; x.beginPath(); x.arc(-18, -48, 4.5, 0, 7); x.arc(24, -48, 4.5, 0, 7); x.fill();
    x.fillStyle = C('#a0967f'); x.beginPath(); x.moveTo(-5, -50); x.lineTo(9, -50); x.lineTo(12, -70); x.lineTo(-7, -70); x.fill(); x.fillStyle = '#1c1118'; x.beginPath(); x.ellipse(2, -86, 17, e.st.startsWith('spit') ? 11 : 4, 0, 0, 7); x.fill();
    x.strokeStyle = '#5a5248'; x.lineWidth = 2; x.beginPath(); x.moveTo(-40, -92); x.lineTo(-28, -76); x.lineTo(-34, -62); if (mad) { x.moveTo(44, -80); x.lineTo(30, -66); x.lineTo(38, -28); } x.stroke();
  } else if (e.k === 'bekci') {
    let sink = 0; if (e.st === 'dive') sink = Math.min(1, e.t / 24); if (e.st === 'under') sink = 1; if (e.st === 'rise') sink = Math.max(0, 1 - e.t / 16);
    if (sink >= 1) { x.fillStyle = '#9fd0d6'; for (let k = 0; k < 6; k++) { x.globalAlpha = .6; x.beginPath(); x.arc(Math.sin(k * 9 + t / 6) * 26, -4 - ((t * 1.3 + k * 9) % 26), 3 + k % 3, 0, 7); x.fill(); } x.restore(); return; }
    x.beginPath(); x.rect(-220, -260, 440, 260); x.clip(); x.translate(0, sink * 150);
    const b = Math.sin(t / 26) * 3, arm = e.st === 'thrustW' ? -26 : e.st === 'thrust' ? 58 : 0, hi = e.st === 'rain' || e.st === 'snuff' || e.st === 'spiral';
    x.fillStyle = C('#0b1219'); x.beginPath(); x.moveTo(-14, -112 + b); x.bezierCurveTo(-46, -70, -40, -20, -54, 0); x.lineTo(-30, -9); x.lineTo(-12, 0); x.lineTo(6, -9); x.lineTo(22, 0); x.lineTo(44, -6); x.bezierCurveTo(34, -40, 40, -80, 16, -112 + b); x.fill();
    x.fillStyle = C('#2e4152'); x.beginPath(); x.moveTo(16, -112 + b); x.bezierCurveTo(40, -80, 34, -40, 44, -6); x.lineTo(30, -4); x.bezierCurveTo(24, -50, 24, -80, 6, -110 + b); x.fill();
    // baş: içi boş, camsız fener
    x.strokeStyle = C('#9a7b46'); x.lineWidth = 5; x.strokeRect(-17, -152 + b, 36, 38); x.fillStyle = C('#9a7b46'); x.beginPath(); x.moveTo(-23, -152 + b); x.lineTo(1, -172 + b); x.lineTo(25, -152 + b); x.fill(); x.fillStyle = '#04070a'; x.fillRect(-14, -149 + b, 30, 32);
    x.fillStyle = e.hp < e.mh * .5 ? '#ff4a5a' : '#bfeaf0'; x.beginPath(); x.arc(5 + Math.sin(t / 30) * 4, -133 + b, 3.5, 0, 7); x.fill();
    // asa
    x.save(); x.translate(20 + arm, hi ? -96 : -62 + b); if (hi) x.rotate(-1.35); x.strokeStyle = C('#9a7b46'); x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(-70, 0); x.lineTo(96, 0); x.moveTo(96, -14); x.lineTo(96, 14); x.stroke(); x.fillStyle = C('#dfe9e6'); for (const q of [-14, 0, 14]) { x.beginPath(); x.moveTo(96, q - 4); x.lineTo(126, q); x.lineTo(96, q + 4); x.fill(); } x.restore();
    x.strokeStyle = C('#0b1219'); x.lineWidth = 10; x.beginPath(); x.moveTo(8, -92 + b); x.lineTo(20 + arm * .8, hi ? -104 : -64 + b); x.stroke();
  }
  x.restore();
}
function drawLamp(x, X, Y, lit, t, kind) {
  x.fillStyle = kind === 'muhur' ? '#c9515c' : '#b98a4a'; x.fillRect(X - 3, Y - 44, 6, 44); x.fillRect(X - 12, Y - 5, 24, 5); x.beginPath(); x.moveTo(X - 16, Y - 54); x.lineTo(X + 16, Y - 54); x.quadraticCurveTo(X + 12, Y - 40, X, Y - 40); x.quadraticCurveTo(X - 12, Y - 40, X - 16, Y - 54); x.fill();
  x.fillStyle = '#f2d69a'; x.fillRect(X - 16, Y - 55, 32, 2.5); if (kind === 'muhur') { x.fillStyle = '#f6d3c0'; x.beginPath(); x.arc(X, Y - 26, 6, 0, 7); x.fill(); }
  if (lit) flame(x, X, Y - 56, 1.5, 4, t); else { x.fillStyle = '#2b2026'; x.fillRect(X - 1, Y - 60, 2, 6); }
}
function drawThing(x, o, t) { const big = o.k === 'buyuk' || o.k === 'son'; ink(x, o.x, o.y - (big ? 90 : 42), big ? 110 : 64, t + o.i * 5, x => thingArt(x, o, t), 1.7, 't' + o.i, 5, o.lit); }
function thingArt(x, o, t) {
  const X = o.x, Y = o.y;
  if (o.k === 'lamba' || o.k === 'muhur') drawLamp(x, X, Y, o.lit, t + o.i * 13, o.k);
  else if (o.k === 'bench') { // şadırvan
    x.fillStyle = '#d8cfb6'; x.fillRect(X - 46, Y - 24, 92, 24); x.fillStyle = '#a89c82'; for (let k = 0; k < 5; k++) x.fillRect(X - 42 + k * 18, Y - 19, 12, 15); x.fillStyle = '#f3ecd6'; x.fillRect(X - 50, Y - 29, 100, 6);
    x.fillStyle = '#5fb3a6'; x.fillRect(X - 44, Y - 32, 88, 3); x.fillStyle = '#d8cfb6'; x.fillRect(X - 5, Y - 66, 10, 38); x.beginPath(); x.ellipse(X, Y - 62, 22, 6, 0, 0, 7); x.fill(); x.strokeStyle = '#a8e6df'; x.lineWidth = 2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(X + s * 18, Y - 60); x.quadraticCurveTo(X + s * 34, Y - 54 + Math.sin(t / 5) * 1.5, X + s * 34, Y - 32); x.stroke(); }
  } else if (o.k === 'npc') { // Sakabaşı
    const b = Math.sin(t / 28) * 1.5; x.fillStyle = '#5a3142'; x.beginPath(); x.moveTo(X - 20, Y); x.quadraticCurveTo(X - 20, Y - 40, X - 6, Y - 44 + b); x.lineTo(X + 8, Y - 44 + b); x.quadraticCurveTo(X + 20, Y - 38, X + 18, Y); x.fill();
    x.fillStyle = '#c98b54'; x.beginPath(); x.moveTo(X - 7, Y - 82 + b); x.lineTo(X + 7, Y - 82 + b); x.lineTo(X + 6, Y - 74 + b); x.quadraticCurveTo(X + 24, Y - 58, X + 9, Y - 42 + b); x.lineTo(X - 9, Y - 42 + b); x.quadraticCurveTo(X - 24, Y - 58, X - 6, Y - 74 + b); x.fill(); x.strokeStyle = '#c98b54'; x.lineWidth = 3; x.beginPath(); x.arc(X + 15, Y - 69 + b, 7, 3.6, 7.4); x.stroke();
    x.fillStyle = '#2a1218'; x.beginPath(); x.arc(X - 9, Y - 58 + b, 2.6, 0, 7); x.arc(X - 1, Y - 58 + b, 2.6, 0, 7); x.fill(); x.strokeStyle = '#efe3c8'; x.lineWidth = 2; x.beginPath(); x.moveTo(X - 14, Y - 50 + b); x.quadraticCurveTo(X - 5, Y - 44, X + 4, Y - 50 + b); x.stroke();
  } else if (o.k === 'tas') { x.fillStyle = '#cfc6ae'; x.beginPath(); x.moveTo(X - 16, Y); x.lineTo(X - 16, Y - 42); x.arc(X, Y - 42, 16, Math.PI, 0); x.lineTo(X + 16, Y); x.fill(); x.fillStyle = '#8d8470'; x.fillRect(X + 10, Y - 42, 6, 42); x.fillStyle = '#6a604f'; for (let k = 0; k < 4; k++) x.fillRect(X - 9, Y - 40 + k * 8, 16 - (k % 2) * 5, 2.5); }
  else if (o.k === 'testi') { const b = Math.sin(t / 20) * 3 - 4; x.fillStyle = '#d9784a'; x.beginPath(); x.moveTo(X - 5, Y - 34 + b); x.lineTo(X + 5, Y - 34 + b); x.quadraticCurveTo(X + 18, Y - 18 + b, X + 5, Y + b); x.lineTo(X - 5, Y + b); x.quadraticCurveTo(X - 18, Y - 18 + b, X - 5, Y - 34 + b); x.fill(); x.fillStyle = '#ffd9a0'; x.fillRect(X - 11, Y - 20 + b, 22, 4); }
  else if (o.k === 'cini') { for (let k = 0; k < 6; k++) { x.fillStyle = ['#5fb3a6', '#f0b98a', '#e9e2cf'][k % 3]; x.save(); x.translate(X + (k - 2.5) * 8, Y - 5 - (k % 2) * 6); x.rotate(k); x.fillRect(-5, -5, 10, 10); x.restore(); } }
  else if (o.k === 'item') { const b = Math.sin(t / 18) * 4; x.fillStyle = '#d8cfb6'; x.fillRect(X - 20, Y - 22, 40, 22); x.fillStyle = '#a89c82'; x.fillRect(X - 25, Y - 27, 50, 6); if (o.n === 'kor') { x.save(); x.translate(X, Y - 82 + b); x.rotate(Math.PI / 2); x.globalAlpha = .5; x.drawImage(glow('#5fd4ff'), -20, -45, 90, 90); x.globalAlpha = 1; drawSword(x, 44, 0); x.restore(); } else if (o.n === 'duvar') { x.strokeStyle = '#eef4f6'; x.lineWidth = 5; x.lineCap = 'round'; for (const a of [-11, 0, 11]) { x.beginPath(); x.moveTo(X + a - 4, Y - 70 + b); x.quadraticCurveTo(X + a + 9, Y - 58 + b, X + a, Y - 38 + b); x.stroke(); } } else { x.fillStyle = '#e4f6f2'; for (const [a, c, r] of [[-9, 0, 9], [7, 2, 10], [0, -9, 10]]) { x.beginPath(); x.arc(X + a, Y - 52 + c + b, r, 0, 7); x.fill(); } } }
  else if (o.k === 'buyuk' || o.k === 'son') { x.fillStyle = '#9a7b46'; x.fillRect(X - 7, Y - 90, 14, 90); x.fillRect(X - 34, Y - 9, 68, 9); x.beginPath(); x.moveTo(X - 46, Y - 112); x.lineTo(X + 46, Y - 112); x.quadraticCurveTo(X + 30, Y - 80, X, Y - 80); x.quadraticCurveTo(X - 30, Y - 80, X - 46, Y - 112); x.fill(); x.fillStyle = '#f2d69a'; x.fillRect(X - 46, Y - 114, 92, 4); if (o.lit) flame(x, X, Y - 116, 4.5, 4, t); }
}
/* ---- Ses ---- */
const Snd = {
  on: true, ac: null, boss: false,
  init() {
    if (this.ac) { this.ac.resume(); return; }
    try {
      const A = this.ac = new (window.AudioContext || window.webkitAudioContext)(), m = this.m = A.createGain(); m.gain.value = this.on ? .5 : 0; m.connect(A.destination);
      const d = A.createDelay(1), fb = A.createGain(); d.delayTime.value = .42; fb.gain.value = .45; d.connect(fb); fb.connect(d); d.connect(m); this.echo = d;
      const n = this.nb = A.createBuffer(1, A.sampleRate, A.sampleRate), q = n.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; const dg = A.createGain(); dg.gain.value = .09; lp.connect(dg); dg.connect(m);
      for (const f of [73.4, 110, 73.9]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
      const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = .06; lg.gain.value = 130; l.connect(lg); lg.connect(lp.frequency); l.start();
      this.next = A.currentTime + 1; this.step = 0; this.note = 3; setInterval(() => this.tick(), 120);
    } catch (e) { this.ac = null; }
  },
  tick() {
    const A = this.ac; if (!A || A.state !== 'running') return; if (this.next < A.currentTime - 1) this.next = A.currentTime;
    const sc = [146.8, 155.6, 185, 196, 220, 233.1, 261.6, 293.7, 311.1, 370];
    while (this.next < A.currentTime + .3) {
      const bt = this.boss ? .16 : .36, s = this.step++;
      if (this.boss) { if ([0, 3, 6, 10, 12].includes(s % 16)) this.tone(90, 45, .18, 'sine', .5, this.next); if (s % 4 === 2) this.noise(.05, 3000, .06, this.next); if (s % 2 === 0) this.tone(sc[[0, 1, 0, 2, 0, 3, 2, 1][(s >> 1) % 8]], 0, .14, 'triangle', .1, this.next, 1); }
      else if (Math.random() < (s % 4 ? .22 : .6)) { this.note = Math.max(0, Math.min(9, this.note + Math.round(Math.random() * 4 - 2))); this.tone(sc[this.note], 0, 1.1, 'triangle', .075, this.next, 1); }
      this.next += bt;
    }
  },
  tone(a, b, d, ty, v, t, echo) { const A = this.ac; if (!A) return; t = t || A.currentTime; const o = A.createOscillator(), g = A.createGain(); o.type = ty; o.frequency.setValueAtTime(a, t); if (b) o.frequency.exponentialRampToValueAtTime(b, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.m); if (echo) g.connect(this.echo); o.start(t); o.stop(t + d + .05); },
  noise(d, f, v, t) { const A = this.ac; if (!A) return; t = t || A.currentTime; const s = A.createBufferSource(), q = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.nb; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q); q.connect(g); g.connect(this.m); s.start(t, Math.random() * .5, d + .05); },
  p(n) {
    if (!this.ac) return; const S = this;
    ({ jump() { S.tone(260, 420, .1, 'sine', .12); }, jump2() { S.noise(.2, 1800, .2); S.tone(320, 620, .15, 'sine', .12); }, land() { S.noise(.07, 300, .25); }, dash() { S.noise(.18, 900, .3); }, slash() { S.noise(.1, 2600, .22); }, hit() { S.noise(.09, 900, .5); S.tone(210, 80, .12, 'square', .1); }, kill() { S.noise(.3, 500, .5); S.tone(300, 50, .35, 'triangle', .22); }, hurt() { S.tone(180, 60, .3, 'sawtooth', .22); S.noise(.2, 400, .4); }, throw() { S.tone(400, 900, .14, 'triangle', .14); }, swap() { S.tone(900, 220, .2, 'triangle', .2); S.noise(.2, 1500, .3); }, fizz() { S.noise(.12, 4000, .1); }, lamp() { S.tone(440, 0, .5, 'triangle', .14, 0, 1); S.tone(660, 0, .7, 'triangle', .1, 0, 1); }, get() { [294, 370, 440, 587].forEach((f, i) => S.tone(f, 0, .6, 'triangle', .14, S.ac.currentTime + i * .1, 1)); }, coin() { S.tone(1250 + Math.random() * 300, 0, .08, 'sine', .05); }, nova() { S.noise(.5, 700, .7); S.tone(120, 500, .3, 'sawtooth', .15); }, boom() { S.tone(90, 30, .5, 'sine', .7); S.noise(.3, 200, .6); }, spit() { S.noise(.14, 700, .25); S.tone(240, 140, .12, 'sine', .12); }, talk() { S.tone(180 + Math.random() * 90, 0, .09, 'square', .05); }, dead() { [294, 233, 196, 147].forEach((f, i) => S.tone(f, 0, .8, 'triangle', .16, S.ac.currentTime + i * .18, 1)); } })[n]?.();
  }
};
