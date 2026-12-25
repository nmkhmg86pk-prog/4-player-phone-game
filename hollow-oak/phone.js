// A player's phone: joystick on the left, jump on the right.
{
  const $ = id => document.getElementById(id), view = $('phone'), zone = $('stick'), base = $('base'), knob = $('knob'), jump = $('jump');
  let me = '', gid = 0, finger = null, cx = 0, cy = 0, jp = 0, sw = 0, mineGo = 0, menu = false, asked = 0;

  const put = (el, x, y) => { el.style.left = x === null ? '' : x + 'px'; el.style.top = y === null ? '' : y + 'px'; };
  const local = e => { const r = zone.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const move = e => {
    const [x, y] = local(e); let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy), R = 54;
    if (d > R) { // the base follows a finger that wanders off, so turning round is instant
      cx += dx * (1 - R / d); cy += dy * (1 - R / d); dx *= R / d; dy *= R / d; put(base, cx, cy);
    }
    put(knob, cx + dx, cy + dy);
    const v = dx / R; NET.set({ x: Math.abs(v) < .22 ? 0 : Math.abs(v) > .6 ? Math.sign(v) : Math.sign(v) * .55 });
  };
  const rest = () => { finger = null; put(base, null, null); put(knob, null, null); NET.set({ x: 0 }); };
  zone.onpointerdown = e => { if (finger !== null) return; finger = e.pointerId; zone.setPointerCapture(finger); [cx, cy] = local(e); put(base, cx, cy); move(e); };
  zone.onpointermove = e => { if (e.pointerId === finger) move(e); };
  zone.onpointerup = zone.onpointercancel = e => { if (e.pointerId === finger) rest(); };

  jump.onpointerdown = e => { jump.setPointerCapture(e.pointerId); jump.classList.add('on'); NET.set({ jp: ++jp, jh: true }); try { navigator.vibrate?.(12); } catch {} };
  const up = () => { jump.classList.remove('on'); NET.set({ jh: false }); };
  jump.onpointerup = jump.onpointercancel = up;
  // iPhones otherwise zoom, scroll or select on quick taps
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) $('pad').addEventListener(n, e => e.preventDefault(), { passive: false });
  // arrow keys and space, for trying it on a computer
  const keys = {}; const key = (e, on) => {
    if (view.hidden || $('pad').hidden) return; if (!['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp'].includes(e.key)) return; e.preventDefault(); if (keys[e.key] === on) return; keys[e.key] = on;
    if (e.key === ' ' || e.key === 'ArrowUp') NET.set(on ? { jp: ++jp, jh: true } : { jh: false }); else NET.set({ x: (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0) });
  };
  addEventListener('keydown', e => key(e, true)); addEventListener('keyup', e => key(e, false));

  const JOB = {
    newt: ['You\'re Newt', 'You wade through blue water, jump the highest and float up on warm air. Look for the teal door.'],
    beetle: ['You\'re Beetle', 'You wade through orange sap, push acorns and press stiff, dark-rimmed switches. Look for the amber door.'],
    mouse: ['You\'re Mouse', 'You fit through little white-rimmed holes in the walls. No pool is safe for you. Look for the white door.'],
    hedgehog: ['You\'re Hedgehog', 'You can walk on brambles. Look for the magenta door.']
  };
  const BOTH = ' Jump over anything that isn\'t yours. You can stand on each other\'s heads. Hold your phone sideways.';
  function say(t, p, b = {}) {
    $('msg').hidden = !t; $('mt').textContent = t || ''; $('mp').textContent = p || '';
    $('ready').hidden = !b.ready; $('ready').textContent = b.ready || ''; $('ready').disabled = !!b.wait;
    $('swap').hidden = !b.swap; $('again').hidden = !b.menu; $('resume').hidden = !b.menu; $('again').textContent = b.again || ''; $('again').disabled = !!b.wait;
    $('without').hidden = !b.without; $('leave').hidden = !b.leave;
  }
  function update() {
    if (view.hidden) return;
    const s = NET.tv()?.presence, seat = Array.isArray(s?.seats) ? s.seats.indexOf(NET.id) : -1;
    me = seat < 0 ? '' : ['newt', 'beetle', 'mouse', 'hedgehog'][s.ctrl?.[seat]] || ''; view.className = 'view ' + me;
    if (s && s.gid !== gid) { gid = s.gid; menu = false; asked = 0; }
    const live = !!me && s.phase === 'play' && !menu;
    if ($('pad').hidden === live) { $('pad').hidden = !live; if (!live) { rest(); up(); } }
    $('menu').hidden = $('who').hidden = !live; $('who').textContent = `${seat + 1}. ${me[0]?.toUpperCase()}${me.slice(1)}`; $('switch').hidden = !live || !s.spare;
    if (NET.status === 'off') return say('Can\'t reach the big screen', 'Check that the game is open there and that both are on the same Wi-Fi, then scan its code again. This phone keeps trying.', { leave: true });
    if (!s) return say(NET.status === 'joining' ? 'Joining' : 'Looking for the big screen', 'This takes a few seconds.', { leave: true });
    if (!me) return say(s.seats.every(Boolean) ? 'Four are already playing' : 'Coming in', s.seats.every(Boolean) ? 'You\'ll get a place if one of them leaves.' : 'One moment.', { leave: true });
    const other = s.ask >= 0 && s.ask !== seat; $('menu').textContent = other ? 'Restart level?' : 'Menu'; $('menu').className = other ? 'ask' : '';
    if (live) return say('');
    if (s.phase === 'paused') return say('Waiting', 'A phone dropped out. The game carries on when it\'s back.', { without: true });
    if (s.phase === 'play') return say('Stuck?', asked === gid ? 'Waiting for the others to agree.' : 'Restarting puts everything back to the start of this level. More than half of you have to agree.', { menu: true, again: asked === gid ? 'Waiting' : other ? 'Agree to restart' : 'Restart level', wait: asked === gid });
    const w = mineGo === s.gid, [t, p] = JOB[me];
    say(s.phase === 'won' ? (s.last ? 'You made it to the top!' : 'Level done!') : t, s.phase === 'won' ? 'Want to be someone else? Change before you go on.' : p + BOTH, { ready: w ? 'Waiting for the others' : 'Ready', wait: w, swap: !w });
  }
  $('ready').onclick = () => { mineGo = gid; NET.set({ go: gid }); update(); };
  $('swap').onclick = () => NET.set({ sw: ++sw });
  $('switch').onclick = () => { rest(); up(); NET.set({ sw: ++sw }); };
  $('without').onclick = () => NET.set({ wo: gid });
  $('menu').onclick = () => { menu = true; update(); };
  $('again').onclick = () => { asked = gid; NET.set({ rs: gid }); update(); };
  $('resume').onclick = () => { menu = false; asked = 0; NET.set({ rs: 0 }); update(); };

  window.PHONE = {
    start() {
      view.hidden = false; $('scene').hidden = true;
      jp = sw = Date.now() % 1e9; // keeps counting upwards after a reload
      NET.set({ k: 'phone', id: NET.id, x: 0, jp, jh: false, sw, rs: 0, away: false });
      NET.onChange(update); update();
      document.addEventListener('visibilitychange', () => { if (document.hidden) { rest(); up(); } NET.set({ away: document.hidden }); });
      addEventListener('pointerdown', async () => { try { await navigator.wakeLock?.request('screen'); } catch {} }, { once: true });
    }
  };
}
