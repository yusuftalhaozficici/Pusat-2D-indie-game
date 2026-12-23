/* Pusat: oyun döngüsü, dövüş, çok oyunculu, arayüz */
{
const $ = id => document.getElementById(id), cv = $('g'), X = cv.getContext('2d', { alpha: false });
const VH = 540; let VW = 960, S = 1;
const TXT = {
  l1: ['Kazınmış yazı', ['“Burada yatan, sisle doğdu ve kılıcıyla gömüldü. Uyandırmayın.”']],
  l2: ['Parmaklık üstündeki yazı', ['“Demir seni durdurur, kılıcını durduramaz.”', 'Sağ üstteki geçit Su Kemeri’ne çıkıyor.']],
  l3: ['Kırık levha', ['“Ustalar başı ters koydular ki kimseye bakamasın. O da beklemeyi öğrendi.”']],
  l4: ['Yanık not', ['“Buradan ötesi Işıksız. Üç kırmızı mühür ateşini yakmadan kapı açılmaz.”']],
  l6: ['Tezgâh üstündeki not', ['“Çarşı batınca herkes kaçtı. Sandık Ağa kaçmadı, malını yemeye başladı.”']],
  l7: ['Kule defteri', ['“Çanlar üç ateşle uyanır. Çanlar uyanınca pus kalbini açar.”']],
  l8: ['Duvar yazısı', ['“Kılıcı yukarı fırlatan, yukarı gider. Unutma.”']],
  l5: ['Eski levha', ['“Kör Bekçi gözlerini kendi verdi. Gömdüğü savaşçının kalktığını görmek istemedi.”']]
};
const KEYS = [['Yürü', 'A D / ← →'], ['Zıpla', 'Boşluk / Z'], ['Vur (yukarı/aşağı ile yönlü)', 'J / X'], ['Atıl', 'Shift / L'], ['Kılıcı fırlat, tekrar bas: yanına ışınlan', 'K / C'], ['Sis patlaması (3 pus, isabette 1 can)', 'U / V'], ['Konuş, dinlen, oku', 'E'], ['Raftan aşağı in', 'Aşağı + Zıpla'], ['Mola ve harita', 'Esc / M'], ['Sesi kapat', 'N'], ['FPS göster', 'F']];
$('keys').innerHTML = KEYS.map(k => `<div><span>${k[0]}</span><b>${k[1]}</b></div>`).join('');
const WF = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'boss1', 'boss2', 'boss3', 'boss4', 'ates'], AB = ['kor', 'buhar', 'duvar'], BOSS = { bas: 'boss1', bekci: 'boss2', sandik: 'boss3', golge: 'boss4' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- Kayıt ---- */
const fresh = () => ({ mh: 5, ab: {}, fl: {}, sh: 0, dmg: 0, tank: 0, bench: null, seen: { A: 1 }, time: 0, deaths: 0, done: 0 });
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
let G = store.get('sonkandil1') || null, prefs = store.get('sonkandil-ayar') || { n: '', c: 0, snd: true }; QL = prefs.gfx === 'yuksek' ? 2 : 1;
const fix = g => { if (g && g.done && !g.fl.boss4) { g.done = 0; g.fl.ates = 1; } return g; }; fix(G);
const save = () => { if (mode !== 'menu') store.set('sonkandil1', G); };

/* ---- Durum ---- */
let mode = 'menu', R, tex, P, foes = [], shots = [], parts = [], things = [], tt = 0, cam = { x: 0, y: 0 }, shake = 0, stop = 0, fade = 1, banner = null, lit = {}, bossOn = false, dying = 0, toast = null;
let hp = 5, oil = 0, inv = 0, atk = null, atkCd = 0, novaT = 0, host = true, epoch = 1, dm = {}, applied = {}, near = null, talk = null;
let texCache = {};
let queue = [];
const TS = () => QL > 1 ? 1.25 : 1;
function preload() { // komşu odalar kapı karartması sürerken çizilir, oyun sırasında hiçbir şey hazırlanmaz
  const keep = new Set([R.id, ...R.def.doors.map(d => d[2])]); for (const k in texCache) if (!keep.has(k)) delete texCache[k]; queue = [...keep].filter(k => !texCache[k]);
}
const ov = () => mode === 'talk' || mode === 'shop' || mode === 'end' || mode === 'pause';

function enter(id, x, y, f) {
  if (R && lit[R.id] && R.def.boss) delete lit[R.id];
  R = buildRoom(id, G.fl); tex = texCache[id] || (texCache[id] = paintRoom(R, TS())); sprites.clear(); preload(); layers(R.def.pal);
  const old = P; P = newPlayer(x, y); P.f = f || (old ? old.f : 1); if (old) P.vx = old.vx * .6;
  foes = []; shots = []; parts = []; atk = null; bossOn = false; stop = 0; epoch = 1 + Math.floor(Math.random() * 1e9); applied = {}; dm = {}; host = true;
  things = []; let n = 0; const L = lit[id] || (lit[id] = {});
  R.def.things.forEach((q, i) => {
    const o = { k: q[0], x: q[1] * T + 20, y: (q[2] + 1) * T, n: q[3], v: q[4], i };
    if (q[0] === 'damla') spawn(n++, 'damla', o.x, o.y); else if (q[0] === 'kurum') spawn(n++, 'kurum', o.x, o.y); else if (q[0] === 'nobetci') spawn(n++, 'nobetci', o.x, o.y); else if (q[0] === 'zip' || q[0] === 'okcu') spawn(n++, q[0], o.x, o.y); else if (q[0] === 'agiz') spawn(n++, 'agiz', o.x, q[2] * T + 40);
    else { o.lit = o.k === 'lamba' ? !!L[i] : o.k === 'muhur' ? !!G.fl[o.n] : o.k === 'buyuk' ? !!G.fl.ates : o.k === 'son' ? !!G.done : false; things.push(o); }
  });
  if (R.def.boss === 'bas' && !G.fl.boss1) spawn(n++, 'bas', 14 * T, 13 * T);
  if (R.def.boss === 'bekci' && !G.fl.boss2) spawn(n++, 'bekci', 21 * T, 14 * T);
  if (R.def.boss === 'sandik' && !G.fl.boss3) spawn(n++, 'sandik', 19 * T, 14 * T);
  if (R.def.boss === 'golge' && !G.fl.boss4) spawn(n++, 'golge', 23 * T, 14 * T);
  G.seen[id] = 1; banner = { t: 0, s: R.def.name }; fade = 1; cam.x = P.x - VW / 2; cam.y = P.y - VH / 2; clampCam(); pickHost(); if (!host) foes = []; save();
}
const KIND = { damla: [34, 30, 12, 3], kurum: [34, 34, 10, 4], nobetci: [36, 62, 32, 10], agiz: [40, 38, 16, 6], bas: [100, 104, 230, 60], bekci: [56, 140, 360, 100], zip: [36, 30, 17, 6], okcu: [32, 60, 22, 8], sandik: [108, 92, 430, 120], golge: [40, 70, 520, 200] };
function spawn(i, k, x, y) { const q = KIND[k]; const e = { i, k, x: x - q[0] / 2, y: y - q[1], w: q[0], h: q[1], hp: q[2], mh: q[2], loot: q[3], vx: 0, vy: 0, f: -1, st: BOSS[k] ? 'sleep' : 'walk', t: Math.floor(Math.random() * 60), fl: 0, ox: x, oy: y - q[1], cd: 0 }; foes.push(e); return e; }

/* ---- Çok oyunculu ---- */
const Net = { room: null, id: null, peers: new Map(), up: false };
function attach(r) {
    Net.room = r; Net.id = null;
    r.onConnection(c => { Net.up = c; if (!c && Net.code) { Net.peers.clear(); Net.room = null; Net.code = ''; Net.note = 'Oda kapandı.'; } netText(); }, () => { Net.up = false; Net.peers.clear(); netText(); });
    r.onPeers(({ peers }) => {
      const ids = new Set;
      for (const p of peers) {
        if (p.sameTab) { Net.id = p.peer; continue; } const d = p.presence; if (p.kind !== 'viewer' || !d || d.g !== 1 || !ROOMS[d.r]) continue; ids.add(p.peer);
        let q = Net.peers.get(p.peer); if (!q) { q = { id: p.peer, sx: +d.x || 0, sy: +d.y || 0 }; Net.peers.set(p.peer, q); if (mode !== 'menu') say((name(d)) + ' sisin içinden çıktı'); }
        if (q.d !== d) { if (q.d && (q.d.r !== d.r || Math.abs(q.sx - d.x) > 220)) { q.sx = +d.x || 0; q.sy = +d.y || 0; } if (q.d && d.at && d.at !== q.d.at) q.sl = { t: 0, d: d.ad | 0, id: d.at | 0, f: d.f < 0 ? -1 : 1 }; q.d = d; q.fresh = true; q.ts = performance.now(); }
      }
      for (const k of Net.peers.keys()) if (!ids.has(k)) Net.peers.delete(k);
      netText();
    }, () => { });
}
const inClaude = !!window.claude?.use; if (inClaude) claude.use('room').then(r => r && attach(r), () => { });
const name = d => (typeof d.n === 'string' && d.n.trim().slice(0, 14)) || 'Yoldaş';
const here = () => [...Net.peers.values()].filter(q => q.d.r === R.id);
function netText() {
  const n = Net.peers.size, s = n ? [...Net.peers.values()].map(q => name(q.d)).join(', ') + ' şu an sarnıçta. Aynı odadayken birlikte dövüşürsünüz.' : Net.note ? Net.note : Net.code ? `Oda kodun: ${Net.code}. Arkadaşın bu kodu yazınca burada görünecek.` : Net.up ? 'Bağlısın. Sayfaya davet ettiğin arkadaşın oyunu açınca burada görünecek.' : 'Tek başına oynuyorsun.';
  $('net').textContent = $('net2').textContent = s; $('bjoin').hidden = !n; for (const e of document.querySelectorAll('[data-l]')) { const k = e.dataset.l; e.hidden = k === 'copy' || k === 'leave' ? !Net.code : !!Net.code; e.disabled = !!Net.busy; }
}
function pickHost() {
  const o = here(); if (!o.length) { if (!host) takeOver(); return; } const claim = o.filter(q => q.d.h && performance.now() - q.ts < 2500).map(q => q.id).sort(), me = Net.id || 'zzz';
  if (claim.length) { if (host && P && P.live && me < claim[0]) return; host = false; Net.hid = claim[0]; }
  else if (!host && !o.some(q => q.id < me)) takeOver();
  if (P) P.live = true;
}
function takeOver() { host = true; epoch = 1 + Math.floor(Math.random() * 1e9); applied = {}; for (const e of foes) { e.cd = 0; e.ox = e.ox || e.x; e.oy = e.oy || e.y; } }
const num = (v, a, b) => { v = +v; return v >= a && v <= b ? v : a > 0 ? a : 0; };
function netRecv() {
  pickHost();
  for (const q of here()) {
    const d = q.d; if (!q.fresh) continue; q.fresh = false;
    for (const f of WF) if (Array.isArray(d.fl) && d.fl.includes(f) && !G.fl[f]) setFlag(f);
    if (Array.isArray(d.L)) for (const i of d.L) { const o = things.find(o => o.i === i && o.k === 'lamba'); if (o && !o.lit && !(o.off > tt)) light(o, true); }
    if (host && d.de === epoch && d.dm && typeof d.dm === 'object') { const a = applied[q.id] || (applied[q.id] = {}); for (const e of foes) { const v = num(d.dm[e.i], 0, 9999), dv = v - (a[e.i] || 0); if (dv > 0) { a[e.i] = v; hurtFoe(e, Math.min(dv, 60), 0, true); } } }
    if (!host && q.id === Net.hid && Array.isArray(d.E)) {
      if (Net.ep !== d.h) { Net.ep = d.h; dm = {}; }
      const seen = new Set;
      for (const m of d.E.slice(0, 24)) {
        if (!Array.isArray(m) || !KIND[m[1]]) continue; seen.add(m[0]); let e = foes.find(e => e.i === m[0]); if (!e) { e = spawn(m[0], m[1], 0, 0); e.x = +m[2] || 0; e.y = +m[3] || 0; e.oy = e.y; e.ox = e.x; }
        if (m[4] < e.hp) e.fl = 5; e.tx = +m[2] || 0; e.ty = +m[3] || 0; e.hp = +m[4] || 0; if (e.st !== m[5]) { e.st = String(m[5]).slice(0, 8); if (e.st === 'land') boom(); } e.t = +m[6] || 0; e.f = m[7] < 0 ? -1 : 1; e.mh = +m[8] || e.mh; if (Math.abs(e.tx - e.x) > 200) { e.x = e.tx; e.y = e.ty; }
      }
      for (const e of foes) if (!seen.has(e.i)) { e.dead = true; deathFx(e); }
      foes = foes.filter(e => !e.dead);
      if (Array.isArray(d.S)) shots = d.S.slice(0, 40).filter(Array.isArray).map(s => ({ x: +s[0] || 0, y: +s[1] || 0, vx: +s[2] || 0, vy: +s[3] || 0, g: +s[4] || 0, k: s[5] | 0, t: s[6] | 0 }));
    }
  }
}
const r1 = v => Math.round(v * 10) / 10;
function netSend() {
  if (!Net.room || mode === 'menu') return; const co = here().length > 0;
  const m = { g: 1, n: prefs.n, c: prefs.c, r: R.id, x: Math.round(P.x + 11), y: Math.round(P.y + 44), f: P.f, a: anim(), vx: r1(P.vx), hp, mh: G.mh, em: P.em ? [Math.round(P.em.x), Math.round(P.em.y), r1(P.em.a || 0)] : null, at: atk ? atk.id : 0, ad: atk ? atk.d : 0, h: host ? epoch : null, fl: WF.filter(k => G.fl[k]), ab: Object.keys(G.ab), L: things.filter(o => o.k === 'lamba' && o.lit).map(o => o.i), dm: !host && co ? dm : null, de: !host && co ? Net.ep || 0 : null, E: null, S: null };
  if (host && co) { m.E = foes.slice(0, 24).map(e => [e.i, e.k, Math.round(e.x), Math.round(e.y), e.hp, e.st, e.t, e.f, e.mh]); m.S = shots.slice(0, 40).map(s => [Math.round(s.x), Math.round(s.y), r1(s.vx), r1(s.vy), s.g, s.k, s.t]); }
  Net.room.presence(m).catch(() => { });
}
const anim = () => P.dash ? 4 : !P.ground ? (P.vy < 0 ? 2 : 3) : Math.abs(P.vx) > .8 ? 1 : 0;

/* ---- Girdi ---- */
const K = {}, once = {}, MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'jump', KeyZ: 'jump', KeyJ: 'atk', KeyX: 'atk', KeyK: 'em', KeyC: 'em', ShiftLeft: 'dash', ShiftRight: 'dash', KeyL: 'dash', KeyU: 'nova', KeyV: 'nova', KeyE: 'use', Enter: 'use', Escape: 'esc', KeyM: 'esc', KeyN: 'mute', KeyF: 'fps' };
const press = k => { if (!K[k]) once[k] = 1; K[k] = 1; }, release = k => { K[k] = 0; };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return; const k = MAP[e.code]; if (!k || mode === 'menu') return;
  if (e.target.tagName === 'BUTTON' && mode !== 'play' && mode !== 'talk' && (e.code === 'Space' || e.code === 'Enter')) return;
  e.preventDefault(); if (e.repeat) return; Snd.init(); if (k === 'esc') return esc(); if (k === 'mute') return mute(); if (k === 'fps') { prefs.fps = !prefs.fps; store.set('sonkandil-ayar', prefs); return; } if (mode === 'talk') { if (['use', 'jump', 'atk'].includes(k)) nextTalk(); return; } press(k);
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) release(k); });
addEventListener('blur', () => { for (const k in K) K[k] = 0; });
const pad = {}; function pollPad() {
  const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) return; const b = i => g.buttons[i]?.pressed, a = g.axes, s = { l: a[0] < -.4 || b(14), r: a[0] > .4 || b(15), u: a[1] < -.5 || b(12), d: a[1] > .5 || b(13), jump: b(0), atk: b(2), em: b(1), use: b(3), dash: b(7) || b(5), nova: b(6) || b(4), esc: b(9) };
  for (const k in s) if (!!s[k] !== !!pad[k]) { pad[k] = s[k]; if (s[k]) { if (k === 'esc') { if (mode !== 'menu') esc(); } else if (mode === 'talk' && (k === 'jump' || k === 'use')) nextTalk(); else press(k); } else release(k); }
}
const coarse = matchMedia('(pointer: coarse)').matches; if (coarse) {
  const B = [['l', '←', 'left:14px;bottom:44px'], ['r', '→', 'left:88px;bottom:44px'], ['u', '↑', 'left:51px;bottom:110px'], ['d', '↓', 'left:51px;bottom:2px;height:40px'], ['jump', 'Zıpla', 'right:16px;bottom:22px'], ['atk', 'Vur', 'right:88px;bottom:22px'], ['dash', 'Atıl', 'right:16px;bottom:94px'], ['em', 'Fırlat', 'right:88px;bottom:94px'], ['nova', 'Sis', 'right:160px;bottom:22px'], ['use', 'Konuş', 'right:160px;bottom:94px']];
  $('touch').innerHTML = B.map(b => `<button data-k="${b[0]}" style="${b[2]}">${b[1]}</button>`).join('');
  for (const b of $('touch').children) { const k = b.dataset.k; b.onpointerdown = e => { e.preventDefault(); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } press(k); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('on'); release(k); }; b.oncontextmenu = e => e.preventDefault(); }
}

