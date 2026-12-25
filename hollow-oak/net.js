// Live link without a server of our own: phones connect straight to the big screen (WebRTC).
// A free public "introducer" (PeerJS) is used only to help the devices find each other.
{
  const PRE = 'hollow-oak-four-', AZ = 'ABCDEFGHJKMNPQRSTUVWXYZ', subs = [], mine = {}, links = new Map();
  const mem = { get(k) { try { return sessionStorage.getItem(k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch {} } };
  const rnd = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => AZ[v % AZ.length]).join('');
  let id = mem.get('oak4-id'); if (!id) mem.set('oak4-id', id = rnd(10));
  let peer = null, mode = '', seq = 0, tries = 0, began = 0, opening = 0;
  const tell = () => subs.forEach(f => f());
  const status = s => { if (NET.status !== s) { NET.status = s; tell(); } };
  const pack = () => ({ n: ++seq, p: mine });
  const send = () => { const m = pack(); for (const [c] of links) if (c.open) try { c.send(m); } catch {} };
  const list = () => { NET.peers = [...links].filter(([, l]) => l.p).map(([c, l]) => ({ peer: c.connectionId, presence: l.p })); tell(); };
  const drop = c => { if (links.delete(c)) { try { c.close(); } catch {} list(); } };

  function wire(c) {
    const l = { p: null, n: 0, at: Date.now() };
    c.on('open', () => { l.at = Date.now(); links.set(c, l); c.send(pack()); });
    c.on('data', m => {
      l.at = Date.now();
      if (!m || typeof m !== 'object' || !(m.n > l.n) || !m.p || typeof m.p !== 'object') return; // late or odd packets
      l.n = m.n; const s = JSON.stringify(m.p); if (s.length > 4000) return;
      links.set(c, l);
      if (mode === 'phone') { opening = 0; began = Date.now(); status('on'); }
      if (s !== l.s) { l.s = s; l.p = m.p; list(); }
    });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  }
  const fresh = name => { const o = window.PEER_OPTS || {}; return name ? new Peer(name, o) : new Peer(o); };

  function host() {
    peer = fresh(PRE + NET.code);
    peer.on('open', () => { tries = 0; status('on'); tell(); });
    peer.on('connection', wire);
    peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500));
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && ++tries > 4) { tries = 0; NET.code = rnd(5); mem.set('oak4-code', NET.code); }
      if (['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) {
        if (e.type !== 'unavailable-id' && !links.size) status('off');
        if (e.type === 'unavailable-id' || peer.destroyed) { peer.destroy(); setTimeout(host, 2000); }
      } else if (e.type === 'browser-incompatible') status('off');
    });
  }
  function dial() {
    if (!peer || peer.destroyed) { peer = fresh(); peer.on('open', dial); peer.on('error', () => { opening = 0; }); return; }
    if (peer.disconnected) return peer.reconnect();
    if (peer.open) wire(peer.connect(PRE + NET.code, { reliable: false, serialization: 'json' }));
  }

  const NET = window.NET = {
    id, code: '', status: 'joining', peers: [],
    onChange(fn) { subs.push(fn); },
    set(patch) { const a = JSON.stringify(mine); Object.assign(mine, patch); if (JSON.stringify(mine) !== a) send(); },
    async leave() { mine.away = true; send(); await new Promise(r => setTimeout(r, 150)); peer?.destroy(); },
    tv() { return NET.peers.find(p => p.presence.k === 'tv') || null; },
    joinUrl() { return location.href.split('#')[0] + '#join-' + NET.code; },
    start(m, code) {
      mode = m; NET.code = code || (m === 'tv' && mem.get('oak4-code')) || rnd(5); mem.set('oak4-code', NET.code); began = Date.now();
      m === 'tv' ? host() : (opening = Date.now(), dial());
      setInterval(() => {
        send(); // repeats make up for any lost packet
        const now = Date.now();
        for (const [c, l] of [...links]) if (now - l.at > 3000) drop(c);
        if (m === 'phone' && !links.size) {
          if (NET.status === 'on') { began = now; status('joining'); }
          if (now - began > 12000) status('off');
          if (now - opening > 5000) { opening = now; dial(); }
        }
      }, 250);
    }
  };
}
