import { Match, SUSPENSE, ROUNDS } from './match.js';
import { hostRoom, stayAwake, esc, store, testQuery } from './net.js';
import * as sound from './sound.js';
import { setScene, toggleMusic, musicOn } from './music.js';

const $ = id => document.getElementById(id);
const day = { sky: '#c3e4f1', far: '#cfe8c4', mid: '#bfe0bb', near: '#a9d3a5', tree: '#8cc293' };
const dusk = { sky: '#8f86c4', far: '#8fa3bd', mid: '#7f97b0', near: '#a9b8d6', tree: '#6b86a0', night: 1 };
const dawn = { sky: '#fbd3cf', far: '#e3e6bd', mid: '#d2e0b5', near: '#bdd8a8', tree: '#a4c694' };
const gold = { sky: '#ffe39a', far: '#e6e3a6', mid: '#d3dc9e', near: '#bcd394', tree: '#a2c083' };
const LABEL = { hat: ['No hat', 'Hat'], boots: ['No boots', 'Boots'], scarf: ['No scarf', 'Scarf'] };

let match, code = '', online = false, last = '', lastPhase = '', tickAt = 0;
const seats = new Map(); // seat id -> connection

$('frontpie').innerHTML = pie();
if (testQuery) $('joinlink').href += '?' + testQuery.slice(1);
$('host').onclick = () => open(false);
// After a refresh, carry on with the same room.
const saved = store.get('match', sessionStorage);
if (saved) open(true);

function open(resume) {
  sound.unlock();
  document.body.className = 'tvpage';
  $('front').hidden = true;
  $('stage').hidden = false;
  match = new Match(Math.random, resume ? saved.s : null);
  stayAwake();
  hostRoom(resume ? saved.code : null, {
    open(c) { code = c; update(); },
    status(ok) { online = ok; update(); },
    message: receive,
    close(conn) { leave(conn); },
  });
  let then = performance.now(), sent = 0, kept = 0;
  setInterval(() => {
    const now = performance.now();
    match.tick(Math.min((now - then) / 1000, 1.5));
    then = now;
    for (const conn of seats.values()) if (Date.now() - conn.seen > 5000) quiet(conn);
    if (now - sent > 450) { sent = now; broadcast(); }
    if (now - kept > 1000) { kept = now; if (code) store.set('match', { code, s: match.s }, sessionStorage); }
    draw();
  }, 100);
}

function receive(conn, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') {
    if (typeof m.token !== 'string' || !m.token || m.token.length > 64) return;
    const before = match.s.players.length, id = match.join(m.token, m.name);
    if (id === null) return void conn.send({ full: true });
    const old = seats.get(id);
    seats.set(id, conn);
    conn.seat = id;
    if (old && old !== conn) { old.seat = undefined; old.close(); }
    if (match.s.players.length > before) sound.play('join');
  } else if (conn.seat !== undefined) {
    const p = match.player(conn.seat);
    if (!p || seats.get(conn.seat) !== conn) { conn.seat = undefined; return void conn.send({ again: true }); }
    if (!p.connected) match.setConnected(conn.seat, true); // a phone that woke up
    if (m.t === 'ping') return;
    const was = match.s.r && match.done(conn.seat);
    match.act(conn.seat, m);
    if (match.s.r && !was && match.done(conn.seat)) sound.play('done');
  } else if (m.t === 'ping') return void conn.send({ again: true });
  update();
}
function quiet(conn) { const p = match.player(conn.seat); if (p?.connected) { match.setConnected(conn.seat, false); update(); } }
function leave(conn) {
  if (conn.seat === undefined || seats.get(conn.seat) !== conn) return;
  seats.delete(conn.seat);
  match.setConnected(conn.seat, false);
  update();
}
function broadcast() {
  for (const [id, conn] of seats) {
    const v = match.view(id);
    if (!v) seats.delete(id);
    else if (conn.open) conn.send(v);
  }
}
function update() { if (match) { broadcast(); draw(); } }

const long = t => (t.length > 11 ? ' long' : '');
const tag = (p, text = p.name, extra = '') => `<span class="tag${long(text)}" style="background:var(--c${p.id})">${esc(text)}${extra}</span>`;
const row = (ps, foot, cls = () => '', opt = {}) => `<div class="row">${ps.map(p => `<div class="who ${cls(p)}"><div class="a">${animal(p.kind, match.s.r?.wear[p.id] || {}, opt)}</div>${foot(p)}</div>`).join('')}</div>`;
const title = (t, cls = '', style = 'top:5cqw') => `<div class="at big mid ${cls}" style="${style}">${t}</div>`;
// Largest size, up to max, at which text of this length fits the width (all in cqw).
const fit = (text, max, width) => Math.min(max, width / (text.length * .62)).toFixed(2);
const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

function joinURL() { return new URL(`play.html?r=${code}${testQuery}`, location.href).href; }

