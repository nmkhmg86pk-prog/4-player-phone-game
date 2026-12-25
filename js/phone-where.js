// The phone's screens for Where Is It?: a Google map to drop a pin on, and buttons that
// turn and walk the street on the TV.
import { esc } from './net.js?v=f96c58bf';
import { loadGoogle, PinMap } from './google.js?v=f96c58bf';
import { far } from './where.js?v=f96c58bf';
const COLOR = ['#f58ea2', '#ffc93c', '#7ea9ef', '#84cc7b'];
let last = '', map = null, asked = false, pinned = false, now = null, tell = null, note = '';
export const forget = () => { last = ''; };
const $ = id => document.getElementById(id);
const face = (v, h, p, button) => `<div class="top"><span>${esc(v.name)}</span><span>${v.score || ''}</span></div><div class="grow"><h3>${h}</h3><div class="pic">${animal(v.kind, {}, { happy: 1 })}</div><p>${p}</p></div>${button && !v.closed ? `<button class="btn go" data-act='{"t":"start"}'>${button}</button>` : ''}`;
const mark = (v, lat, lon) => ({ lat, lon, color: COLOR[v.id], text: [...v.name][0].toUpperCase() });

function drop(lat, lon) {
  if (now?.phase !== 'look' || now.locked) return;
  map.show([mark(now, lat, lon)]);
  pinned = true;
  tell({ t: 'pin', lat: +lat.toFixed(5), lon: +lon.toFixed(5) });
  labels(now);
}
async function connect(key) {
  asked = true;
  try {
    const maps = await loadGoogle(key, () => { note = 'Google refused the key'; last = ''; });
    map ||= new PinMap(maps, drop);
    note = '';
  } catch { asked = false; note = 'No map. Check your internet'; }
  last = '';
}
function labels(v) {
  if (v.phase === 'look') {
    $('left').textContent = v.left;
    $('say').textContent = note || (v.locked ? 'Locked in!' : pinned ? 'Tap again to move it' : 'Tap where you think it is');
    $('lock').textContent = v.locked ? 'Change' : 'Lock in';
    $('lock').disabled = !pinned;
    $('walk').disabled = v.steps < 1;
  }
  if (v.phase === 'reveal') $('left').textContent = v.dist === null ? 'No pin' : `${far(v.dist)}, +${v.gain}`;
}

export function render(v, paint, send) {
  now = v; tell = send;
  if (v.key && !asked) connect(v.key);
  const key = JSON.stringify([v.phase, v.round, v.id, v.name, v.closed]);
  if (key !== last) {
    last = key;
    if (v.phase === 'lobby') return paint(face(v, `You’re the ${v.kind}!`, 'Look around on the TV, then find the place on your map', 'Start'), v.id);
    if (v.phase === 'final') return paint(face(v, v.won ? 'You win!' : 'Good game!', `${v.score} points`, 'Play again'), v.id);
    if (v.phase === 'find') return paint(face(v, 'Watch the TV', `Place ${v.round} of ${v.rounds}`, ''), v.id);
    const reveal = v.phase === 'reveal';
    paint(`<div class="top"><span id="say"></span><span id="left"></span></div><div class="mapbox" id="mapbox"></div>
      ${reveal ? `<button class="btn go" data-act='{"t":"next"}'>Next</button>` : `<div class="steer"><button class="btn" data-go='{"t":"turn","d":-1}' aria-label="Turn left">◀</button><button class="btn" id="walk" data-go='{"t":"walk"}'>Walk</button><button class="btn" data-go='{"t":"turn","d":1}' aria-label="Turn right">▶</button><button class="btn go" id="lock">Lock in</button></div>`}`, v.id, 'pad mapping');
    pinned = !!v.pin;
    if (map) {
      $('mapbox').append(map.el);
      const pins = v.pin ? [mark(v, ...v.pin)] : [];
      if (reveal) pins.push({ lat: v.answer[0], lon: v.answer[1], color: '#e4605c', text: '★', answer: true });
      map.show(pins);
      if (reveal) map.fit(pins, 45); else if (!v.pin) map.home();
    }
    if (reveal) $('say').textContent = v.label.split(',')[0];
    else {
      $('lock').onclick = () => send({ t: 'lock' });
      for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => send(JSON.parse(b.dataset.go));
    }
  }
  labels(v);
}
