import { Where, far, ROUNDS, STEPS } from './where.js?v=f96c58bf';
import { loadGoogle, PinMap, Street } from './google.js?v=f96c58bf';
import { openRoom } from './host.js?v=f96c58bf';
import { esc, store } from './net.js?v=f96c58bf';
import { $, SKY, title, fit, list, lobby, podium, offline, put } from './tv-ui.js?v=f96c58bf';
import { COLOR } from './tv-arcade.js?v=f96c58bf';
import * as sound from './sound.js?v=f96c58bf';
import { setScene } from './music.js?v=f96c58bf';

// Google gives 5000 Street View pictures a month for free. Stop well before that.
const FREE = 4000, GAME = ROUNDS * (STEPS + 1);
const month = () => new Date().toISOString().slice(0, 7);
const views = () => { const v = store.get('views'); return v?.month === month() ? v.n : 0; };

export function open(state) {
  const game = new Where(Math.random, state, store.get('seen') || []);
  let room = null, last = '', lastPhase = '', lastLeft = 0, then = performance.now();
  let google = '', map = null, street = null, looking = false, closed = false; // google: '' | 'loading' | 'ready' | 'refused' | 'offline'
  game.closed = true;

  async function connect() {
    const key = store.get('gkey');
    if (!key) return;
    google = 'loading';
    try {
      const maps = await loadGoogle(key, () => { google = 'refused'; game.closed = true; game.key = null; room?.update(); });
      if (closed || google === 'refused') return;
      map = new PinMap(maps);
      street = new Street(maps, () => store.set('views', { month: month(), n: views() + 1 }));
      google = 'ready';
      game.key = key;
    } catch { google = 'offline'; setTimeout(() => { if (!closed) connect(); }, 4000); }
    room?.update();
  }
  // Look for a street in this round's place, a little wider each time.
  async function find() {
    if (looking) return;
    looking = true;
    const round = game.s.round;
    for (let i = 0; !closed && game.s.phase === 'find' && game.s.round === round; i++) {
      const aim = game.aim(), at = await street.find(aim, Math.min(3000, 300 + 300 * i));
      if (at) { game.found({ ...at, name: aim.name }); room.update(); break; }
      if (i > 3) await new Promise(f => setTimeout(f, 700));
    }
    looking = false;
  }

  const setup = () => `<div class="setup"><h2>Connect Google Street View</h2>
    ${google === 'refused' ? '<p class="bad"><b>Google did not accept this key.</b> Check that the whole key was copied, that “Maps JavaScript API” is turned on, that billing is on, and that this website is allowed. New keys can take 5 minutes to start working.</p>' : '<p>This game needs a Google Maps key. You only do this once on this device.</p>'}
    <form id="keyform"><input id="gkey" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Google Maps key" placeholder="Paste your key here"><button class="btn go">Save</button></form>
    <p>The key stays on this device and the phones in your game.</p></div>`;
  const lead = () => {
    const w = game.s.players.filter(p => p.score === game.top);
    return game.top ? `${esc(list(w.map(p => p.name)))} ${w.length > 1 ? 'lead' : 'leads'} with ${game.top}` : '';
  };
  const chips = () => `<div class="chips">${game.s.players.map(q => `<span class="tag" style="background:${COLOR[q.id]}">${esc(q.name)}${game.s.locked[q.id] ? ' ✓' : '...'}</span>`).join('')}</div>`;
  const needsKey = () => google === '' || google === 'refused';

  function build() {
    const { s } = game;
    if (needsKey()) return village(SKY.day) + setup();
    if (s.phase === 'lobby') {
      const full = views() + GAME > FREE;
      return village(SKY.day) + lobby(game, room.code, {
        heading: 'Where<br>Is It?', art: mapPin(), button: game.online.length && !game.closed ? 'Start' : '',
        note: google !== 'ready' ? 'Connecting to Google...' : full ? 'This month’s free Street View is used up. It’s back on the 1st.' : 'Look around, then find it on the map',
      });
    }
    if (s.phase === 'final') {
      const ps = s.players.map(q => ({ ...q, points: q.score })), w = ps.filter(q => q.points === game.top);
      const t = w.length > 1 ? `${list(w.map(q => q.name))} tie!` : `${w[0]?.name} wins!`;
      return village(SKY.gold) + title(esc(t), 'pop', `top:3cqw;font-size:${fit(t, 8, 90)}cqw`) + podium(ps, q => q.points === game.top, '');
    }
    if (google !== 'ready' || s.phase === 'find') return village(SKY.day) + title(google === 'ready' ? `Place ${s.round} of ${s.set.length}` : 'Connecting to Google...', 'pop', 'top:18cqw;font-size:7cqw');
    if (s.phase === 'look') return `<div id="street" class="fullstreet"></div>
      <div class="at tag" style="left:2cqw;top:2cqw;font-size:2.6cqw">Place ${s.round} of ${s.set.length}: where is it?</div><div class="at clock spot" id="clock"></div>${chips()}`;
    const rank = [...s.players].sort((a, b) => (s.gain[b.id] ?? 0) - (s.gain[a.id] ?? 0));
    return `<div id="map" class="bigmap"></div><div class="side"><div id="street"></div><div class="spotname">${esc(game.label)}</div>
      ${rank.map(q => `<div class="res" style="background:${COLOR[q.id]}"><b>${esc(q.name)}</b><span>${far(s.dist[q.id] ?? null)}</span><b>+${s.gain[q.id] ?? 0}</b></div>`).join('')}
      <div class="lead">${lead()}</div></div>`;
  }
  function place() { // put Google's street and map into the new screen
    const { s } = game;
    if (google !== 'ready' || !['look', 'reveal'].includes(s.phase)) return;
    $('street').append(street.el);
    street.show(s.spot.pano, s.spot.heading);
    if (s.phase === 'reveal') {
      $('map').append(map.el);
      const w = $('map').clientWidth, pins = s.players.filter(q => s.pins[q.id]).map(q => ({ lat: s.pins[q.id][0], lon: s.pins[q.id][1], color: COLOR[q.id], text: [...q.name][0].toUpperCase() }));
      pins.push({ lat: s.spot.lat, lon: s.spot.lon, color: '#e4605c', text: '★', answer: true });
      map.show(pins, w / 620);
      map.fit(pins, w * .12);
    }
  }
  function wire() {
    if (!$('keyform')) return;
    $('gkey').value = google === 'refused' ? store.get('gkey') || '' : '';
    $('keyform').onsubmit = e => {
      e.preventDefault();
      const key = $('gkey').value.trim();
      if (!key) return;
      store.set('gkey', key);
      if (google === 'refused') { // Google's code takes one key per page
        store.set('match', { game: 'where', s: game.s }, sessionStorage); // come back to this game
        return location.reload();
      }
      connect(); draw();
    };
  }
  function draw() {
    if (!room) return;
    const { s } = game;
    game.closed = google !== 'ready' || views() + GAME > FREE;
    if (s.phase === 'find' && google === 'ready') find();
    const key = needsKey() ? google + 'setup' : JSON.stringify([google, s.phase, s.round, room.code, game.closed, s.players.map(p => [p.id, p.name, p.connected, p.score]), s.phase === 'look' && s.locked]);
    if (key !== last) {
      last = key;
      // Keep the street in place when only a name tag changes.
      const same = !needsKey() && s.phase === 'look' && lastPhase === 'look' + s.round && document.querySelector('.chips');
      if (same) { const t = document.createElement('div'); t.innerHTML = chips(); same.replaceWith(t.firstChild); sound.play('done'); }
      else { $('scene').innerHTML = `<div class="in">${build()}</div>`; if (!needsKey()) place(); wire(); }
    }
    const now = s.phase + s.round;
    if (now !== lastPhase) {
      setScene('where-' + s.phase);
      if (lastPhase && s.phase !== 'find') sound.play({ look: 'clue', reveal: 'caught', final: 'win' }[s.phase]);
      if (s.phase === 'look') store.set('seen', game.used);
      lastPhase = now;
    }
    const left = Math.max(0, Math.ceil(s.left)), clock = $('clock');
    if (clock && clock.textContent !== String(left)) clock.textContent = left;
    if (left !== lastLeft && s.phase === 'look' && left <= 5 && left > 0) sound.play('tick');
    lastLeft = left;
    put($('veil'), offline(room));
  }
  // Anyone may turn the view or walk; the picture on the TV is shared.
  function act(id, m) {
    const { s } = game;
    if (s.phase === 'look' && google === 'ready' && game.player(id)) {
      if (m?.t === 'turn') { street.turn(m.d < 0 ? -45 : 45); return false; }
      if (m?.t === 'walk') {
        const round = s.round;
        if (s.steps > 0) street.walk().then(ok => { if (ok && s.round === round) { s.steps--; room.update(); } });
        return false;
      }
    }
    return game.act(id, m);
  }
  room = openRoom('where', game, draw, act);
  connect();
  draw();
  const timer = setInterval(() => {
    const now = performance.now();
    if (google === 'ready') game.tick(Math.min((now - then) / 1000, 1.5));
    then = now;
    draw();
  }, 100);
  return {
    start() { game.start(); room.update(); }, reset() { game.reset(); room.update(); },
    close() { closed = true; clearInterval(timer); room.close(); },
  };
}