/* ---- Arayüz ---- */
const show = (id, v) => { $(id).hidden = !v; };
function setMode(m) { mode = m; for (const [k, v] of [['menu', 'menu'], ['pause', 'pause'], ['shop', 'shop'], ['end', 'end'], ['talk', 'talk']]) show(k, m === v); show('top', m !== 'menu'); show('touch', coarse && m === 'play'); for (const k in once) delete once[k]; if (m === 'play') document.activeElement?.blur?.(); else for (const k in K) K[k] = 0; }
function esc() { if (mode === 'play') { setMode('pause'); drawMap(); netText(); $('bres').focus(); } else if (mode === 'pause' || mode === 'shop') setMode('play'); }
function mute() { Snd.on = prefs.snd = !prefs.snd; if (Snd.m) Snd.m.gain.value = Snd.on ? .5 : 0; $('bsnd').textContent = 'Ses: ' + (Snd.on ? 'açık' : 'kapalı'); store.set('sonkandil-ayar', prefs); }
const say = s => { toast = { s, t: 0 }; };
function openTalk(who, lines, cb) { talk = { who, lines, i: 0, cb }; setMode('talk'); drawTalk(); }
function drawTalk() { const d = $('talk'); d.innerHTML = '<b></b><p></p><small>' + (coarse ? 'Devam için dokun' : 'Devam: E') + '</small>'; d.children[0].textContent = talk.who; d.children[1].textContent = talk.lines[talk.i]; Snd.p('talk'); }
function nextTalk() { if (!talk) return; if (++talk.i < talk.lines.length) drawTalk(); else { const c = talk.cb; talk = null; setMode('play'); c && c(); } }
$('talk').onclick = nextTalk;
$('cols').innerHTML = FLAMES.slice(0, 4).map((f, i) => `<button class="sw" data-c="${i}" style="background:${f[0]}" aria-label="${['Buz', 'Kan', 'Zehir', 'Altın'][i]} sis"></button>`).join('');
const paintSw = () => { for (const b of $('cols').children) b.setAttribute('aria-pressed', +b.dataset.c === prefs.c); };
$('cols').onclick = e => { const c = e.target.dataset?.c; if (c !== undefined) { prefs.c = +c; paintSw(); store.set('sonkandil-ayar', prefs); } }; paintSw();
$('nick').value = prefs.n; $('nick').oninput = e => { prefs.n = e.target.value.slice(0, 14); store.set('sonkandil-ayar', prefs); };
function begin(isNew) {
  Snd.on = prefs.snd; Snd.init(); if (isNew) G = fresh(); mode = 'play'; lit = {}; hp = G.mh; oil = 0; inv = 0; dying = 0; spawnAt(); setMode('play');
  if (isNew) openTalk('Uyanış', ['Üstündeki taş çatladı. Sırtından sis sızıyor, kılıcın hâlâ elinde.', coarse ? 'Sönük meşalelere vur: her yeni ruh ateşi 1 can verir.' : 'Yürü: A D. Zıpla: Boşluk. Vur: J. Atıl: Shift. Sönük meşalelere vur: her yeni ruh ateşi 1 can verir.']);
}
function spawnAt() { const b = G.bench; if (b) enter(b.r, b.x, b.y, 1); else enter('A', 220, 16 * T, 1); }
$('bnew').onclick = () => { if (G && $('bnew').textContent !== 'Kaydı sil ve başla') { $('bnew').textContent = 'Kaydı sil ve başla'; return; } $('bnew').textContent = 'Yeni oyun'; begin(true); };
$('bcont').onclick = () => begin(false); $('bres').onclick = () => setMode('play'); $('bpause').onclick = esc; $('bsnd').onclick = mute; $('bsnd').textContent = 'Ses: ' + (prefs.snd ? 'açık' : 'kapalı');
const gfxText = () => { for (const b of [$('bgfx'), $('bgfx2')]) b.textContent = 'Grafik: ' + (prefs.gfx === 'yuksek' ? 'yüksek' : 'sade'); };
for (const b of [$('bgfx'), $('bgfx2')]) b.onclick = () => { prefs.gfx = prefs.gfx === 'yuksek' ? 'sade' : 'yuksek'; QL = prefs.gfx === 'yuksek' ? 2 : 1; store.set('sonkandil-ayar', prefs); texCache = { }; tex = texCache[R.id] = paintRoom(R, TS()); preload(); fade = Math.max(fade, .95); resize(); gfxText(); }; gfxText();
{ const gl = document.createElement('canvas').getContext('webgl'), e = gl?.getExtension('WEBGL_debug_renderer_info'), n = gl ? String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : ''; $('slow').hidden = !!gl && !/swiftshader|software|basic render/i.test(n); gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
$('bhelp').onclick = () => { const h = $('mhelp'); if (h) return h.remove(); const d = document.createElement('div'); d.id = 'mhelp'; d.className = 'keys'; d.innerHTML = $('keys').innerHTML; d.style.marginTop = '14px'; $('net').after(d); };
$('bmain').onclick = () => { save(); Net.room?.presence({ g: 0, E: null, S: null, h: null }).catch(() => { }); setMode('menu'); menuInit(); };
$('bshop').onclick = () => setMode('play'); $('bend').onclick = () => setMode('play');
$('bjoin').onclick = () => { const q = [...Net.peers.values()][0]; if (!q) return; const d = q.d; for (const a of AB) if (Array.isArray(d.ab) && d.ab.includes(a)) G.ab[a] = 1; for (const f of WF) if (Array.isArray(d.fl) && d.fl.includes(f)) G.fl[f] = 1; if (G.fl.m1 && G.fl.m2 && G.fl.m3) G.fl.muhur = 1; if (G.fl.m4 && G.fl.m5 && G.fl.m6) G.fl.can = 1; enter(d.r, num(d.x, 60, ROOMS[d.r].w * T - 60), num(d.y, 80, ROOMS[d.r].h * T - 80), 1); if (boxHits(R, P.x, P.y, P.w, P.h)) { const dd = ROOMS[d.r].doors[0]; enter(d.r, dd[0] === 'l' ? 60 : R.W - 60, (dd[1] + 4) * T); } inv = 90; setMode('play'); };
const cost = () => [[40, 80, 140][G.dmg], [60, 120][G.tank]];
function shop() { const [a, b] = cost(); $('shopc').textContent = `Çini kırığın: ${G.sh}`; $('up1').textContent = a ? `Keskin kılıç +2 hasar (${a})` : 'Keskin kılıç: tamam'; $('up2').textContent = b ? `Derin sis +3 pus (${b})` : 'Derin sis: tamam'; $('up1').disabled = !a || G.sh < a; $('up2').disabled = !b || G.sh < b; }
$('up1').onclick = () => { G.sh -= cost()[0]; G.dmg++; Snd.p('get'); shop(); save(); }; $('up2').onclick = () => { G.sh -= cost()[1]; G.tank++; Snd.p('get'); shop(); save(); };
const SPOT = { A: [0, 5, 4.2, 2], B: [5, 4.4, 5.4, 2.6], C: [11.2, 2.4, 6, 2], O: [12.6, 0, 4.4, 1.6], D: [11.2, 6, 6.2, 2.4], E: [18.4, 7.2, 3.4, 1.7], F: [18.4, 2, 2.4, 4.7], G: [21.6, 2, 6, 2], H: [28.4, 2, 3.4, 1.8], I: [25.4, 4.8, 6.4, 1.9], J: [24, 7.6, 7.8, 1.8], K: [24.2, 10.4, 3.8, 1.7], L: [20.4, 9.6, 2.6, 4.6], M: [12.8, 9.6, 6.4, 2.2], N: [8, 9.8, 3.6, 1.8] };
function drawMap() {
  const c = $('mapc'), x = c.getContext('2d'); x.clearRect(0, 0, 1160, 610); x.save(); x.scale(36, 42); x.strokeStyle = '#d9b26a'; x.lineWidth = .16;
  const mid = k => [SPOT[k][0] + SPOT[k][2] / 2, SPOT[k][1] + SPOT[k][3] / 2]; for (const k in SPOT) for (const d of ROOMS[k].doors) if (G.seen[k]) { x.beginPath(); x.moveTo(...mid(k)); x.lineTo(...mid(d[2])); x.stroke(); }
  for (const k in SPOT) { const s = SPOT[k]; if (!G.seen[k]) { x.fillStyle = '#0e2b2b'; x.fillRect(...s); if (ROOMS[k].doors.some(d => G.seen[d[2]])) { x.fillStyle = '#1c4a47'; x.fillRect(...s); } continue; } x.fillStyle = PAL[ROOMS[k].pal].mid; x.fillRect(...s); x.fillStyle = PAL[ROOMS[k].pal].edge; x.fillRect(s[0], s[1], s[2], .06); }
  const dot = (k, px, py, c) => { const s = SPOT[k], d = ROOMS[k]; x.fillStyle = c; x.beginPath(); x.ellipse(s[0] + s[2] * px / (d.w * T), s[1] + s[3] * py / (d.h * T), .22, .19, 0, 0, 7); x.fill(); };
  for (const q of Net.peers.values()) dot(q.d.r, q.d.x, q.d.y, (FLAMES[q.d.c] || FLAMES[1])[0]); dot(R.id, P.x, P.y, FLAMES[prefs.c][0]); x.restore();
  x.fillStyle = '#f1e8d2'; x.font = '600 25px Grenze, Georgia, serif'; for (const k in SPOT) if (G.seen[k]) x.fillText(ROOMS[k].name, SPOT[k][0] * 36 + 7, (SPOT[k][1] + (k === 'F' || k === 'L' ? 2.6 : SPOT[k][3] - .3)) * 42);
}

/* ---- Oyun kuralları ---- */
const dmg = () => 5 + G.dmg * 2, tank = () => 9 + G.tank * 3;
function burst(x, y, n, c, sp = 4, g = .15, sz = 3) { if (reduce) n = Math.ceil(n / 3); else if (QL < 2) n = Math.ceil(n * .6); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = Math.random() * sp; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g, c, t: 0, l: 20 + Math.random() * 25, s: 1 + Math.random() * sz }); } if (parts.length > 260) parts.splice(0, parts.length - 260); }
const quake = n => { shake = Math.max(shake, reduce ? 0 : n); };
function boom() { Snd.p('boom'); quake(12); }
function setFlag(f) { G.fl[f] = 1; const o = things.find(o => o.n === f); if (o) { o.lit = true; burst(o.x, o.y - 60, 24, '#ffb27a'); Snd.p('lamp'); } if (G.fl.m4 && G.fl.m5 && G.fl.m6 && !G.fl.can) { G.fl.can = 1; say('Çanlar uyandı. Sağdaki kapı açıldı.'); boom(); } else if (G.fl.m1 && G.fl.m2 && G.fl.m3 && !G.fl.muhur) { G.fl.muhur = 1; say('Üç mühür ateşi yandı. Sağdaki kapı açıldı.'); boom(); } else if (/^m\d/.test(f)) say('Bir mühür ateşi yandı.'); save(); }
function light(o, remote) {
  if (o.lit) return; if (o.k === 'muhur') { setFlag(o.n); heal(1); return; }
  if (o.k === 'buyuk') { if (!G.fl.boss2) return; setFlag('ates'); o.lit = true; Snd.p('get'); burst(o.x, o.y - 130, 60, '#ffd9a0', 8); setTimeout(() => mode === 'play' && openTalk('Kör Bekçi', ['“Seni buraya gömen bendim. Ama pusu buraya getiren ben değilim.”', '“Çarşıyı geç, kuleye tırman. Orada senin yüzünü takan bir şey var.”', 'Sağdaki kapı açıldı.']), 900); return; }
  if (o.k === 'son') { if (!G.fl.boss4) return; o.lit = true; G.done = 1; for (const q of things) q.lit = true; Snd.p('get'); burst(o.x, o.y - 130, 80, '#ffd9a0', 8); save(); setTimeout(() => { $('endc').textContent = `Süre: ${Math.floor(G.time / 3600)} dakika. Ölüm: ${G.deaths}. Ruh testisi: ${['v1', 'v2', 'v3', 'v4', 'v5'].filter(k => G.fl[k]).length}/5.`; setMode('end'); }, 1800); return; }
  o.lit = true; o.at = tt; lit[R.id][o.i] = 1; Snd.p('lamp'); burst(o.x, o.y - 60, 16, '#ffb27a'); if (!remote) heal(1);
}
function heal(n) { hp = Math.min(G.mh, hp + n); }
function hurtMe(fx, spike) {
  if (inv > 0 || dying || mode === 'end') { if (spike && !dying) back(); return; } if (P.dash > 3 && !spike) return;
  hp--; inv = 85; stop = 2; quake(8); Snd.p('hurt'); burst(P.x + 11, P.y + 20, 18, FLAMES[prefs.c][0], 6); P.dash = 0; P.kb = 11; P.vx = fx * 6; P.vy = -5.5; P.ground = false;
  if (hp <= 0) { dying = 1; G.deaths++; Snd.p('dead'); burst(P.x + 11, P.y + 10, 50, FLAMES[prefs.c][0], 7, -.02); save(); } else if (spike) back();
}
function back() { P.x = P.safe.x; P.y = P.safe.y; P.vx = P.vy = 0; P.kb = 14; P.em = null; fade = .7; }
function deathFx(e) { const x = e.x + e.w / 2, y = e.y + e.h / 2, big = !!BOSS[e.k]; Snd.p('kill'); burst(x, y, big ? 90 : 22, big ? '#f1e8d2' : PAL[R.def.pal].edge, big ? 10 : 6); G.sh += e.loot; for (let i = 0; i < Math.min(16, e.loot); i++) parts.push({ x, y, vx: Math.random() * 8 - 4, vy: -Math.random() * 7, g: .3, c: ['#5fb3a6', '#f0b98a', '#e9e2cf'][i % 3], t: 0, l: 200, s: 4, coin: 1 });
  if (e.k === 'bas') { setFlag('boss1'); bossEnd('Devrik Baş sustu'); } if (e.k === 'bekci') { setFlag('boss2'); bossEnd('Nöbet bitti. Büyük ateşi yak.'); } if (e.k === 'sandik') { setFlag('boss3'); bossEnd('Sandık Ağa kapandı'); } if (e.k === 'golge') { setFlag('boss4'); bossEnd('Pus dağılıyor. Son ateşi yak.'); } if (big) { shots = []; hp = G.mh; } save(); }
