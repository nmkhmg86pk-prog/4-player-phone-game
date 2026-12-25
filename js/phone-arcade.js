// The phone's screens for the action games. Paint the Floor has a thumb pad and a dash
// button; Animal Race has a run button and a jump button.
import { esc } from './net.js?v=897fccc7';
let last = '', dashAt = 0;
export const forget = () => { last = ''; };

const COLOR = ['pink', 'yellow', 'blue', 'green'];
const big = (v, h, mood, button) => `<div class="grow"><h3>${h}</h3><div class="pic">${animal(v.kind, {}, { happy: mood })}</div></div>${button ? `<button class="btn go" data-act='{"t":"start"}'>${button}</button>` : ''}`;

export function render(v, paint, send) {
  const pad = (v.phase === 'count' || v.phase === 'play') && !v.done;
  const key = JSON.stringify([v.game, pad || v.phase, v.id, v.name, v.won, v.done]);
  if (key !== last) {
    last = key;
    const top = `<div class="top"><span>${esc(v.name)}</span><span id="pc"></span></div>`;
    if (pad && v.game === 'race') {
      paint(`${top}<div class="padwrap duo"><button id="run" class="btn">Run!<small>Tap fast</small></button><button id="jump" class="btn">Jump!</button></div>`, v.id, 'pad');
      for (const t of ['run', 'jump']) document.getElementById(t).addEventListener('pointerdown', e => { e.preventDefault(); send({ t }); if (t === 'jump') navigator.vibrate?.(20); });
    } else if (v.done) paint(`${top}${big(v, `You finished ${v.done}!`, 1)}`, v.id);
    else if (pad) {
      paint(`${top}<div class="padwrap"><div id="pad"><div id="ring"><div id="knob"></div></div><p id="tip">Put your thumb here and drag</p></div><button id="dash" class="btn">Dash!</button></div>`, v.id, 'pad');
      wire(send);
    } else if (v.phase === 'lobby') paint(`${top}${big(v, `You’re the ${v.kind}!`, 1, 'Start')}<p>Your color is ${COLOR[v.id]}</p>`, v.id);
    else if (v.phase === 'end') paint(top + big(v, v.won ? v.game === 'race' ? 'You won the race!' : 'You won the round!' : v.game === 'race' ? 'Next race soon!' : 'Next round soon!', v.won), v.id);
    else paint(top + big(v, v.won ? 'You win!' : 'Good game!', 1, 'Play again'), v.id);
  }
  const pc = document.getElementById('pc');
  if (pc) pc.textContent = pad ? v.info : v.round ? `${v.wins} ${v.wins === 1 ? 'win' : 'wins'}` : '';
}

function wire(send) {
  const pad = document.getElementById('pad'), ring = document.getElementById('ring'), knob = document.getElementById('knob'), dash = document.getElementById('dash');
  let finger = null, ox = 0, oy = 0, x = 0, y = 0, sent = 0, timer = null;
  const flush = () => { timer = null; sent = Date.now(); send({ t: 'move', x: +x.toFixed(2), y: +y.toFixed(2) }); };
  const queue = () => { if (!timer) timer = setTimeout(flush, Math.max(0, 40 - (Date.now() - sent))); };
  const drag = e => {
    if (e.pointerId !== finger) return;
    const reach = ring.offsetWidth * .4, dx = e.clientX - ox, dy = e.clientY - oy, d = Math.max(reach, Math.hypot(dx, dy));
    x = dx / d; y = dy / d;
    knob.style.transform = `translate(${x * reach}px,${y * reach}px)`;
    queue();
  };
  pad.addEventListener('pointerdown', e => {
    if (finger !== null) return;
    e.preventDefault();
    finger = e.pointerId;
    pad.setPointerCapture(finger);
    const box = pad.getBoundingClientRect();
    ox = e.clientX; oy = e.clientY;
    ring.style.left = `${ox - box.left}px`; ring.style.top = `${oy - box.top}px`;
    document.getElementById('tip').hidden = true;
  });
  pad.addEventListener('pointermove', drag);
  const end = e => {
    if (e.pointerId !== finger) return;
    finger = null; x = y = 0;
    knob.style.transform = '';
    ring.style.left = ring.style.top = '';
    queue();
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, end);
  dash.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (Date.now() - dashAt < 1600) return;
    dashAt = Date.now();
    send({ t: 'dash' });
    navigator.vibrate?.(30);
    dash.classList.remove('charging'); void dash.offsetWidth; dash.classList.add('charging');
  });
}
