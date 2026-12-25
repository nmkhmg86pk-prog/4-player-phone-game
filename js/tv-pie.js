import { Match, SUSPENSE, ROUNDS } from './match.js?v=897fccc7';
import { openRoom } from './host.js?v=897fccc7';
import { esc } from './net.js?v=897fccc7';
import { $, SKY, tag, title, fit, list, lobby, podium, offline, put } from './tv-ui.js?v=897fccc7';
import * as sound from './sound.js?v=897fccc7';
import { setScene } from './music.js?v=897fccc7';

const { day, dusk, dawn, gold } = SKY;
const LABEL = { hat: ['No hat', 'Hat'], boots: ['No boots', 'Boots'], scarf: ['No scarf', 'Scarf'] };
let match, room, last = '', lastPhase = '', tickAt = 0;

export function open(state) {
  match = new Match(Math.random, state);
  room = openRoom('pie', match, draw, (id, m) => {
    const was = match.s.r && match.done(id);
    match.act(id, m);
    if (match.s.r && !was && match.done(id)) sound.play('done');
  });
  let then = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    match.tick(Math.min((now - then) / 1000, 1.5));
    then = now;
    draw();
  }, 100);
  return { start() { match.start(); room.update(); }, reset() { match.reset(); room.update(); }, close() { clearInterval(timer); room.close(); } };
}

const row = (ps, foot, cls = () => '', opt = {}) => `<div class="row">${ps.map(p => `<div class="who ${cls(p)}"><div class="a">${animal(p.kind, match.s.r?.wear[p.id] || {}, opt)}</div>${foot(p)}</div>`).join('')}</div>`;

const SCENES = {
  lobby(s) {
    const ok = match.online.length >= 3, held = s.round > 0;
    return [day, lobby(match, room.code, {
      heading: 'Who Took<br>the Pie?', art: pie(), button: ok ? (held ? 'Carry on' : 'Start') : '',
      note: ok ? '' : held ? 'Waiting for three players to carry on' : 'Needs three or four players',
    })];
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
    const w = match.winners;
    return [gold, `${title(w.length > 1 ? `${list(w.map(p => esc(p.name)))}<br>share the pie!` : `${esc(w[0]?.name)} wins the pie!`, 'pop', `top:3cqw;font-size:${w.length > 1 ? 4.2 : fit(`${w[0]?.name} wins the pie!`, 7.4, 90)}cqw`)}
      ${podium(s.players.map(p => ({ ...p, points: p.score })), p => w.some(q => q.id === p.id), 'pie')}`];
  },
};
const TIMED = ['secret', 'talk', 'vote'];

function draw() {
  if (!room) return;
  const { s } = match;
  setScene(s.wait != null ? null : s.phase);
  const shown = s.phase === 'reveal' && s.el >= SUSPENSE;
  const key = JSON.stringify([s.phase, s.round, room.code, shown, match.cluesShown, s.players.map(p => [p.id, p.name, p.score, p.connected]), s.r && s.r.active.map(id => match.done(id)), s.r?.thief]);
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
  put($('veil'), v + offline(room));
}