function bossEnd(s) { say(s); boom(); stop = 8; }
function hurtFoe(e, d, dir, remote) { if (e.dead || e.st === 'under' || e.st === 'gone' || (e.st === 'dive' && e.t > 12)) return false; if (e.st === 'sleep') return false; e.fl = 6; Snd.p('hit'); if (!host && !remote) { dm[e.i] = (dm[e.i] || 0) + d; } else { e.hp -= d; if (!BOSS[e.k] && e.k !== 'agiz' && e.st !== 'charge') e.kx = dir * 5; if (e.hp <= 0) { e.dead = true; deathFx(e); } } return true; }
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function lampsIn(b) { for (const o of things) if (['lamba', 'muhur', 'buyuk', 'son'].includes(o.k) && !o.lit && !(o.off > tt) && hit(b, { x: o.x - 16, y: o.y - (o.k === 'buyuk' || o.k === 'son' ? 130 : 62), w: 32, h: o.k === 'buyuk' || o.k === 'son' ? 130 : 62 })) light(o); }
let atkId = 1;
function swing() {
  const d = K.u ? 1 : K.d && !P.ground ? 2 : 0; P.em = null; atk = { t: 0, d, f: P.f, id: ++atkId, hits: new Set }; atkCd = 21; Snd.p('slash');
}
function atkBox() { const c = P.x + 11; return atk.d === 1 ? { x: c - 34, y: P.y - 62, w: 68, h: 74 } : atk.d === 2 ? { x: c - 34, y: P.y + 26, w: 68, h: 76 } : { x: atk.f > 0 ? c - 4 : c - 80, y: P.y - 12, w: 84, h: 54 }; }
function doAtk() {
  atk.t++; if (atk.t > 1 && atk.t < 9) {
    const b = atkBox(); let pogo = false; lampsIn(b);
    for (const e of foes) if (!atk.hits.has(e) && hit(b, e)) { if (hurtFoe(e, dmg(), atk.f)) { atk.hits.add(e); oil = Math.min(tank(), oil + 1); stop = Math.max(stop, 1); burst(Math.max(b.x, Math.min(b.x + b.w, e.x + e.w / 2)), Math.max(b.y, Math.min(b.y + b.h, e.y + e.h / 2)), 8, FLAMES[prefs.c][1], 6); pogo = true; if (!atk.d) P.vx = -atk.f * 3.2; } }
    for (const s of shots) if (s.k === 0 && !s.gone && hit(b, { x: s.x - 9, y: s.y - 9, w: 18, h: 18 })) { s.gone = true; burst(s.x, s.y, 8, '#a8e6df'); pogo = true; if (!host) s.k = 9; }
    if (atk.d === 2 && !pogo) for (const dx of [-24, 11, 46]) if (R.at(P.x + dx, P.y + 78) === SPIKE) pogo = true;
    if (atk.d === 2 && pogo && !atk.pg) { atk.pg = true; P.vy = -10; P.air = 0; P.canDash = true; P.emUsed = !!P.em; P.cut = false; }
  } if (atk.t > 14) atk = null;
}
function blast(x, y, r, d) { let n = 0; const b = { x: x - r, y: y - r, w: r * 2, h: r * 2 }; lampsIn(b); for (const e of foes) if (hit(b, e) && hurtFoe(e, d, Math.sign(e.x - x))) n++; return n; }