const SCENES = {
  lobby(s) {
    const qr = window.qrcode(0, 'M');
    qr.addData(joinURL()); qr.make();
    const kinds = ['rabbit', 'duck', 'badger', 'hedgehog'];
    const all = kinds.map((kind, id) => match.player(id) || { id, kind, empty: true });
    const n = match.online.length, held = s.round > 0;
    return [day, `<div class="at big" style="left:4cqw;top:4cqw;font-size:7cqw">Who Took<br>the Pie?</div>
      <div class="at" style="left:42cqw;top:4.5cqw;width:14cqw">${pie()}</div>
      <div class="at card" style="right:3cqw;top:2.5cqw;width:36cqw;padding:1.2cqw;display:flex;gap:1.6cqw;align-items:center">
      <div style="width:19cqw;height:19cqw;flex:none">${code ? qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) : ''}</div>
      <div>Scan to play<div style="font-size:1.8cqw;margin-top:1.4cqw">or enter</div><div id="code" class="big" style="font-size:4.4cqw">${code || '...'}</div></div></div>
      <div class="at" style="left:4cqw;top:20cqw;width:52cqw;display:flex;gap:2cqw;align-items:center">${n >= 3 ? `<button class="tvbtn" data-start>${held ? 'Carry on' : 'Start'}</button>` : `<span>${held ? 'Waiting for three players to carry on' : 'Needs three or four players'}</span>`}</div>
      ${row(all, p => p.empty ? '<span class="tag">Join in!</span>' : tag(p), p => p.empty ? 'empty' : p.connected ? '' : 'away')}`];
  },
  intro(s, ps) {
    const h = s.round === ROUNDS ? 'Last round: double points!' : `Round ${s.round} of ${ROUNDS}`;
    if (s.round > 1) return [dusk, title(h, 'light pop', 'top:8cqw;font-size:7cqw') + row(ps, p => tag(p, `${p.name} ${p.score}`))];
    return [dusk, `${title('Someone took the pie!', 'light')}<div class="at steps">
      <div class="card pop"><div class="pic">${animal('badger', {}, { pie: 1, happy: 1 })}</div>One of you is secretly the thief</div>
      <div class="card pop" style="animation-delay:1.2s"><div class="pic" style="display:grid;grid-template-columns:repeat(3,1fr);align-items:center">${item('hat')}${item('boots')}${item('scarf', 0)}</div>Three clues, but the thief fakes one</div>
      <div class="card pop" style="animation-delay:2.4s"><div class="pic" style="display:grid;grid-template-columns:repeat(3,1fr);align-items:center">${place('garden')}${place('pond')}${place('library')}</div>Say where you were, then vote!</div></div>
      <div class="at mid light" style="bottom:3cqw;font-size:2.8cqw">Keep your phone secret</div>`];
  },
  secret: (s, ps) => [dusk, title('Shh! Look at your phone', 'light') + `<div class="at mid light" style="top:12.5cqw;font-size:3cqw">Someone took the pie last night</div>`
    + row(ps, p => tag(p, `${p.name}: ${match.done(p.id) ? 'ready' : 'thinking'}`))],
  talk: (s, ps) => [dawn, `<div class="at big" style="left:3cqw;top:3cqw;font-size:4.2cqw">${match.cluesShown < 3 ? 'Here come the clues' : 'One clue is fake! Talk it out'}</div>
    <div class="line">${s.r.clues.slice(0, match.cluesShown).map((c, i, a) => `<div class="card clue"${i < a.length - 1 ? ' style="animation:none"' : ''}>${item(c.k, c.has)}${LABEL[c.k][c.has]}</div>`).join('')}</div>
    ${row(ps, p => tag(p, p.name, place(s.r.picks[p.id].place)))}`],
  vote: (s, ps) => [day, `${title('Who took the pie?', '', 'top:5cqw;font-size:6.4cqw')}<div class="at" style="left:43cqw;top:14cqw;width:14cqw">${pie()}</div>
    ${row(ps, p => tag(p, `${p.name}: ${match.done(p.id) ? 'voted' : 'choosing'}`))}`],
  reveal(s, ps) {
    if (s.el < SUSPENSE) return [dusk, title('The thief was...', 'light', 'top:9cqw;font-size:7.4cqw') + row(ps, p => tag(p), () => 'hop')];
    const r = s.r, t = match.player(r.thief), top = Math.max(8, ...s.players.map(p => p.score));
    const names = r.result.by.map(i => esc(match.player(i).name));
    const sub = r.result.caught ? `Caught by ${list(names)}` : names.length ? `Escaped! Only ${list(names)} knew` : 'Escaped! Nobody guessed';
    const c = r.clues.find(x => x.k === r.fake);
    return [gold, `<div class="at pop" style="left:3cqw;bottom:2cqw;width:34cqw;height:45cqw">${animal(t.kind, r.wear[t.id], { pie: 1, happy: !r.result.caught })}</div>
      <div class="at big" style="left:40cqw;top:4cqw;font-size:${fit(`It was ${t.name}!`, 7.4, 56)}cqw;white-space:nowrap">It was ${esc(t.name)}!</div><div class="at" style="left:40cqw;top:12.2cqw;font-size:3cqw;width:57cqw;height:5cqw;display:flex;align-items:center;line-height:1">${sub}</div>
      <div class="at card" style="left:40cqw;top:18cqw;width:56cqw;padding:1.2cqw 2cqw;display:flex;align-items:center;gap:2cqw;font-size:3cqw"><span style="width:9cqw;height:8cqw">${item(c.k, c.has)}</span><span>“${LABEL[c.k][c.has]}” was the fake clue</span></div>
      <div class="at bars">${[...s.players].sort((a, b) => b.score - a.score).map(p => `<div><b>${esc(p.name)}</b><div>${p.score ? `<span class="bar" style="width:${p.score / top * 30}cqw;background:var(--c${p.id})"></span>` : ''}<b>${p.score}</b>${r.result.gain[p.id] ? `<span>(+${r.result.gain[p.id]})</span>` : ''}</div></div>`).join('')}</div>`];
  },
  final(s) {
    const w = match.winners, top = Math.max(1, w[0]?.score || 0);
    return [gold, `${title(w.length > 1 ? `${list(w.map(p => esc(p.name)))}<br>share the pie!` : `${esc(w[0]?.name)} wins the pie!`, 'pop', `top:3cqw;font-size:${w.length > 1 ? 4.2 : fit(`${w[0]?.name} wins the pie!`, 7.4, 90)}cqw`)}
      <div class="at podium">${s.players.map(p => { const won = w.includes(p); return `<div><div class="${won ? 'hop' : ''}" style="height:${won ? 23 : 17}cqw">${animal(p.kind, {}, { happy: 1, pie: won })}</div><div class="step" style="height:${5 + 11 * p.score / top}cqw;background:var(--c${p.id})">${esc(p.name)} ${p.score}</div></div>`; }).join('')}</div>
      <button class="tvbtn at" style="right:3cqw;top:13cqw;font-size:2.4cqw" data-start>Play again</button>`];
  },
};
const TIMED = ['secret', 'talk', 'vote'];

