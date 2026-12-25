import { BUILD, joinRoom, cleanCode, stayAwake, esc, store, testQuery } from './net.js?v=0614404d';
import * as arcade from './phone-arcade.js?v=0614404d';
import * as whereGame from './phone-where.js?v=0614404d';
const forgetGames = () => { arcade.forget(); whereGame.forget(); };

const app = document.getElementById('app');
const me = store.get('me') || {};
me.token ||= Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
let code = cleanCode(new URLSearchParams(location.search).get('r')), room = null, view = null, last = '', lastPhase = '';

const LABEL = { hat: ['No hat', 'Hat'], boots: ['No boots', 'Boots'], scarf: ['No scarf', 'Scarf'] };
const cap = s => s[0].toUpperCase() + s.slice(1);
const names = list => esc(list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const were = list => (list.length > 1 ? 'were' : 'was');
const top = v => `<div class="top"><span>${esc(v.name)}</span><span id="left">${['secret', 'talk', 'vote'].includes(v.phase) ? v.left : v.round ? `Round ${v.round} of ${v.rounds}` : code}</span></div>`;
const paint = (html, color, cls = '') => {
  app.innerHTML = html;
  document.body.className = `phone ${cls}`;
  document.body.style.background = color === undefined ? '' : `var(--c${color})`;
};
const btn = (act, html, cls = '', off = false) => `<button class="btn ${cls}" data-act='${act}'${off ? ' disabled' : ''}>${html}</button>`;
const act = (t, v) => JSON.stringify(v === undefined ? { t } : { t, v });

function form(note = '') {
  view = null; last = ''; forgetGames();
  paint(`<form class="grow" autocomplete="off"><div class="pic s">${pie()}</div>${note ? `<div class="box" role="alert">${note}</div>` : ''}
    <label for="code">Code on the TV</label><input id="code" class="btn field" maxlength="4" autocapitalize="characters" spellcheck="false" value="${esc(code)}">
    <label for="name">Your name</label><input id="name" class="btn field" maxlength="10" spellcheck="false" autocomplete="off" value="${esc(me.name || '')}">
    <button class="btn go">Join</button></form>`);
  const f = app.querySelector('form'), c = f.querySelector('#code'), n = f.querySelector('#name');
  f.onsubmit = e => {
    e.preventDefault();
    code = cleanCode(c.value);
    if (code.length !== 4) return c.focus();
    if (!n.value.trim()) return n.focus();
    me.name = n.value.trim();
    enter();
  };
}

function enter() {
  store.set('me', me);
  store.set('in', code, sessionStorage);
  history.replaceState(null, '', `?r=${code}${testQuery}`);
  stayAwake();
  room?.stop();
  let misses = 0;
  const hello = () => room.send({ t: 'hello', token: me.token, name: me.name });
  const mine = joinRoom(code, {
    open: () => { misses = 0; hello(); },
    status(why) {
      last = ''; forgetGames();
      if (why === 'notfound' && ++misses >= 3 && !view) return leave('No game found with that code. Check the TV and try again.');
      paint(`<div class="grow"><div class="pic s">${pie()}</div><h3>${view ? 'Reconnecting...' : 'Joining...'}</h3>${misses || !view ? '' : '<p>Keep this page open</p>'}</div>
        <button class="btn" data-leave>Change code</button>`, view?.id);
    },
    message(m) {
      if (!m || typeof m !== 'object') return;
      // The TV runs a newer or older update than this phone: reload once to match it.
      if (m.build && m.build !== BUILD && store.get('build', sessionStorage) !== m.build) { store.set('build', m.build, sessionStorage); return location.reload(); }
      if (m.full) return leave('This game already has four players.');
      if (m.again) return hello();
      if (m.phase) { view = m; render(); }
    },
  });
  room = mine;
}
function leave(note) { room?.stop(); room = null; store.set('in', null, sessionStorage); form(note); }

const SCREENS = {
  lobby: v => [`${top(v)}<div class="grow"><div class="pic">${animal(v.kind, {}, { happy: 1 })}</div><h3>You’re the ${v.kind}!</h3>${v.canStart ? '' : '<p>Waiting for more players</p>'}</div>
    ${btn(act('start'), v.round ? 'Carry on' : 'Start', 'go', !v.canStart)}`, v.id],
  sitout: v => [`${top(v)}<div class="grow"><div class="pic">${animal(v.kind)}</div><h3>You’re back in next round</h3></div>`, v.id],
  intro: v => [`${top(v)}<div class="grow"><div class="pic">${animal(v.kind, v.wear)}</div><h3>${v.round === 1 ? 'Watch the TV' : 'Get ready!'}</h3><div class="box">This is your outfit this round</div></div>${v.round === 1 ? btn(act('ready'), 'Skip the rules') : ''}`],
  secret: v => [`${top(v)}<h3>You’re ${v.thief ? 'the thief' : 'a helper'}</h3><div class="box">${v.thief ? 'Don’t get caught!' : 'Find the pie thief!'}</div>
    <b>${v.thief ? 'Pretend you were at' : 'Where were you?'}</b><div class="three">${['garden', 'pond', 'library'].map(k => btn(act('place', k), place(k) + cap(k), v.pick.place === k ? 'on' : '')).join('')}</div>
    <b>${v.thief ? 'Fake one clue' : 'What snack did you have?'}</b><div class="three">${v.extras.map(e => btn(act('extra', e.k), v.thief ? item(e.k, e.has) + LABEL[e.k][e.has] : snack(e.k) + cap(e.k), v.pick.extra === e.k ? 'on' : '')).join('')}</div>`],
  talk(v) {
    const where = `${v.place === 'garden' ? 'in' : 'at'} the ${v.place}`;
    let box;
    if (v.thief) box = `${v.realThere.length ? `Careful! ${names(v.realThere)} ${were(v.realThere)} really there.` : 'Nobody was there to catch you.'}<br><b>Your fake clue: ${LABEL[v.fake.k][v.fake.has]}</b>`;
    else if (v.liar.length) box = `${v.saw.length ? `You saw ${names(v.saw)}.<br>` : ''}${names(v.liar)} said that too.<br><b>You didn’t see them!</b>`;
    else box = v.saw.length ? `You saw ${names(v.saw)} there.<br><b>They’re telling the truth!</b>` : 'Nobody else was there.<br><b>Who do you believe?</b>';
    return [`${top(v)}<div class="grow"><div class="pic s">${place(v.place)}</div><h3>${v.thief ? 'You say you were' : 'You were'} ${where}</h3><div class="box">${box}</div></div>
      <div class="two">${btn(act('more'), 'More time', '', !v.canMore)}${btn(act('ready'), v.ready ? 'Ready!' : 'Ready to vote', v.ready ? 'on' : '', !v.canReady)}</div>`];
  },
  vote: v => [`${top(v)}<h3>Who did it?</h3><div class="grow">${v.players.filter(p => p.playing && p.id !== v.id).map(p => `<button class="btn face${v.vote === p.id ? ' on' : ''}" style="background:var(--c${p.id})" data-act='${act('vote', p.id)}'><span>${animal(p.kind, p.wear)}</span><span>${esc(p.name)}</span></button>`).join('')}</div>
    <p>${v.vote === null ? 'Your vote is secret' : 'Voted! Tap another to change'}</p>`],
  reveal(v) {
    if (!v.shown) return [`${top(v)}<div class="grow"><div class="pic s">${pie()}</div><h3>Look at the TV!</h3></div>`];
    const h = v.thief ? (v.caught ? 'Caught!' : 'You got away!') : v.gain ? 'You got it!' : 'Fooled!';
    return [`${top(v)}<div class="grow"><h3>${h}</h3><div class="pic">${animal(v.kind, v.wear, { happy: !!v.gain, pie: v.thief })}</div><div class="${v.gain ? 'pts' : ''}">${v.gain ? `+${v.gain} points` : 'No points this time'}</div></div>${btn(act('ready'), 'Next', 'go', !v.canNext)}`, v.id];
  },
  final: v => [`<div class="top"><span>${esc(v.name)}</span><span>${v.score} points</span></div><div class="grow"><h3>${v.won ? 'You win!' : 'Good game!'}</h3><div class="pic">${animal(v.kind, {}, { happy: 1, pie: v.won })}</div></div>${btn(act('start'), 'Play again', 'go', !v.canStart)}`, v.id],
};

function render() {
  const v = view;
  if (v.game === 'where') { last = ''; arcade.forget(); return whereGame.render(v, paint, m => room?.send(m)); }
  whereGame.forget();
  if (v.game) { last = ''; return arcade.render(v, paint, m => room?.send(m)); }
  arcade.forget();
  const key = JSON.stringify({ ...v, left: 0, wait: v.wait?.names });
  if (key !== last) {
    last = key;
    if (v.wait) paint(`<div class="grow"><div class="pic s">${pie()}</div><h3>Waiting for ${names(v.wait.names)}</h3><p>Their phone may be asleep.</p></div>${btn(act('skip'), 'Carry on without them')}`);
    else paint(...SCREENS[v.phase](v));
    if (v.phase !== lastPhase) { if (lastPhase) navigator.vibrate?.(60); lastPhase = v.phase; scrollTo(0, 0); }
  }
  const t = document.getElementById('left');
  if (t && ['secret', 'talk', 'vote'].includes(v.phase)) t.textContent = v.left;
}

app.addEventListener('click', e => {
  if (e.target.closest('[data-leave]')) return leave('');
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) room?.send(JSON.parse(b.dataset.act));
});

if (code && me.name && store.get('in', sessionStorage) === code) enter();
else form();