function stepMe() {
  if (dying) { dying++; if (dying > 95) { dying = 0; hp = G.mh; oil = 0; lit = {}; inv = 60; spawnAt(); } return; }
  if (inv > 0) inv--; if (atkCd > 0) atkCd--; if (novaT > 0) novaT--;
  const i = { l: K.l, r: K.r, u: K.u, d: K.d, jump: K.jump, jumpP: once.jump, dashP: once.dash, emP: once.em }; P.lock = !!atk;
  const ox = P.em && { x: P.em.x, y: P.em.y };
  for (const v of stepPlayer(P, i, R, G.ab)) {
    if (v === 'spike') hurtMe(0, true); else Snd.p(v); const x = P.x + 11, y = P.y + 44;
    if (v === 'jump' || v === 'land') burst(x, y, 5, PAL[R.def.pal].edge, 2); if (v === 'jump2') burst(x, y, 16, '#eafaf5', 3.5, -.03, 5); if (v === 'dash') burst(x, y - 20, 10, FLAMES[prefs.c][0], 3, 0);
    if (v === 'swap') { burst(x, y - 22, 26, FLAMES[prefs.c][0], 7, 0); quake(4); inv = Math.max(inv, 14); if (blast(x, y - 22, 62, dmg())) oil = Math.min(tank(), oil + 1); }
  }
  if (P.em) { const e = P.em; if (e.a === undefined) e.a = Math.atan2(e.vy, e.vx); const b = { x: e.x - 8, y: e.y - 8, w: 16, h: 16 }; if (tt % 2) burst(e.x, e.y, 1, FLAMES[prefs.c][0], 1, -.03); lampsIn(b); if (!e.did) for (const q of foes) if (hit(b, q) && hurtFoe(q, 3, Math.sign(e.vx))) { e.did = true; e.vx = e.vy = 0; e.stuck = true; break; } }
  if (once.atk && !atkCd && !P.dash) swing(); if (atk) doAtk();
  if (once.nova) { if (oil >= 3) { oil -= 3; novaT = 26; Snd.p('nova'); quake(7); burst(P.x + 11, P.y + 20, 40, FLAMES[prefs.c][0], 10, 0, 4); inv = Math.max(inv, 26); if (blast(P.x + 11, P.y + 20, 125, 14 + G.dmg * 3)) heal(1); } else say('Sis patlaması için 3 pus gerek. Vurarak doldur.'); }
  // temas
  const me = { x: P.x + 3, y: P.y + 4, w: P.w - 6, h: P.h - 6 }, cx = P.x + 11;
  for (const e of foes) { if (e.st === 'sleep' || e.st === 'under' || e.st === 'dive' || e.st === 'stun' || e.st === 'gone' || e.st === 'hang' || e.dead) continue; if (e.k === 'golge') { const mx = e.x + e.w / 2; if (e.st === 'slash' && e.t > 2 && e.t < 12 && hit(me, { x: e.f > 0 ? mx : mx - 108, y: e.y - 6, w: 108, h: 74 })) hurtMe(e.f); if (e.st === 'nova' && e.t < 12 && Math.hypot(cx - mx, P.y + 22 - e.y - 35) < 135) hurtMe(Math.sign(cx - mx) || 1); } const b = e.k === 'bas' ? { x: e.x + 10, y: e.y + 12, w: e.w - 20, h: e.h - 14 } : { x: e.x + 4, y: e.y + 4, w: e.w - 8, h: e.h - 6 }; if (hit(me, b)) hurtMe(Math.sign(cx - e.x - e.w / 2) || 1); if (e.k === 'bekci' && e.st === 'thrust' && hit(me, { x: e.f > 0 ? e.x + 28 : e.x - 152, y: e.y + 62, w: 180, h: 34 })) hurtMe(e.f); }
  for (const s of shots) { if (s.gone || s.k === 9) continue; const b = s.k === 4 ? [20, 6] : s.k === 0 ? [8, 8] : s.k === 1 ? [15, 34] : s.k === 2 ? (s.t < 40 ? null : [7, 14]) : s.t < 32 || s.t > 54 ? null : [24, 190]; if (b && hit(me, { x: s.x - b[0], y: s.k === 1 || s.k === 3 ? s.y - b[1] : s.y - b[1], w: b[0] * 2, h: s.k === 1 || s.k === 3 ? b[1] : b[1] * 2 })) hurtMe(Math.sign(cx - s.x) || 1); }
  // kapılar
  if (P.x < -8 || P.x > R.W - P.w + 8) { const sd = P.x < 0 ? 'l' : 'r', row = (P.y + 40) / T, d = R.def.doors.find(q => q[0] === sd && row >= q[1] - .5 && row <= q[1] + 4.5); if (d) { const q = ROOMS[d[2]].doors[d[3]], v = P.vy; const up = Math.max(0, (d[1] + 4) * T - (P.y + 44)); enter(d[2], q[0] === 'l' ? 44 : ROOMS[d[2]].w * T - 44, (q[1] + 4) * T - Math.min(up, 100), q[0] === 'l' ? 1 : -1); P.vy = Math.min(v, 5); return; } P.x = Math.max(0, Math.min(R.W - P.w, P.x)); }
  // eşyalar
  near = null;
  for (const o of things) { const dx = Math.abs(o.x - cx), dy = o.y - P.y - 44; if (dx > 46 || dy < -30 || dy > 70) continue;
    if (['bench', 'npc', 'tas'].includes(o.k)) near = o;
    else if (o.k === 'testi' && !G.fl[o.n] && dx < 28) { G.fl[o.n] = 1; G.mh++; hp = G.mh; Snd.p('get'); burst(o.x, o.y - 20, 30, '#ffb27a'); openTalk('Ruh testisi', ['Ruhun güçlendi: en yüksek canın 1 arttı.']); save(); }
    else if (o.k === 'cini' && !G.fl[o.n] && dx < 28) { G.fl[o.n] = 1; G.sh += o.v; Snd.p('get'); say(`${o.v} çini kırığı buldun`); save(); }
    else if (o.k === 'item' && !G.ab[o.n] && dx < 34 && P.ground && (o.n !== 'buhar' || G.fl.boss1) && (o.n !== 'duvar' || G.fl.boss3)) { G.ab[o.n] = 1; Snd.p('get'); burst(o.x, o.y - 40, 50, '#ffd9a0', 8); save();
      openTalk(...(o.n === 'kor' ? ['Gölge Adımı', [`Kılıcını fırlatabilirsin (${coarse ? 'Fırlat' : 'K'}). Kılıç uçarken tekrar basınca sise karışıp onun yanında belirirsin.`, 'Kılıç parmaklıklardan geçer. Yukarı ya da çapraz da atabilirsin. Belirdiğin yerdeki düşmanlar yara alır.', 'Şadırvan’ın sağ altındaki parmaklığı hatırlıyor musun?']] : o.n === 'duvar' ? ['Pençe', ['Havadayken duvara doğru basılı tutarsan duvarda yavaşça kayarsın.', 'Kayarken zıplarsan duvardan sıçrarsın. Üst üste yaparak dik duvarlara tırmanabilirsin.', 'Sağdaki kapı Saat Kulesi’ne açılıyor.']] : ['Sis Kanadı', ['Sis seni taşır: havadayken bir kez daha zıplayabilirsin.', 'Mozaik Galerisi’nin sağ üstündeki mühür de kalktı. Bacalar’a çık.']])); }
  }
  if (once.use && near && P.ground) use(near);
}
function use(o) {
  if (o.k === 'bench') { G.bench = { r: R.id, x: o.x, y: o.y }; hp = G.mh; oil = Math.max(oil, 3); lit = {}; const px = P.x, py = P.y; enter(R.id, px + 11, py + 44, P.f); banner = null; fade = 0; Snd.p('lamp'); shop(); setMode('shop'); $('bshop').focus(); save(); }
  else if (o.k === 'tas') openTalk(...TXT[o.n]);
  else openTalk('Sakabaşı', G.fl.ates && !G.done ? ['Ateş yandı ama pus hâlâ burada. Demek Bekçi haklıymış.', 'Bekçinin odasının sağından Batık Çarşı’ya geç. Sandıklara güvenme.'] : G.done ? ['Suyun sesi değişti. Duyuyor musun? Yukarıda biri çeşmeyi açmış.'] : G.fl.boss2 ? ['Bekçi sustu demek. Büyük ateşi yak, evlat. Artık kimse kimseyi beklemesin.'] : G.ab.buhar ? ['Baş’ı susturmuşsun. Galerinin sağ üstünden Bacalar’a tırmanabilirsin artık.', 'En tepede Işıksız var. Orada kendi sisinden başkasına güvenme.'] : G.ab.kor ? ['Kılıcın yine uçuyor demek! Aşağıdaki parmaklığın öbür yanına fırlat, sonra peşinden git.', 'Galeride ters duran bir baş var. Yuvarlanıp duvara çarpınca sersemler, o an vur.'] : ['O pelerin... Seni tanıyorum. Üstüne taşı kapatırken suyunu ben taşımıştım.', 'Şadırvanda dinlenirsen kaydolursun, kırık çinilerle kılıcını da bileyebilirsin.', 'Aşağı yol parmaklıklı. Önce sağ üstteki Su Kemeri’ne çık, orada eski gücün uyuyor.']);
}

