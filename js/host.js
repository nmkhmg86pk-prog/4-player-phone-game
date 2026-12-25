// Runs the TV's side of a room: seats phones, passes on their taps, sends them their view.
import { BUILD, hostRoom, stayAwake, store } from './net.js?v=6233645e';
import * as sound from './sound.js?v=6233645e';

// onAct returns false when a tap changes nothing the phones need to hear about.
export function openRoom(gameName, game, draw, onAct = () => {}) {
  const seats = new Map(); // seat id -> connection
  const room = { code: store.get('code', sessionStorage) || '', online: false, update };
  function broadcast() {
    for (const [id, conn] of seats) {
      const v = game.view(id);
      if (!v) seats.delete(id);
      else if (conn.open) conn.send({ ...v, build: BUILD });
    }
  }
  function update() { broadcast(); draw(); }
  function receive(conn, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      if (typeof m.token !== 'string' || !m.token || m.token.length > 64) return;
      const before = game.s.players.length, id = game.join(m.token, m.name);
      if (id === null) return void conn.send({ full: true });
      const old = seats.get(id);
      seats.set(id, conn);
      conn.seat = id;
      if (old && old !== conn) { old.seat = undefined; old.close(); }
      if (game.s.players.length > before) sound.play('join');
    } else if (conn.seat !== undefined) {
      const p = game.player(conn.seat);
      if (!p || seats.get(conn.seat) !== conn) { conn.seat = undefined; return void conn.send({ again: true }); }
      if (!p.connected) game.setConnected(conn.seat, true); // a phone that woke up
      if (m.t === 'ping' || onAct(conn.seat, m) === false) return;
    } else if (m.t === 'ping') return void conn.send({ again: true });
    update();
  }
  function gone(conn, closed) {
    if (conn.seat === undefined || seats.get(conn.seat) !== conn) return;
    if (closed) seats.delete(conn.seat);
    if (game.player(conn.seat)?.connected) { game.setConnected(conn.seat, false); update(); }
  }
  stayAwake();
  hostRoom(room.code || null, {
    open(c) { room.code = c; store.set('code', c, sessionStorage); update(); },
    status(ok) { room.online = ok; update(); },
    message: receive,
    close: conn => gone(conn, true),
  });
  let kept = 0;
  const beat = setInterval(() => {
    for (const conn of seats.values()) if (Date.now() - conn.seen > 5000) gone(conn, false);
    broadcast();
    if (Date.now() - kept > 900) { kept = Date.now(); store.set('match', { game: gameName, s: game.s }, sessionStorage); }
  }, 450);
  room.close = () => clearInterval(beat);
  return room;
}
