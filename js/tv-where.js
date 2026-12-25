import { Where, far, BEST } from './where.js?v=0614404d';
import { PHOTOS } from './photos.js?v=0614404d';
import { project, AREAS } from './geo.js?v=0614404d';
import { GuessMap } from './map.js?v=0614404d';
import { openRoom } from './host.js?v=0614404d';
import { esc, store } from './net.js?v=0614404d';
import { $, SKY, title, fit, list, lobby, podium, offline, put } from './tv-ui.js?v=0614404d';
import { COLOR } from './tv-arcade.js?v=0614404d';
import * as sound from './sound.js?v=0614404d';
import { setScene } from './music.js?v=0614404d';

export const where = p => `Near ${p.near}, ${p.country}`;

export function open(state) {
  const game = new Where(Math.random, state, PHOTOS, store.get('seen') || []);
  let room = null, last = '', lastPhase = '', lastLeft = 0, then = performance.now();

  const lead = () => {
    const w = game.s.players.filter(p => p.score === game.top);
    return game.top ? `${esc(list(w.map(p => p.name)))} ${w.length > 1 ? 'lead' : 'leads'} with ${game.top}` : '';
  };
  function build() {
    const { s } = game, p = game.photo;
    if (s.phase === 'lobby') {
      const n = game.online.length;
      return village(SKY.day) + lobby(game, room.code, {
        heading: 'Where<br>Is It?', art: mapPin(), button: n ? 'Start' : '', note: 'Look at the photo, find it on the map',
      });
    }
    if (s.phase === 'final') {
      const ps = s.players.map(q => ({ ...q, points: q.score })), w = ps.filter(q => q.points === game.top);
      const t = w.length > 1 ? `${list(w.map(q => q.name))} tie!` : `${w[0]?.name} wins!`;
      return village(SKY.gold) + title(esc(t), 'pop', `top:3cqw;font-size:${fit(t, 8, 90)}cqw`) + podium(ps, q => q.points === game.top, '');
    }
    const src = `photos/${p.id}.jpg`;
    if (s.phase === 'look') return `<img class="blur" src="${src}" alt=""><img class="photo" src="${src}" alt="Where was this photo taken?">
      <div class="at tag" style="left:2cqw;top:2cqw;font-size:2.6cqw">Photo ${s.round} of ${s.set.length}: where is it?</div><div class="at clock spot" id="clock"></div>
      <div class="strip">${s.players.map(q => `<span class="tag" style="background:${COLOR[q.id]}">${esc(q.name)}${s.locked[q.id] ? ' ✓' : '...'}</span>`).join('')}</div>`;
    const rank = [...s.players].sort((a, b) => (s.gain[b.id] ?? 0) - (s.gain[a.id] ?? 0));
    return `<canvas id="map" class="bigmap"></canvas><div class="side"><img src="${src}" alt=""><div class="spotname">${esc(where(p))}</div>
      ${rank.map(q => `<div class="res" style="background:${COLOR[q.id]}"><b>${esc(q.name)}</b><span>${far(s.dist[q.id] ?? null)}</span><b>+${s.gain[q.id] ?? 0}</b></div>`).join('')}
      <div class="lead">${lead()}</div><small>Photo: ${esc(p.by)}, ${esc(p.license)}, Wikimedia Commons</small></div>`;
  }
  function drawMap() {
    const { s } = game, p = game.photo, map = new GuessMap($('map'), { labels: $('map').clientWidth / 620 });
    map.pins = s.players.filter(q => s.pins[q.id]).map(q => ({ lat: s.pins[q.id][0], lon: s.pins[q.id][1], color: COLOR[q.id], text: [...q.name][0].toUpperCase() }));
    map.pins.push({ lat: p.lat, lon: p.lon, color: '#e4605c', text: '★', answer: true });
    map.fit(map.pins.map(q => project(q.lat, q.lon)), map.w * .16, 5 * map.labels);
  }
  function draw() {
    if (!room) return;
    const { s } = game;
    const key = JSON.stringify([s.phase, s.round, room.code, s.players.map(p => [p.id, p.name, p.connected, p.score]), s.phase === 'look' && s.locked]);
    if (key !== last) {
      last = key;
      // Keep the photo in place when only a name tag changes, so it never flickers.
      const same = s.phase === 'look' && lastPhase === 'look' + s.round && document.querySelector('.strip');
      if (same) { const t = document.createElement('div'); t.innerHTML = build(); same.replaceWith(t.querySelector('.strip')); sound.play('done'); }
      else $('scene').innerHTML = `<div class="in">${build()}</div>`;
      if (s.phase === 'reveal') drawMap();
    }
    const now = s.phase + s.round;
    if (now !== lastPhase) {
      setScene('where-' + s.phase);
      if (lastPhase) sound.play({ look: 'clue', reveal: 'caught', final: 'win' }[s.phase]);
      if (s.phase === 'look') {
        store.set('seen', game.used);
        const next = PHOTOS.find(p => p.id === s.set[s.round]);
        if (next) new Image().src = `photos/${next.id}.jpg`; // ready before it is needed
      }
      lastPhase = now;
    }
    const left = Math.max(0, Math.ceil(s.left));
    if (s.phase === 'look' && $('clock').textContent !== String(left)) $('clock').textContent = left;
    if (left !== lastLeft && s.phase === 'look' && left <= 5 && left > 0) sound.play('tick');
    lastLeft = left;
    put($('veil'), offline(room));
  }
  room = openRoom('where', game, draw, (id, m) => game.act(id, m));
  const timer = setInterval(() => {
    const now = performance.now();
    game.tick(Math.min((now - then) / 1000, 1.5));
    then = now;
    draw();
  }, 100);
  return {
    start() { game.start(); room.update(); }, reset() { game.reset(); room.update(); },
    close() { clearInterval(timer); room.close(); },
  };
}