/* ---- Düşmanlar (oda sahibi yürütür) ---- */
function target(e) { let b = null, bd = 1e9; const c = [...(dying ? [] : [{ x: P.x + 11, y: P.y + 22 }]), ...here().filter(q => q.d.hp > 0).map(q => ({ x: q.sx, y: q.sy - 22 }))]; for (const q of c) { const d = Math.hypot(q.x - e.x - e.w / 2, q.y - e.y - e.h / 2); if (d < bd) { bd = d; b = q; } } return b && { ...b, d: bd }; }
const shoot = (x, y, vx, vy, g, k) => shots.push({ x, y, vx, vy, g, k, t: 0 });
const go = (e, st) => { e.st = st; e.t = 0; };
function stepFoe(e) {
  e.t++; const q = target(e), cx = e.x + e.w / 2, dx = q ? q.x - cx : 0; const face = () => { if (dx) e.f = Math.sign(dx); };
  if (e.kx) { moveBox(R, e, e.kx, 0); e.kx *= .75; if (Math.abs(e.kx) < .4) e.kx = 0; }
  const fall = () => { e.vy = Math.min(13, e.vy + .56); const o = moveBox(R, e, e.vx, e.vy); if (o.ground || o.ceil) e.vy = 0; return o; };
  if (e.k === 'damla' || (e.k === 'nobetci' && e.st === 'walk')) {
    const sp = e.k === 'damla' ? 1.1 : .9; e.vx = e.f * sp; const o = fall(); const ax = e.f > 0 ? e.x + e.w + 4 : e.x - 4, v = R.at(ax, e.y + e.h + 6); if (o.wall || (o.ground && (v === EMPTY || v === SPIKE))) e.f *= -1;
    if (e.k === 'nobetci' && q && e.t > 50 && Math.abs(dx) < 240 && Math.abs(q.y - e.y - 40) < 50) { face(); go(e, 'wind'); }
  } else if (e.k === 'nobetci') {
    if (e.st === 'wind') { e.vx = 0; fall(); if (e.t > 32) { go(e, 'charge'); Snd.p('dash'); } }
    else { e.vx = e.f * 6.6; const v = R.at(e.f > 0 ? e.x + e.w + 8 : e.x - 8, e.y + e.h + 6); const o = v === EMPTY || v === SPIKE ? { wall: 1 } : fall(); if (o.wall || e.t > 34) { e.vx = 0; go(e, 'walk'); } }
  } else if (e.k === 'kurum') {
    if (q && q.d < 330) { face(); e.vx += Math.sign(dx) * .05; e.vy += Math.sign(q.y - e.y - 17) * .045; } else { e.vx += Math.sign(e.ox - cx) * .02; e.vy += Math.sign(e.oy - e.y) * .02; } e.vx = Math.max(-1.9, Math.min(1.9, e.vx * .985)); e.vy = Math.max(-1.6, Math.min(1.6, e.vy * .985 + Math.sin(e.t / 15) * .03)); const o = moveBox(R, e, e.vx, e.vy, true); if (o.wall) e.vx *= -.6; if (o.ground || o.ceil) e.vy *= -.6;
  } else if (e.k === 'agiz') { if (!q || q.d > 460) e.t = Math.min(e.t, 60); if (e.t > 115) { e.t = 0; const a = Math.atan2(q.y - e.y - 30, dx); shoot(cx, e.y + 30, Math.cos(a) * 4, Math.sin(a) * 4, 0, 0); Snd.p('spit'); } }
  else if (e.k === 'zip') {
    if (e.st === 'walk') { e.vx = 0; fall(); if (q && e.t > 48 && q.d < 430) { face(); go(e, 'crouch'); } }
    else if (e.st === 'crouch') { fall(); if (e.t > 16) { e.vy = -9.8; e.vx = e.f * Math.min(4.4, Math.abs(dx) / 32 + .8); go(e, 'air'); } }
    else { const o = fall(); if (o.wall) e.vx = 0; if (o.ground && e.t > 3) { e.vx = 0; go(e, 'walk'); } }
  } else if (e.k === 'okcu') { fall(); if (!q || q.d > 600) e.t = Math.min(e.t, 40); if (e.t < 95) face(); if (e.t > 116) { e.t = 0; const a = Math.atan2(q.y - e.y - 30, dx); shoot(cx + e.f * 24, e.y + 32, Math.cos(a) * 6, Math.sin(a) * 6, 0, 0); Snd.p('spit'); } }
  else if (e.k === 'sandik') boss3(e, q, dx, cx, face, fall); else if (e.k === 'golge') boss4(e, q, dx, cx, face, fall);
  else if (e.k === 'bas') boss1(e, q, dx, cx, face, fall); else boss2(e, q, dx, cx, face);
  if (e.y > R.H) e.dead = true;
}
function wake(e) { if (q2(e)) { const n = here().length; if (n) { e.hp = e.mh = Math.round(e.mh * (1 + .6 * n)); } go(e, 'intro'); boom(); } }
const q2 = e => P.x > 170 || here().some(q => q.sx > 180);
function boss1(e, q, dx, cx, face, fall) {
  const mad = e.hp < e.mh * .5, H = 1 - (mad ? .3 : 0); e.vx = e.vx || 0;
  switch (e.st) {
    case 'sleep': wake(e); break;
    case 'intro': if (e.t > 60) go(e, 'idle'); break;
    case 'idle': case 'land': face(); e.vx = 0; fall(); if (e.t > (e.st === 'land' ? 34 : 42) * H) { const o = ['hop', 'slamW', 'spitW', 'rollW'].filter(k => k !== e.last); e.last = o[Math.floor(Math.random() * o.length)]; go(e, e.last); if (e.st === 'hop') { e.vy = -9.5; e.vx = Math.sign(dx) * Math.min(5, Math.abs(dx) / 34); } } break;
    case 'hop': { const o = fall(); if (o.ground && e.t > 4) { e.vx = 0; go(e, 'land'); boom(); } break; }
    case 'slamW': e.vx = 0; fall(); if (e.t > 28 * H) { go(e, 'slamU'); e.vy = -16.5; } break;
    case 'slamU': e.vx = Math.max(-8, Math.min(8, dx * .09)); if (e.t < 28) { e.vy += .56; moveBox(R, e, e.vx, e.vy); } else if (e.t < 40) e.vx = 0; else { e.vy = 19; if (moveBox(R, e, 0, e.vy).ground) { e.vy = 0; go(e, 'land'); boom(); for (const s of [-1, 1]) shoot(cx + s * 40, e.y + e.h, s * (mad ? 6.4 : 5.2), 0, 0, 1); } } break;
    case 'spitW': face(); if (e.t > 32 * H) go(e, 'spit'); break;
    case 'spit': if (e.t % 16 === 1) { Snd.p('spit'); for (let k = 0; k < (mad ? 4 : 3); k++) shoot(cx, e.y + 14, e.f * (1.4 + k * 1.9 + Math.random()), -7 - Math.random() * 2.5, .2, 0); } if (e.t > (mad ? 50 : 34)) go(e, 'idle'); break;
    case 'rollW': face(); if (e.t > 38 * H) { go(e, 'roll'); e.b = 0; } break;
    case 'roll': { const o = moveBox(R, e, e.f * (mad ? 8.6 : 7.2), 2); if (o.wall) { boom(); e.f *= -1; if (++e.b > (mad ? 1 : 0)) { go(e, 'stun'); for (let k = 0; k < 4; k++) shoot(80 + Math.random() * (R.W - 160), 90, 0, 0, .3, 2); } } break; }
    case 'stun': if (e.t > 85) go(e, 'idle'); break;
    default: go(e, 'idle');
  }
}
function boss2(e, q, dx, cx, face) {
  const mad = e.hp < e.mh * .5, H = mad ? .72 : 1, fl = 14 * T; if (e.snuff > 0) e.snuff--; const mv = v => { e.x = Math.max(90, Math.min(R.W - 90 - e.w, e.x + v)); };
  switch (e.st) {
    case 'sleep': wake(e); e.snuff = 500; break;
    case 'intro': face(); if (e.t > 80) go(e, 'idle'); break;
    case 'idle': face(); if (Math.abs(dx) > 90) mv(e.f * 1.7); if (e.t > 48 * H) { let o = ['thrustW', 'dive', 'rain'].filter(k => k !== e.last); if (mad) o.push('spiral'); if (!e.snuff) { o = ['snuff']; e.snuff = 1000; } e.last = o[Math.floor(Math.random() * o.length)]; go(e, e.last); } break;
    case 'thrustW': if (e.t < 18) face(); if (e.t > 30 * H) { go(e, 'thrust'); Snd.p('dash'); } break;
    case 'thrust': if (e.t < 14) mv(e.f * 12); if (e.t > 24) { e.cb = (e.cb || 0) + 1; if (mad && e.cb % 2) { face(); go(e, 'thrustW'); e.t = 8; } else go(e, 'rest'); } break;
    case 'rest': if (e.t > 38 * H) go(e, 'idle'); break;
    case 'dive': if (e.t > 24) { go(e, 'under'); e.n = mad ? 3 : 2; } break;
    case 'under': if (e.t < 26) mv(Math.max(-9, Math.min(9, dx * .2))); if (e.t === 28) shoot(cx, fl, 0, 0, 0, 3); if (e.t > 64) { if (--e.n > 0) e.t = 0; else go(e, 'rise'); } break;
    case 'rise': face(); if (e.t > 26) go(e, 'idle'); break;
    case 'rain': if (e.t > 24 && e.t % (mad ? 6 : 9) === 0 && e.t < 84) shoot(90 + Math.random() * (R.W - 180), 90, 0, 0, .3, 2); if (e.t === 40 && q) shoot(q.x, 90, 0, 0, .3, 2); if (e.t > 105) go(e, 'idle'); break;
    case 'snuff': if (e.t === 40) { boom(); Snd.p('fizz'); snuffAll(); for (let k = foes.filter(f => f.k === 'kurum').length; k < 2; k++) { const s = spawn(100 + Math.floor(Math.random() * 1e6), 'kurum', cx + (k ? 90 : -90), e.y + 20); s.loot = 0; } } if (e.t > 70) go(e, 'idle'); break;
    case 'spiral': if (e.t > 30 && e.t % 22 === 0) { Snd.p('spit'); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + e.t * .05; shoot(cx, e.y + 30, Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0, 0); } } if (e.t > 105) go(e, 'rest'); break;
    default: go(e, 'idle');
  }
  e.y = fl - e.h;
}
function boss3(e, q, dx, cx, face, fall) {
  const mad = e.hp < e.mh * .5, H = mad ? .72 : 1;
  switch (e.st) {
    case 'sleep': wake(e); break;
    case 'intro': if (e.t > 60) go(e, 'idle'); break;
    case 'idle': case 'land': face(); e.vx = 0; fall(); if (e.t > (e.st === 'land' ? 26 : 40) * H) { if (e.st === 'land' && e.n > 0) { e.n--; go(e, 'hop'); e.vy = -8.8; e.vx = Math.sign(dx) * Math.min(5.4, Math.abs(dx) / 30); break; } const o = ['hopW', 'biteW', 'coinW', 'rainW'].filter(k => k !== e.last); e.last = o[Math.floor(Math.random() * o.length)]; go(e, e.last); } break;
    case 'hopW': face(); fall(); if (e.t > 22 * H) { e.n = mad ? 3 : 2; e.vy = -8.8; e.vx = Math.sign(dx) * Math.min(5.4, Math.abs(dx) / 30); go(e, 'hop'); } break;
    case 'hop': { const o = fall(); if (o.ground && e.t > 4) { e.vx = 0; go(e, 'land'); boom(); if (!e.n) for (const s of [-1, 1]) shoot(cx + s * 46, e.y + e.h, s * 5.4, 0, 0, 1); } break; }
    case 'biteW': face(); fall(); if (e.t > 32 * H) { go(e, 'bite'); Snd.p('dash'); } break;
    case 'bite': { const o = moveBox(R, e, e.f * (mad ? 11 : 9.4), 3); if (o.wall) { boom(); go(e, 'stun'); } else if (e.t > 42) go(e, 'idle'); break; }
    case 'stun': fall(); if (e.t > 90) go(e, 'idle'); break;
    case 'coinW': face(); fall(); if (e.t > 26 * H) go(e, 'coin'); break;
    case 'coin': if (e.t % 6 === 1) { Snd.p('spit'); shoot(cx, e.y + 6, (Math.random() - .5) * 9 + e.f * 1.5, -8.5 - Math.random() * 3, .22, 0); } if (e.t > (mad ? 70 : 48)) go(e, 'idle'); break;
    case 'rainW': fall(); if (e.t > 24 * H) go(e, 'rain'); break;
    case 'rain': if (e.t % (mad ? 9 : 13) === 1) shoot(90 + Math.random() * (R.W - 180), 90, 0, 0, .3, 2); if (e.t === 20 && q) shoot(q.x, 90, 0, 0, .3, 2); if (e.t > 74) go(e, 'idle'); break;
    default: go(e, 'idle');
  }
}
function boss4(e, q, dx, cx, face, fall) {
  const mad = e.hp < e.mh * .5, H = mad ? .7 : 1, clampX = v => Math.max(90, Math.min(R.W - 90 - e.w, v));
  switch (e.st) {
    case 'sleep': wake(e); break;
    case 'intro': face(); fall(); if (e.t > 90) go(e, 'idle'); break;
    case 'idle': face(); e.vx = Math.abs(dx) > 130 ? e.f * 2.6 : 0; fall(); if (e.t > 34 * H) { e.vx = 0; const o = ['slashW', 'throwW', 'novaW', 'vanishW'].filter(k => k !== e.last); if (Math.abs(dx) > 260) o.push('throwW'); if (mad) o.push('rainW'); e.last = o[Math.floor(Math.random() * o.length)]; e.n = mad ? 2 : 1; go(e, e.last); } break;
    case 'slashW': if (e.t < 10) face(); e.vx = 0; fall(); if (e.t > 20 * H) { go(e, 'slash'); Snd.p('slash'); } break;
    case 'slash': e.vx = e.t < 9 ? e.f * 11 : 0; fall(); if (e.t > 18) { e.vx = 0; if (--e.n > 0) { face(); go(e, 'slashW'); e.t = 6; } else go(e, 'rest'); } break;
    case 'rest': e.vx = 0; fall(); if (e.t > 34 * H) go(e, 'idle'); break;
    case 'throwW': face(); fall(); if (e.t > 24 * H) { shoot(cx + e.f * 30, e.y + 34, e.f * 10, 0, 0, 4); Snd.p('throw'); go(e, 'throw'); } break;
    case 'throw': fall(); if (e.t > 30) { const s = shots.find(s => s.k === 4 && !s.gone); e.x = clampX(s ? s.x - e.w / 2 : e.f > 0 ? R.W : 0); if (s) s.gone = true; face(); Snd.p('swap'); burst(e.x + 20, e.y + 35, 24, '#f4eef6', 7, 0); go(e, 'swap'); } break;
    case 'swap': face(); fall(); if (e.t > 14) { go(e, 'slashW'); e.n = 1; } break;
    case 'novaW': e.vx = 0; fall(); if (e.t > 40 * H) { go(e, 'nova'); Snd.p('nova'); quake(8); for (let k = 0; mad && k < 8; k++) { const a = k / 8 * 6.283; shoot(cx, e.y + 35, Math.cos(a) * 3.4, Math.sin(a) * 3.4, 0, 0); } } break;
    case 'nova': if (e.t > 26) go(e, 'rest'); break;
    case 'vanishW': fall(); if (e.t > 14) { burst(cx, e.y + 35, 26, '#f4eef6', 6, 0); Snd.p('fizz'); go(e, 'gone'); } break;
    case 'gone': if (e.t > 26 * H) { e.x = clampX(q ? q.x - e.w / 2 : e.x); e.y = 110; e.vy = 0; go(e, 'hang'); Snd.p('swap'); } break;
    case 'hang': if (e.t < 12) e.x = clampX(e.x + Math.max(-7, Math.min(7, dx * .15))); if (e.t > 24 * H) go(e, 'drop'); break;
    case 'drop': if (moveBox(R, e, 0, 19).ground) { e.vy = 0; boom(); for (const s of [-1, 1]) shoot(cx + s * 24, e.y + e.h, s * (mad ? 7 : 5.8), 0, 0, 1); if (mad && --e.n > 0) go(e, 'vanishW'); else go(e, 'rest'); } break;
    case 'rainW': e.vx = 0; fall(); if (e.t > 20 && e.t % 7 === 0) shoot(90 + Math.random() * (R.W - 180), 90, 0, 0, .3, 2); if (e.t > 90) go(e, 'idle'); break;
    default: go(e, 'idle');
  }
}
function snuffAll() { for (const o of things) if (o.k === 'lamba' && o.lit) { o.lit = false; o.off = tt + 420; delete lit[R.id][o.i]; } }
function stepShots() {
  for (const s of shots) { s.t++; if (s.k === 2 && s.t < 40) continue; s.vy += s.g; s.x += s.vx; s.y += s.vy; const v = R.at(s.x, s.y - (s.k === 1 ? 12 : 0)); if ((s.k < 3 || s.k === 4) && s.t > 3 && isWall(v) && v !== GRILLE) { s.gone = true; if (s.k !== 1) burst(s.x, s.y - 4, 7, '#a8e6df', 3); } if (s.k === 3 && s.t === 32) { Snd.p('boom'); quake(6); burst(s.x, s.y, 20, '#a8e6df', 8); } if (s.t > (s.k === 3 ? 60 : 400)) s.gone = true; }
  shots = shots.filter(s => !s.gone);
}

