// Phones talk straight to the TV page over WebRTC. The public PeerJS service only
// introduces them to each other.
const PREFIX = 'who-took-the-pie-';
// Which update of the site this page is running (see tools/stamp.mjs).
export const BUILD = new URL(import.meta.url).searchParams.get('v') || '';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

// For local testing only: ?broker=9000 uses a matchmaking server on this computer.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const port = local && Number(new URLSearchParams(location.search).get('broker'));
const OPTIONS = port ? { host: location.hostname, port, path: '/', secure: false } : {};
export const testQuery = port ? `&broker=${port}` : '';
export const testSeconds = port ? Number(new URLSearchParams(location.search).get('secs')) : 0;

// on: {open(code), status(ok), message(conn, data), close(conn)}
export function hostRoom(savedCode, on) {
  let code = savedCode, tries = 0, peer;
  const conns = new Set();
  const open = () => {
    code ||= Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    peer = new window.Peer(PREFIX + code, OPTIONS);
    const mine = peer;
    let dead = false;
    const again = ms => { if (!dead) { dead = true; mine.destroy(); setTimeout(open, ms); } };
    mine.on('open', () => { tries = 0; on.open(code); on.status(true); });
    mine.on('connection', conn => {
      conn.seen = Date.now();
      conns.add(conn);
      conn.on('data', d => { conn.seen = Date.now(); on.message(conn, d); });
      const gone = () => { if (conns.delete(conn)) on.close(conn); };
      conn.on('close', gone);
      conn.on('error', gone);
    });
    // Phones already connected keep working while this reconnects.
    mine.on('disconnected', () => { if (!dead) { on.status(false); setTimeout(() => { if (!dead && !mine.destroyed && mine.disconnected) mine.reconnect(); }, 2000); } });
    mine.on('error', e => {
      if (e.type === 'unavailable-id') { // our own old page may still hold the code for a moment
        if (++tries > 8 || !savedCode) { code = null; savedCode = null; tries = 0; }
        again(code ? 2500 : 50);
      } else if (!mine.open && !conns.size && e.type !== 'peer-unavailable') { on.status(false); again(3000); }
    });
  };
  open();
}

// on: {open(), message(data), status('connecting'|'notfound'|'lost')}
export function joinRoom(code, on) {
  let peer, conn, timer, last = 0, failures = 0, stopped = false;
  const retry = why => {
    if (stopped) return;
    clearTimeout(timer);
    failures++;
    on.status(why);
    const old = peer; peer = conn = null;
    old?.destroy();
    timer = setTimeout(connect, Math.min(1000 * failures, 4000));
  };
  const connect = () => {
    const mine = peer = new window.Peer(OPTIONS);
    const live = f => (...a) => { if (!stopped && peer === mine) f(...a); };
    timer = setTimeout(live(() => retry('lost')), 12000);
    mine.on('open', live(() => {
      conn = mine.connect(PREFIX + code, { serialization: 'json', reliable: true });
      conn.on('open', live(() => { clearTimeout(timer); failures = 0; last = Date.now(); on.open(); }));
      conn.on('data', live(d => { last = Date.now(); on.message(d); }));
      conn.on('close', live(() => retry('lost')));
      conn.on('error', live(() => retry('lost')));
    }));
    mine.on('error', live(e => { if (!conn?.open) retry(e.type === 'peer-unavailable' ? 'notfound' : 'lost'); }));
  };
  on.status('connecting');
  connect();
  const beat = setInterval(() => {
    if (!conn?.open) return;
    if (Date.now() - last > 7000) retry('lost');
    else conn.send({ t: 'ping' });
  }, 1000);
  return {
    send(m) { if (conn?.open) conn.send(m); },
    stop() { stopped = true; clearInterval(beat); clearTimeout(timer); peer?.destroy(); },
  };
}

// Keeps the screen on while the page is showing, where the browser allows it.
export function stayAwake() {
  const ask = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); };
  ask();
  document.addEventListener('visibilitychange', ask);
}
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const store = {
  get(k, box = localStorage) { try { return JSON.parse(box.getItem('pie-' + k)); } catch { return null; } },
  set(k, v, box = localStorage) { try { box.setItem('pie-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