function draw() {
  if (!match) return;
  const { s } = match;
  setScene(s.wait != null ? null : s.phase);
  const shown = s.phase === 'reveal' && s.el >= SUSPENSE;
  const key = JSON.stringify([s.phase, s.round, code, shown, match.cluesShown, s.players.map(p => [p.id, p.name, p.score, p.connected]), s.r && s.r.active.map(id => match.done(id)), s.r?.thief]);
  if (key !== last) {
    last = key;
    const ps = s.r ? s.r.active.map(id => match.player(id)) : s.players;
    const [bg, html] = SCENES[s.phase](s, ps);
    $('scene').innerHTML = `<div class="in">${village(bg)}${html}${TIMED.includes(s.phase) ? '<div class="at timer" id="timer"></div>' : ''}</div>`;
    const now = s.phase + shown + (s.phase === 'talk' ? match.cluesShown : '') + (s.phase === 'intro' ? s.round : '');
    if (now !== lastPhase) {
      if (lastPhase) sound.play(shown ? (s.r.result.caught ? 'caught' : 'escaped') : { reveal: 'drum', talk: 'clue', final: 'win' }[s.phase] || s.phase);
      lastPhase = now;
    }
    tickAt = 0;
  }
  const left = Math.max(0, Math.ceil(s.left)), t = $('timer');
  if (t && tickAt !== left) {
    tickAt = left;
    t.innerHTML = pieTimer(Math.max(.001, Math.min(.999, s.left / s.total)), left);
    if (left <= 5 && left > 0 && s.wait == null) sound.play('tick');
  }
  let v = '';
  if (s.wait != null) v = `<div class="veil in"><div class="card"><div class="big">Waiting for ${list(match.missing.map(i => esc(match.player(i).name)))}</div><p style="margin-top:2cqw;font-size:3cqw">Wake up the phone or scan again: ${Math.ceil(s.wait)}</p></div></div>`;
  if (!online) v += `<div class="in" style="pointer-events:none"><div class="card warn">${code ? 'Reconnecting. New phones can’t join yet' : 'Connecting to the internet...'}</div></div>`;
  if ($('veil').dataset.v !== v) { $('veil').dataset.v = v; $('veil').innerHTML = v; }
}

$('stage').addEventListener('click', e => { sound.unlock(); if (e.target.closest('[data-start]')) { match.start(); update(); } });
let hide;
$('stage').addEventListener('pointermove', () => {
  $('stage').classList.add('awake');
  clearTimeout(hide);
  hide = setTimeout(() => $('stage').classList.remove('awake'), 2500);
});
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen?.())?.catch?.(() => {});
$('mute').onclick = e => { e.target.textContent = sound.toggle() ? 'Effects off' : 'Effects on'; };
const label = () => { $('music').textContent = musicOn() ? 'Music off' : 'Music on'; };
// The choice is remembered on this device.
$('music').onclick = () => { store.set('music', toggleMusic()); label(); };
if (store.get('music') === false) { toggleMusic(); label(); }
let sure = 0;
$('over').onclick = e => {
  if (Date.now() - sure < 4000) { match.reset(); sure = 0; e.target.textContent = 'Start over'; update(); return; }
  sure = Date.now();
  e.target.textContent = 'Tap again to erase scores';
  setTimeout(() => { e.target.textContent = 'Start over'; }, 4000);
};