/* ---- Adım ---- */
function step() {
  tt++; pollPad(); if (mode === 'menu') { cam.x = (Math.sin(tt / 700) * .5 + .5) * Math.max(0, R.W - VW); return clr(); }
  const co = here().length > 0, frozen = ov() && !co; if (!frozen) netRecv();
  if (tt % 2 === 0) netSend();
  if (stop > 0) { stop--; return; }
  if (frozen) return clr(); G.time++;
  if (ov()) for (const k in K) K[k] = 0;
  stepMe(); if (!P) return clr();
  if (host) { for (const e of [...foes]) if (!e.dead) stepFoe(e); foes = foes.filter(e => !e.dead); } else for (const e of foes) { if (e.tx !== undefined) { e.x += (e.tx - e.x) * .45; e.y += (e.ty - e.y) * .45; } }
  for (const e of foes) if (e.fl > 0) e.fl--; stepShots();
  for (const q of Net.peers.values()) { q.sx += (q.d.x - q.sx) * .4; q.sy += (q.d.y - q.sy) * .4; if (q.sl && ++q.sl.t > 14) q.sl = null; }
  const bo = foes.find(e => BOSS[e.k]); bossOn = !!bo && bo.st !== 'sleep'; Snd.boss = bossOn; R.shut = bossOn && (R.shut || P.x > 130); R.setGates(f => f === '!' ? R.shut : !G.fl[f]);
  if (bossOn || (R.def.boss && bo)) for (const o of things) if (o.k === 'lamba' && o.lit && tt - o.at > 1300) { o.lit = false; o.off = tt + 240; delete lit[R.id][o.i]; }
  for (const p of parts) { p.t++; if (p.coin && p.t > 28) { const a = Math.atan2(P.y + 20 - p.y, P.x + 11 - p.x); p.vx += (Math.cos(a) * 9 - p.vx) * .2; p.vy += (Math.sin(a) * 9 - p.vy) * .2; if (Math.hypot(P.y + 20 - p.y, P.x + 11 - p.x) < 16) { p.t = 999; Snd.p('coin'); } } else p.vy += p.g; p.x += p.vx; p.y += p.vy; } parts = parts.filter(p => p.t < p.l);
  const gx = P.x + 11 + P.f * 60 - VW / 2, gy = P.y + 10 + (K.d && P.ground ? 90 : K.u && P.ground ? -70 : 0) - VH * .55; cam.x += (gx - cam.x) * .08; cam.y += (gy - cam.y) * (Math.abs(P.vy) > 9 ? .2 : .1); clampCam(); if (shake > 0) shake *= .86; if (shake < .4) shake = 0;
  if (queue.length && fade > .9) { const id = queue.shift(); texCache[id] = paintRoom(buildRoom(id, {}), TS()); } else if (fade > 0) fade -= .06; if (banner && ++banner.t > 190) banner = null; if (toast && ++toast.t > 200) toast = null; clr();
}
const clr = () => { for (const k in once) delete once[k]; };
function clampCam() { cam.x = Math.max(0, Math.min(R.W - VW, cam.x)); cam.y = Math.max(0, Math.min(R.H - VH, cam.y)); }

