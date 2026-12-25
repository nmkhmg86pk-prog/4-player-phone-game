// The phone's screens for Where Is It?: a map to drop a pin on, and the photo.
import { esc } from './net.js?v=0614404d';
import { GuessMap } from './map.js?v=0614404d';
import { far } from './where.js?v=0614404d';
import { project } from './geo.js?v=0614404d';
const COLOR = ['#f58ea2', '#ffc93c', '#7ea9ef', '#84cc7b'];
let last = '', map = null, pinned = false;
export const forget = () => { last = ''; map = null; };
const $ = id => document.getElementById(id);
const face = (v, h, p, button) => `<div class="top"><span>${esc(v.name)}</span><span>${v.score || ''}</span></div><div class="grow"><h3>${h}</h3><div class="pic">${animal(v.kind, {}, { happy: 1 })}</div><p>${p}</p></div><button class="btn go" data-act='{"t":"start"}'>${button}</button>`;

export function render(v, paint, send) {
  const key = JSON.stringify([v.phase, v.round, v.id, v.name]);
  if (key !== last) {
    last = key; map = null;
    if (v.phase === 'lobby') return paint(face(v, `You’re the ${v.kind}!`, 'Look at the photo on the TV, then find it on your map', 'Start'), v.id);
    if (v.phase === 'final') return paint(face(v, v.won ? 'You win!' : 'Good game!', `${v.score} points`, 'Play again'), v.id);
    const reveal = v.phase === 'reveal';
    paint(`<div class="top"><span id="say"></span><span id="left"></span></div>
      <div class="mapbox"><canvas id="pinmap" aria-label="Map of Finland and Estonia"></canvas><img id="peek" alt="The photo" hidden>
      <div class="zoom"><button data-z="1.6" aria-label="Zoom in">+</button><button data-z=".625" aria-label="Zoom out">−</button></div></div>
      ${reveal ? `<button class="btn go" data-act='{"t":"next"}'>Next</button>` : '<div class="two"><button class="btn" id="peekbtn">See photo</button><button class="btn go" id="lock" disabled>Lock in</button></div>'}`, v.id, 'pad mapping');
    const mark = (lat, lon) => ({ lat, lon, color: COLOR[v.id], text: [...v.name][0].toUpperCase() });
    map = new GuessMap($('pinmap'), { onPin: (lat, lon) => {
      if (reveal || $('lock').dataset.on) return;
      map.pins = [mark(lat, lon)]; map.paint(); pinned = true;
      $('lock').disabled = false;
      send({ t: 'pin', lat: +lat.toFixed(5), lon: +lon.toFixed(5) });
    } });
    pinned = !!v.pin;
    if (v.pin) map.pins = [mark(...v.pin)];
    if (reveal) {
      map.pins.push({ lat: v.answer[0], lon: v.answer[1], color: '#e4605c', text: '★', answer: true });
      map.fit(map.pins.map(p => project(p.lat, p.lon)), 70, 6);
      $('say').textContent = `Near ${v.near}`;
    } else {
      $('peek').src = `photos/${v.pic}.jpg`;
      $('peekbtn').onclick = () => { const show = $('peek').hidden; $('peek').hidden = !show; $('peekbtn').textContent = show ? 'See map' : 'See photo'; };
      $('peek').onclick = $('peekbtn').onclick;
      $('lock').onclick = () => send({ t: 'lock' });
    }
    for (const b of document.querySelectorAll('[data-z]')) b.onclick = () => map.zoom(+b.dataset.z, map.w / 2, map.h / 2);
  }
  if (v.phase === 'look') {
    $('left').textContent = v.left;
    $('say').textContent = v.locked ? 'Locked in!' : pinned ? 'Tap again to move it' : 'Tap where you think it is';
    $('lock').textContent = v.locked ? 'Change' : 'Lock in';
    $('lock').dataset.on = v.locked ? '1' : '';
    $('lock').disabled = !pinned;
  }
  if (v.phase === 'reveal') $('left').textContent = v.dist === null ? 'No pin' : `${far(v.dist)}, +${v.gain}`;
}
