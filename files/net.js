/* Pusat: oda kodlu bağlantı (GitHub Pages gibi normal siteler için). PeerJS ile tarayıcılar doğrudan konuşur.
   Odayı kuran merkezdir: katılanların durumunu diğerlerine aktarır. Oyuna Claude odasıyla aynı arayüzü sunar. */
const LinkNet = {
  PRE: 'pusat-oyun-',
  lib: null,
  load() { return this.lib || (this.lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = ok; s.onerror = () => { this.lib = null; no(new Error('lib')); }; document.head.append(s); })); },
  /* code yoksa yeni oda kurar. Çözülünce { code, presence, onPeers, onConnection, leave } döner */
  async open(code) {
    await this.load(); const opt = window.PUSAT_PEER || {}, host = !code;
    const abc = 'ABCDEFGHJKLMNPQRSTUVYZ23456789', mkCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), v => abc[v % abc.length]).join('');
    const start = id => new Promise((ok, no) => { const p = id ? new Peer(id, opt) : new Peer(opt); const to = setTimeout(() => { p.destroy(); no(new Error('timeout')); }, 15000); p.once('open', () => { clearTimeout(to); ok(p); }); p.once('error', e => { clearTimeout(to); p.destroy(); no(e); }); });
    let peer; if (host) { for (let k = 0; ; k++) { code = mkCode(); try { peer = await start(this.PRE + code); break; } catch (e) { if (e.type !== 'unavailable-id' || k > 3) throw e; } } } else peer = await start();
    const me = peer.id, conns = new Map, peers = new Map; let mine = {}, cbP = () => { }, cbC = () => { }, open = true, seq = 0, last = 0;
    const fire = () => cbP({ peers: [{ peer: me, sameTab: true, kind: 'viewer', presence: mine }, ...peers.values()] });
    const send = (c, m) => { if (c.open && !(c.dataChannel?.bufferedAmount > 60000)) c.send(m); };
    const all = (m, but) => { for (const c of conns.values()) if (c !== but) send(c, m); };
    const drop = id => { if (peers.delete(id)) { if (host) all({ t: 'x', id }); fire(); } };
    const take = (id, n, d) => { if (typeof id !== 'string' || id === me || !d || typeof d !== 'object' || Array.isArray(d) || (!peers.has(id) && peers.size > 7)) return false; const o = peers.get(id); if (o && !(n > o.n)) return false; peers.set(id, { peer: id, sameTab: false, kind: 'viewer', presence: d, n, at: Date.now() }); fire(); return true; };
    const wire = c => {
      c.on('data', m => { if (!m || typeof m !== 'object') return; if (host) { if (m.t === 'p' && take(c.peer, m.n, m.d)) all({ t: 'p', id: c.peer, n: m.n, d: m.d }, c); } else if (m.t === 'p') take(m.id, m.n, m.d); else if (m.t === 'x') drop(m.id); });
      c.on('close', () => { conns.delete(c.peer); if (host) drop(c.peer); else end(); });
    };
    const push = () => { last = Date.now(); all({ t: 'p', id: me, n: ++seq, d: mine }); };
    const end = () => { if (!open) return; open = false; clearInterval(beat); peers.clear(); peer.destroy(); fire(); cbC(false); };
    peer.on('disconnected', () => { if (open && !peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch { } }, 1500); });
    if (host) peer.on('connection', c => { if (conns.size > 6) { c.close(); return; } c.on('open', () => { conns.set(c.peer, c); push(); for (const q of peers.values()) send(c, { t: 'p', id: q.peer, n: q.n, d: q.presence }); }); wire(c); });
    else await new Promise((ok, no) => {
      const c = peer.connect(this.PRE + code, { serialization: 'json', reliable: false }), bad = e => { clearTimeout(to); peer.destroy(); no(e); }, to = setTimeout(() => bad(new Error('timeout')), 15000);
      peer.once('error', bad); c.once('open', () => { clearTimeout(to); peer.off('error', bad); conns.set(c.peer, c); ok(); }); wire(c);
    });
    peer.on('error', () => { });
    const beat = setInterval(() => { if (Date.now() - last > 1500) push(); for (const [id, q] of peers) if (Date.now() - q.at > 12000) { drop(id); if (!host && id === this.PRE + code) end(); } }, 1000);
    return {
      code, presence(p) { mine = { ...mine, ...p }; for (const k in mine) if (mine[k] === null) delete mine[k]; if (Date.now() - last > 30) push(); return Promise.resolve(); },
      onPeers(f) { cbP = f; fire(); }, onConnection(f) { cbC = f; f(open); }, leave: end
    };
  }
};