/* ---- Çizim ---- */
let LC = mk(256, 136), LX = LC.getContext('2d'), GC = mk(256, 136), GX = GC.getContext('2d'), BC = mk(8, 8), BX = BC.getContext('2d', { alpha: false });
function resize() { const w = innerWidth, h = innerHeight; VW = Math.round(Math.max(640, Math.min(1040, VH * w / h))); const k = Math.min(w / VW, h / VH); cv.style.width = VW * k + 'px'; cv.style.height = VH * k + 'px'; S = QL < 2 ? (QL ? 1.2 : .85) : Math.min(1.5, Math.max(1, k * (devicePixelRatio || 1))); cv.width = VW * S; cv.height = VH * S; LC.width = VW / 4 | 0; LC.height = VH / 4 | 0; const bq = QL > 1 ? .7 : .5; BC.width = VW * bq | 0; BC.height = VH * bq | 0; GC.width = LC.width; GC.height = LC.height; sprites.clear(); if (R) clampCam(); }
addEventListener('resize', resize);
function draw() {
  const D = R.def, pl = PAL[D.pal]; X.setTransform(S, 0, 0, S, 0, 0); X.globalAlpha = 1;
  const cx = cam.x + (shake ? (Math.random() - .5) * shake : 0), cy = cam.y + (shake ? (Math.random() - .5) * shake : 0);
  const bz = BC.width / VW; BX.setTransform(bz, 0, 0, bz, 0, 0); drawBG(BX, D.pal, cx, cy, VW, VH, R.H, tt); fog(BX, D.pal, cx, cy, VW, VH, tt, .2, .6); X.drawImage(BC, 0, 0, VW, VH); X.save(); X.translate(-cx, -cy); const k = tex.width / R.W;
  const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(VW, R.W - sx), sh = Math.min(VH, R.H - sy);
  const vis = (a, b, m) => a > cx - m && a < cx + VW + m && b > cy - m && b < cy + VH + m;
  for (const o of things) if (vis(o.x, o.y - 40, 110) && !((o.k === 'testi' || o.k === 'cini') && G?.fl[o.n]) && !(o.k === 'item' && (G?.ab[o.n] || (o.n === 'buhar' && !G?.fl.boss1) || (o.n === 'duvar' && !G?.fl.boss3)))) drawThing(X, o, tt);
  X.drawImage(tex, sx * k, sy * k, sw * k, sh * k, sx, sy, sw, sh);
  for (const q of D.gates || []) if (R.at(q[0] * T + 5, q[1] * T + 5) === GATE) { X.fillStyle = pl.deep; X.fillRect(q[0] * T + 4, q[1] * T, 32, q[2] * T); X.fillStyle = '#c9515c'; for (let j = 0; j < q[2]; j++) { X.fillRect(q[0] * T + 8, q[1] * T + j * T + 4, 24, 4); X.beginPath(); X.arc(q[0] * T + 20, q[1] * T + j * T + 23, 7, 0, 7); X.fill(); } }
  for (const e of foes) { if (!vis(e.x + e.w / 2, e.y + e.h / 2, 200)) continue; drawEnemy(X, e, tt, pl); if (e.k === 'golge' && (e.st === 'nova' || e.st === 'novaW')) { X.strokeStyle = '#f4eef6'; X.globalAlpha = e.st === 'nova' ? Math.max(0, 1 - e.t / 22) : .25; X.lineWidth = e.st === 'nova' ? 9 : 2; X.beginPath(); X.arc(e.x + 20, e.y + 35, e.st === 'nova' ? 60 + Math.min(12, e.t) * 6.5 : 135, 0, 7); X.stroke(); X.globalAlpha = 1; } if (e.st === 'thrust' && e.t < 12) { X.globalAlpha = .5; X.fillStyle = '#dff4f2'; X.fillRect(e.f > 0 ? e.x + 60 : e.x - 150, e.y + 74, 150, 5); X.globalAlpha = 1; } }
  X.fillStyle = pl.edge; for (let i = 0; i < (QL > 1 ? 34 : 12); i++) { const a = ((i * 173.3 + tt * (.12 + i % 5 * .05)) % VW + VW) % VW, b = ((i * 97.7 - tt * (.08 + i % 3 * .06)) % VH + VH) % VH; X.globalAlpha = .12 + .22 * Math.abs(Math.sin(tt / 70 + i)); X.fillRect(cx + a, cy + b, 1 + i % 3 * .7, 1 + i % 3 * .7); } X.globalAlpha = 1;
  for (const s of shots) drawShot(s);
  if (mode !== 'menu') {
    for (const q of here()) { if (!(q.d.hp > 0)) continue; drawHero(X, q.sx, q.sy, q.d.f < 0 ? -1 : 1, q.d.a | 0, q.d.c | 0, tt, +q.d.vx || 0, q.id, !q.sl && !q.d.em); if (q.sl) drawSlash(X, q.sx, q.sy, q.sl.f, q.sl.d, q.sl.t / 14, q.d.c | 0, q.sl.id); if (Array.isArray(q.d.em)) drawThrown(X, +q.d.em[0] || 0, +q.d.em[1] || 0, +q.d.em[2] || 0, q.d.c | 0, tt); X.fillStyle = '#f1e8d2'; X.font = '600 15px Grenze, Georgia, serif'; X.textAlign = 'center'; X.fillText(name(q.d), q.sx, q.sy - 66); X.textAlign = 'left'; }
    if (!dying && !(inv > 0 && inv % 10 > 5 && !novaT)) drawHero(X, P.x + 11, P.y + 44, P.f, anim(), prefs.c, tt, P.vx, 'me', !atk && !P.em);
    if (atk) drawSlash(X, P.x + 11, P.y + 44, atk.f, atk.d, atk.t / 14, prefs.c, atk.id);
    if (P.em) { drawThrown(X, P.em.x, P.em.y, P.em.a || 0, prefs.c, tt); if (P.em.stuck) { X.strokeStyle = FLAMES[prefs.c][1]; X.globalAlpha = .6; X.lineWidth = 2; X.beginPath(); X.arc(P.em.x, P.em.y, 16, 0, 6.283 * (1 - P.em.t / 95)); X.stroke(); X.globalAlpha = 1; } }
    if (novaT) { X.strokeStyle = FLAMES[prefs.c][0]; X.lineWidth = novaT / 2.5; X.globalAlpha = novaT / 26; X.beginPath(); X.arc(P.x + 11, P.y + 20, 130 - novaT * 3, 0, 7); X.stroke(); X.globalAlpha = 1; }
  }
  for (const p of parts) { X.globalAlpha = p.coin ? 1 : 1 - p.t / p.l; X.fillStyle = p.c; X.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); } X.globalAlpha = 1; X.restore();
  if (QL > 1) fog(X, D.pal, cx, cy, VW, VH, tt + 900, .1, 1.1); if (QL > 1 && mode !== 'menu') fore(X, D.pal, cx, cy, VW, VH, R.H);
  // karanlık: ışıklar yarıkları açar
  const all = G?.done, w = LC.width, h = LC.height, z = w / VW; LX.globalCompositeOperation = 'source-over'; LX.globalAlpha = 1; LX.clearRect(0, 0, w, h); LX.globalAlpha = all ? D.dark * .35 : D.dark; LX.fillStyle = pl.deep; LX.fillRect(0, 0, w, h); LX.globalCompositeOperation = 'destination-out';
  const L = [], add = (x, y, r, c, a) => { if (x + r > cx && x - r < cx + VW && y + r > cy && y - r < cy + VH) L.push([x - cx, y - cy, r, c, a]); };
  if (mode !== 'menu' && !dying) add(P.x + 11, P.y + 6, 250 + (novaT ? 160 : 0) + Math.sin(tt / 7) * 4, FLAMES[prefs.c][0], .22); if (P?.em) add(P.em.x, P.em.y, 170, FLAMES[prefs.c][0], .4);
  for (const q of here()) if (mode !== 'menu' && q.d.hp > 0) { const c = (FLAMES[q.d.c] || FLAMES[0])[0]; add(q.sx, q.sy - 38, 240, c, .28); if (Array.isArray(q.d.em)) add(+q.d.em[0], +q.d.em[1], 160, c, .35); }
  for (const o of things) { if (o.lit) add(o.x, o.y - (o.k === 'buyuk' || o.k === 'son' ? 130 : 62), o.k === 'buyuk' || o.k === 'son' ? 700 : 290, '#ff8a4a', .3); else if (o.k === 'muhur') add(o.x, o.y - 30, 60, '#c9515c', .3); else if (o.k === 'bench') add(o.x, o.y - 40, 170, '#5fb3a6', .1); else if ((o.k === 'item' && !G?.ab[o.n] && (o.n === 'kor' || (o.n === 'buhar' ? G?.fl.boss1 : G?.fl.boss3))) || (o.k === 'testi' && !G?.fl[o.n])) add(o.x, o.y - 40, 130, '#ffb27a', .3); }
  for (const s of shots) if (s.k !== 9) add(s.x, s.y, 70, '#7fd6d0', .3); for (const e of foes) if (e.k !== 'damla' && e.k !== 'agiz' && e.st !== 'under' && e.st !== 'gone') add(e.x + e.w / 2 + e.f * 6, e.y + e.h * .4, BOSS[e.k] ? 190 : 75, '#ff7a5a', .1);
  LX.globalAlpha = 1; const wg = glow('#ffffff'); for (const l of L) LX.drawImage(wg, (l[0] - l[2]) * z, (l[1] - l[2]) * z, l[2] * 2 * z, l[2] * 2 * z); if (QL < 2) { LX.globalCompositeOperation = 'source-over'; LX.drawImage(vignette(VW, VH), 0, 0, w, h); } X.drawImage(LC, 0, 0, VW, VH);
  GX.globalCompositeOperation = 'source-over'; GX.globalAlpha = 1; GX.fillStyle = '#000'; GX.fillRect(0, 0, w, h); GX.globalCompositeOperation = 'lighter'; for (const l of L) { const q = l[2] * .8; GX.globalAlpha = l[4]; GX.drawImage(glow(l[3]), (l[0] - q) * z, (l[1] - q) * z, q * 2 * z, q * 2 * z); } X.globalCompositeOperation = 'lighter'; X.drawImage(GC, 0, 0, VW, VH); X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1;
  if (QL > 1) finish(X, VW, VH, tt, reduce);
  if (mode === 'menu') { const z = VW < 760 ? 3.6 : 5.4; X.save(); X.translate(VW * .72, VH * .86); X.scale(z, z); drawHero(X, 0, 0, -1, 0, prefs.c, tt, 0, 'menu'); X.restore(); } else hud(); if (fade > 0) { X.globalAlpha = Math.min(1, fade); X.fillStyle = pl.deep; X.fillRect(0, 0, VW, VH); X.globalAlpha = 1; } if (dying > 60) { X.globalAlpha = Math.min(1, (dying - 60) / 30); X.fillStyle = '#05080c'; X.fillRect(0, 0, VW, VH); X.globalAlpha = 1; }
}
function drawShot(s) {
  if (s.k === 0) { X.fillStyle = '#15323c'; X.beginPath(); X.arc(s.x, s.y, 10, 0, 7); X.fill(); X.fillStyle = '#8fe3dc'; X.beginPath(); X.arc(s.x, s.y, 7, 0, 7); X.fill(); X.fillStyle = '#fff'; X.fillRect(s.x - 4, s.y - 4, 3, 3); }
  else if (s.k === 4) drawThrown(X, s.x, s.y, s.vx < 0 ? Math.PI : 0, 5, tt);
  else if (s.k === 1) { X.fillStyle = '#e7dcc0'; const d = Math.sign(s.vx); X.beginPath(); X.moveTo(s.x - d * 26, s.y); X.quadraticCurveTo(s.x - d * 6, s.y - 12, s.x + d * 4, s.y - 40); X.quadraticCurveTo(s.x + d * 22, s.y - 20, s.x + d * 12, s.y); X.fill(); }
  else if (s.k === 2) { if (s.t < 40) { X.globalAlpha = .25 + .25 * Math.sin(s.t / 2); X.fillStyle = '#ff9a8a'; X.fillRect(s.x - 2, 80, 4, R.H - 160); X.globalAlpha = 1; } X.fillStyle = s.t < 40 ? '#c9515c' : '#e8737a'; X.beginPath(); X.moveTo(s.x, s.y - 18); X.quadraticCurveTo(s.x + 14, s.y + 8, s.x, s.y + 14); X.quadraticCurveTo(s.x - 14, s.y + 8, s.x, s.y - 18); X.fill(); }
  else if (s.k === 3) { if (s.t < 32) { X.fillStyle = '#a8e6df'; X.globalAlpha = .7; for (let k = 0; k < 5; k++) X.fillRect(s.x - 26 + k * 12, s.y - 4 - (s.t * 2 + k * 9) % 22, 5, 5); X.globalAlpha = .3; X.fillRect(s.x - 26, s.y - 5, 52, 5); X.globalAlpha = 1; } else { const u = Math.min(1, (s.t - 31) / 4) * (s.t > 54 ? (60 - s.t) / 6 : 1), hh = 195 * u; X.fillStyle = '#4fa8ad'; X.fillRect(s.x - 27, s.y - hh, 54, hh); X.fillStyle = '#c8f5ef'; X.fillRect(s.x - 12, s.y - hh - 6, 18, hh); X.beginPath(); X.arc(s.x, s.y - hh, 30 * u, 0, 7); X.fill(); } }
}
function hud() {
  const c = FLAMES[prefs.c]; 
  for (let i = 0; i < G.mh; i++) { const x = 30 + i * 27; if (i < hp) ink(X, x, 26, 24, tt + i * 5, q => flame(q, x, 32, 1.35, prefs.c, tt + i * 17), 2, 'hud' + i, 4, prefs.c); else { X.fillStyle = '#3b4f4c'; X.beginPath(); X.arc(x, 31, 4, 0, 7); X.fill(); } }
  const n = tank(); for (let i = 0; i < n; i++) { X.fillStyle = i < oil ? (Math.floor(i / 3) < Math.floor(oil / 3) ? '#ffd27a' : '#b98a4a') : '#2b403e'; X.fillRect(20 + i * 12 + Math.floor(i / 3) * 5, 47, 10, 7); }
  X.font = '600 20px Grenze, Georgia, serif'; X.fillStyle = '#5fb3a6'; X.fillRect(20, 74, 11, 11); X.fillStyle = '#f0b98a'; X.fillRect(27, 80, 9, 9); X.fillStyle = '#f1e8d2'; X.fillText(G.sh, 44, 88); X.textAlign = 'center';
  const out = (s, x, y) => { X.lineWidth = 5; X.lineJoin = 'round'; X.strokeStyle = '#071314'; X.strokeText(s, x, y); X.fillText(s, x, y); };
  if (near && mode === 'play') { X.font = '600 18px Grenze, Georgia, serif'; out((coarse ? 'Konuş' : 'E') + ': ' + ({ bench: 'dinlen', npc: 'konuş', tas: 'oku' })[near.k], near.x - cam.x, near.y - cam.y - (near.k === 'npc' ? 96 : 84)); }
  if (banner) { X.globalAlpha = Math.min(1, banner.t / 25, (190 - banner.t) / 40); X.font = '700 52px "Grenze Gotisch", Grenze, serif'; out(banner.s, VW / 2, 130); const bw = Math.min(150, banner.t * 4); X.strokeStyle = '#f1e8d2'; X.lineWidth = 1.5; X.beginPath(); X.moveTo(VW / 2 - bw, 152); X.quadraticCurveTo(VW / 2, 148, VW / 2 + bw, 153); X.stroke(); X.globalAlpha = 1; }
  if (toast) { X.globalAlpha = Math.min(1, toast.t / 10, (200 - toast.t) / 30); X.font = '600 21px Grenze, Georgia, serif'; out(toast.s, VW / 2, 178); X.globalAlpha = 1; }
  if (prefs.fps) { X.textAlign = 'left'; X.font = '600 16px Grenze, Georgia, serif'; X.fillText(fps + ' FPS, en uzun kare ' + worst + ' ms', 20, 112); X.textAlign = 'center'; }
  const b = bossOn && foes.find(e => BOSS[e.k]); if (b) { const w = VW * .5, x = VW / 2 - w / 2; X.font = '700 26px "Grenze Gotisch", Grenze, serif'; out(R.def.name, VW / 2, VH - 38); X.fillStyle = '#0b1c1d'; X.fillRect(x - 3, VH - 29, w + 6, 14); X.fillStyle = '#e4574a'; X.fillRect(x, VH - 26, w * Math.max(0, b.hp / b.mh), 8); }
  X.textAlign = 'left';
}

/* ---- Oda kodu (Claude dışında) ---- */
async function link(code) {
  if (Net.busy) return; Net.busy = true; Net.note = code ? 'Odaya bağlanılıyor...' : 'Oda kuruluyor...'; netText();
  try { const r = await LinkNet.open(code); Net.code = r.code; Net.note = ''; attach(r); }
  catch (e) { Net.note = e.type === 'peer-unavailable' ? 'Bu kodla açık bir oda yok. Kodu ve arkadaşının oyununun açık olduğunu kontrol et.' : 'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene ya da başka bir ağdan bağlan.'; }
  Net.busy = false; netText();
}
if (!inClaude) for (const d of document.querySelectorAll('.link')) {
  d.hidden = false; const inp = d.querySelector('input'), clean = () => inp.value.toUpperCase().replace(/İ/g, 'I').replace(/[^A-Z0-9]/g, '').slice(0, 5); const m = /^#oda-([A-Za-z0-9]{5})$/.exec(location.hash); if (m) inp.value = m[1].toUpperCase();
  const join = () => { const c = clean(); if (c.length === 5) link(c); else { Net.note = 'Oda kodu 5 karakter.'; netText(); } }; inp.onkeydown = e => { if (e.key === 'Enter') join(); };
  d.onclick = async e => { const k = e.target.dataset?.l; if (k === 'new') link(); if (k === 'join') join(); if (k === 'leave') { Net.room?.leave(); Net.note = ''; netText(); } if (k === 'copy') { const u = location.href.split('#')[0] + '#oda-' + Net.code; try { await navigator.clipboard.writeText(u); e.target.textContent = 'Kopyalandı'; } catch { e.target.textContent = u; } setTimeout(() => e.target.textContent = 'Davet linkini kopyala', 2500); } };
}

/* ---- Döngü ---- */
function menuInit() { G = fix(store.get('sonkandil1')) || G; $('bcont').hidden = !store.get('sonkandil1'); $('bnew').className = $('bcont').hidden ? 'go' : ''; $('bnew').textContent = 'Yeni oyun'; Snd.boss = false; G = G || fresh(); R = null; enter('B', 500, 22 * T, 1); G = fix(store.get('sonkandil1')); foes = []; cam.y = 400; clampCam(); fade = 0; banner = null; }
const STEP = 1000 / 60; let last = 0, acc = 0, slow = 0, fr = 0, fps = 60, drawn = 0, fpsT = 0, worst = 0, wMax = 0, lastD = 0;
function loop(t) {
  requestAnimationFrame(loop); let dt = t - last; last = t;
  if (dt < 200) { fr++; if (dt > 21) slow++; } if (fr >= 90) { if (slow > 30 && QL > 0) { QL--; resize(); } fr = slow = 0; }
  if (Math.abs(dt - STEP) < 2) dt = STEP; // 60 Hz ekranda her kareye tam bir adım
  acc = Math.min(acc + dt, 84); let n = 0; while (acc > STEP - .5) { step(); acc -= STEP; n++; } if (n) { draw(); drawn++; wMax = Math.max(wMax, t - lastD); lastD = t; }
  if (t - fpsT > 1000) { fps = Math.round(drawn * 1000 / (t - fpsT)); drawn = 0; fpsT = t; worst = Math.round(wMax); wMax = 0; }
}
resize(); setMode('menu'); menuInit(); netText(); requestAnimationFrame(loop);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !Net.peers.size) esc(); Snd.ac?.suspend(); } else Snd.ac?.resume(); });
window.__t = { get s() { return { mode, R, P, foes, shots, hp, oil, G, host, things, bossOn, cam, dm, Net }; }, enter, begin, get QL() { return QL; }, set QL(v) { QL = v; resize(); }, setMode, K, once, step, draw, set hp(v) { hp = v; }, set prefsC(v) { prefs.c = v; } };
}
