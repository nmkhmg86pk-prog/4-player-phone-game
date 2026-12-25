// The big screen: seats the players, runs the game, draws it.
{
  const $ = id => document.getElementById(id), T = 40, WHO = OAK.WHO, STEP = 1 / 60;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cv = $('scene'), ctx = cv.getContext('2d'), back = document.createElement('canvas'), title = document.createElement('canvas');
  let done = []; try { done = JSON.parse(localStorage.getItem('oak4-done')) || []; } catch {}
  const firstNew = () => { const i = LEVELS.findIndex((l, n) => !done.includes(n + 1)); return i < 0 ? 1 : i + 1; };
  const st = { phase: 'lobby', gid: 1, level: firstNew(), seats: [null, null, null, null], ctrl: [0, 1, 2, 3], done: null }; // ctrl: which character each seat plays;
  let g = OAK.newGame(LEVELS[0]), k = 1, ox = 0, oy = 0, w = 0, h = 0, clock = 0, spare = 0, running = false, bits = [], since = 0;
  let look = null; const jumps = {}, swaps = {};
  const resetLook = () => { look = { ...Object.fromEntries(WHO.map(w => [w, { walk: 0, sq: 0, tag: 0 }])), doors: g.doors.map(d => +d.open) }; };
  resetLook();

  // ---------- sound ----------
  let ac = null;
  const unlockSound = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} };
  const tone = (f, len, type = 'sine', vol = .2, to = f, at = 0) => {
    if (!ac || ac.state !== 'running') return;
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
  };
  const SOUND = {
    'jump-newt': () => tone(420, .16, 'triangle', .13, 760), 'jump-beetle': () => tone(230, .18, 'triangle', .16, 390), 'jump-mouse': () => tone(620, .13, 'triangle', .11, 1050), 'jump-hedgehog': () => tone(300, .17, 'triangle', .15, 520),
    splash: () => { tone(500, .3, 'sawtooth', .1, 90); tone(180, .35, 'sine', .25, 60); }, pad: () => tone(160, .09, 'square', .1, 240),
    door: () => tone(110, .3, 'triangle', .22, 170), fly: () => { tone(980, .14, 'sine', .14); tone(1470, .3, 'sine', .14, 1480, .08); },
    won: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .5, 'triangle', .17, f, i * .13))
  };

  // ---------- drawing ----------
  function fit() {
    const r = Math.min(devicePixelRatio || 1, 1920 / innerWidth);
    w = cv.width = Math.round(innerWidth * r); h = cv.height = Math.round(innerHeight * r);
    k = Math.min(w / 1280, h / 720); ox = (w - 1280 * k) / 2; oy = (h - 720 * k) / 2;
    title.width = w; title.height = h; ART.heart(title.getContext('2d'), w, h, 4, [.8, .32]); paint();
  }
  function paint() {
    back.width = w; back.height = h; const c = back.getContext('2d');
    c.fillStyle = '#24101f'; c.fillRect(0, 0, w, h);
    // carry the bark outwards where the screen is taller or wider than the level
    const R = ART.rng(8); for (let i = 0; i < 70; i++) { ART.round(c, R() * w, R() * h, 3 * k, (30 + R() * 80) * k, 2, 'rgba(255,190,150,.05)'); }
    c.setTransform(k, 0, 0, k, ox, oy); ART.level(c, g.level, LEVELS.indexOf(g.level));
  }
  const puff = (x, y, n, f, v = 90) => { if (!calm) for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * v * 2, vy: -Math.random() * v * 1.6, a: 1, f }); };

  function actor(who, dt) {
    const b = g[who], l = look[who]; if (b.dead) return;
    l.walk += Math.abs(b.own || 0) * .16; if (b.landed && l.sq < .05) l.sq = 1; l.sq = Math.max(0, l.sq - dt * 6);
    const sy = b.ground ? 1 - .16 * Math.sin(l.sq * Math.PI) : 1 + Math.min(.12, Math.abs(b.vy) / 5000);
    ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h + 1); ctx.scale(b.face * (2 - sy), sy);
    ART[who](ctx, { walk: l.walk, air: !b.ground, t: calm ? 0 : clock, blink: seatOf(who) < 0 || (clock + WHO.indexOf(who) * 1.1) % 4 < .12, push: b.pushing });
    ctx.restore();
  }
  // a numbered marker shows who plays whom, at the start and after every switch
  function tag(who, dt) {
    const l = look[who], s = seatOf(who), b = g[who]; if (s !== l.seat) { l.seat = s; l.tag = s < 0 ? 0 : 5; } l.tag = Math.max(0, l.tag - dt);
    if (s >= 0 && l.tag > 0 && !b.dead) ART.badge(ctx, b.x + b.w / 2, b.y - 14, s + 1, ART.DOOR[who][1], Math.min(1, l.tag * 2));
  }
  function draw(dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (st.phase === 'lobby') {
      ctx.drawImage(title, 0, 0); const u = Math.min(w, h * 1.5) / 1000, y = h * .9;
      ART.round(ctx, -20, y, w + 40, h, 0, '#8d5638'); ART.round(ctx, -20, y - 4 * u, w + 40, 24 * u, 8 * u, '#7f9c2f'); ART.round(ctx, -20, y - 4 * u, w + 40, 9 * u, 4 * u, '#a9c243');
      const m = o => ({ walk: 0, air: false, t: calm ? 0 : clock, blink: (clock + o) % 4 < .12 });
      const at = running ? [.1, .275, .42, .57] : [.34, .53, .69, .86], q = (running ? 3 : 3.5) * u;
      WHO.forEach((n, i) => { ctx.setTransform(i > 1 ? -q : q, 0, 0, q * (calm ? 1 : 1 + Math.sin(clock * 2 + i) * .012), w * at[i], y); ART[n](ctx, m(i * 1.7)); });
      return;
    }
    ctx.drawImage(back, 0, 0); ctx.setTransform(k, 0, 0, k, ox, oy);
    const L = g.level, t = calm ? 0 : clock;
    ART.draught(ctx, L, t);
    L.doors.forEach((d, i) => { const o = look.doors[i] += ((g.doors[i].open ? 1 : 0) - look.doors[i]) * Math.min(1, dt * 12); ART.door(ctx, d, o); });
    L.lifts.forEach((l, i) => ART.lift(ctx, l, g.lifts[i]));
    L.pads.forEach((p, i) => ART.pad(ctx, p, g.pads[i]));
    L.flies.forEach(([x, y], i) => g.flies[i] || ART.fly(ctx, x, y, t));
    g.acorns.forEach(a => ART.acorn(ctx, a.x + a.w / 2, a.y + a.h + 1));
    for (const n of ['beetle', 'hedgehog', 'newt', 'mouse']) actor(n, dt); ART.liquid(ctx, L, t); for (const n of WHO) tag(n, dt);
    for (const p of bits) { p.a -= dt * 1.6; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.max(0, p.a); ART.dot(ctx, p.x, p.y, 4, p.f); } ctx.globalAlpha = 1; bits = bits.filter(p => p.a > 0);
  }

  // ---------- words ----------
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const seatOf = who => st.seats.findIndex((id, i) => id && st.ctrl[i] === WHO.indexOf(who)); // who plays this character now, or -1
  let made = '';
  function joinCode() {
    if (made === NET.code || NET.status !== 'on') return; made = NET.code;
    const q = qrcode(0, 'M'); q.addData(NET.joinUrl()); q.make(); const n = q.getModuleCount(); let d = '';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
    $('qr').innerHTML = `<svg viewBox="0 0 ${n + 4} ${n + 4}" role="img" aria-label="Code to join" shape-rendering="crispEdges"><path d="${d}"/></svg><b>Scan to join, or type ${NET.code}</b>`;
  }
  let shown = '';
  function words(there) {
    const p = st.phase, here = there.filter(Boolean).length, L = g.level, n = g.flies.filter(Boolean).length;
    let t = '', s = '';
    if (NET.status === 'off') { t = 'No connection'; s = 'This screen isn\'t online. Check the Wi-Fi. It keeps trying by itself.'; }
    else if (p === 'lobby') { t = 'Hollow Oak'; s = !here ? 'Scan the code with up to four phones.' : here < 4 ? 'Everyone here? Press Ready on your phones. Spare characters can be shared.' : 'All four here. Press Ready on your phones.'; }
    else if (p === 'paused') { t = 'Lost a phone'; s = 'The game is waiting. Open the page on that phone again, scan the code, or play on without them.'; }
    else if (p === 'won') { t = st.done.last ? 'You reached the crown!' : 'Home and dry'; s = `${st.done.n === L.flies.length ? 'Every firefly found' : `${st.done.n} of ${L.flies.length} fireflies found`}, with ${st.done.falls ? st.done.falls + (st.done.falls === 1 ? ' tumble' : ' tumbles') : 'no tumbles'}. ${st.done.last ? 'That was the last level. Press Ready to start again from the roots.' : 'Press Ready for the next level.'}`; }
    const go = there.map(q => q && q.presence.go === st.gid), ask = asking(there);
    const hint = ask >= 0 ? `Player ${ask + 1} wants to restart. Open the menu to agree.` : p === 'play' && since < 9 ? L.hint : '';
    const key = JSON.stringify([NET.status, NET.code, t, s, p, n, there.map(Boolean), go, st.level, st.ctrl, hint, done.length]);
    if (key === shown) return; shown = key; joinCode();
    $('tv').className = 'view ' + (p === 'lobby' ? 'lobby' : p === 'paused' ? 'over paused' : 'over');
    $('ct').textContent = t; $('cp').textContent = s; $('card').hidden = !t;
    $('seats').innerHTML = NET.status !== 'off' && (p === 'lobby' || p === 'won') ? WHO.map(c => { const q = seatOf(c); return `<div class="${c} ${there[q] ? '' : 'off'}">${cap(c)}: ${!there[q] ? (here ? 'shared' : 'free') : `player ${q + 1}${go[q] ? ', ready' : ''}`}</div>`; }).join('') : '';
    $('levels').hidden = p !== 'lobby'; $('which').textContent = `${st.level}. ${LEVELS[st.level - 1].name} (${LEVELS[st.level - 1].tier.toLowerCase()}${done.includes(st.level) ? ', done' : ''})`;
    $('prev').disabled = st.level < 2; $('next').disabled = st.level >= LEVELS.length;
    $('qr').hidden = !(p === 'lobby' && here < 4 || p === 'paused') || NET.status !== 'on';
    $('hud').hidden = p !== 'play'; $('name').textContent = `${st.done && p === 'won' ? st.done.level : st.level}. ${L.name}`; $('found').textContent = `Fireflies ${n}/${L.flies.length}`;
    $('hint').hidden = !hint; if (hint) $('hint').textContent = hint;
    $('tools').hidden = p === 'play'; $('pickLevel').hidden = p === 'lobby';
  }

  // ---------- running the game ----------
  let gone = 0;
  const taken = (c, but) => st.seats.some((id, i) => id && i !== but && st.ctrl[i] === c);
  const asking = there => st.phase === 'play' ? there.findIndex(q => q && q.presence.rs === st.gid) : -1;
  // the next character: a spare one, or, between levels when all are taken, a swap with whoever has it
  function change(i, swap) {
    for (let n = 1; n < 4; n++) { const c = (st.ctrl[i] + n) % 4; if (!taken(c, i)) { st.ctrl[i] = c; return; } }
    if (swap) { const c = (st.ctrl[i] + 1) % 4, j = st.ctrl.findIndex((v, n) => v === c && st.seats[n]); st.ctrl[j] = st.ctrl[i]; st.ctrl[i] = c; }
  }
  function seat() {
    const all = NET.peers.filter(p => p.presence.k === 'phone' && typeof p.presence.id === 'string' && !p.presence.away), find = id => id && all.find(p => p.presence.id === id);
    if (NET.status !== 'on') return st.seats.map(id => find(id) || null);
    const idle = st.phase === 'lobby' || st.phase === 'won';
    if (idle) st.seats.forEach((id, i) => { if (id && !find(id)) st.seats[i] = null; });
    for (const q of all) if (!st.seats.includes(q.presence.id)) { // newcomers take an empty place, or the place of someone who dropped out
      let i = st.seats.findIndex(id => id && !find(id)); if (i < 0) i = st.seats.indexOf(null); if (i < 0) break;
      const was = st.seats[i]; st.seats[i] = q.presence.id;
      if (!was && taken(st.ctrl[i], i)) st.ctrl[i] = [0, 1, 2, 3].find(c => !taken(c, i));
    }
    return st.seats.map(id => find(id) || null);
  }
  function begin() { g = OAK.newGame(LEVELS[st.level - 1]); resetLook(); bits = []; since = 0; spare = 0; lit = {}; st.phase = 'play'; st.gid++; for (const i in jumps) delete jumps[i]; paint(); }
  const num = v => Number.isFinite(v) ? v : 0;
  function tick(dt) {
    const there = seat(), here = there.filter(Boolean), all = here.length && st.seats.every((id, i) => !id || there[i]), p = st.phase, wait = p === 'lobby' || p === 'won';
    gone = all ? 0 : gone + dt;
    there.forEach((q, i) => { if (!q) return; const n = num(q.presence.sw), id = q.presence.id; if (swaps[id] !== undefined && n > swaps[id] && p !== 'paused') change(i, wait); swaps[id] = n; });
    if (wait) { if (here.length && here.every(q => q.presence.go === st.gid)) begin(); }
    else if (p === 'paused') {
      if (here.some(q => q.presence.wo === st.gid)) st.seats.forEach((id, i) => { if (id && !there[i]) st.seats[i] = null; });
      if (all) st.phase = 'play';
    }
    else if (gone > 1.2) st.phase = 'paused';
    else if (here.filter(q => q.presence.rs === st.gid).length > here.length / 2) begin();
    else {
      since += dt; const inp = {};
      there.forEach((p, i) => {
        const q = p?.presence, c = WHO[st.ctrl[i]]; if (!q) return;
        const id = q.id, n = num(q.jp), was = jumps[id] ?? n; jumps[id] = n;
        inp[c] = { x: num(q.x), jump: q.jh === true, press: n > was };
      });
      spare = Math.min(.1, spare + dt);
      // a press waits for the next step, so a fast tap between frames is never lost
      for (const c of WHO) { if (inp[c]) inp[c].press ||= !!held[c]; held[c] = inp[c]?.press; }
      while (spare >= STEP && st.phase === 'play') {
        spare -= STEP; OAK.step(g, inp, STEP); for (const c of WHO) { held[c] = false; if (inp[c]) inp[c].press = false; }
        for (const e of g.events.splice(0)) {
          SOUND[e]?.();
          if (e === 'splash') for (const c of WHO) if (g[c].dead > .88) puff(g[c].x + 15, g[c].y + 25, 14, ART.DOOR[c][1]);
          if (e === 'fly') g.flies.forEach((f, i) => { if (f && !lit[i]) { lit[i] = 1; puff(g.level.flies[i][0] * 40 + 20, g.level.flies[i][1] * 40 + 20, 14, '#fff6b8', 60); } });
        }
        if (g.won) {
          const last = st.level === LEVELS.length; st.done = { level: st.level, last, n: g.flies.filter(Boolean).length, falls: WHO.reduce((s, w) => s + g[w].falls, 0) };
          if (!done.includes(st.level)) done.push(st.level); try { localStorage.setItem('oak4-done', JSON.stringify(done)); } catch {}
          st.phase = 'won'; st.level = last ? 1 : st.level + 1;
        }
      }
    }
    words(there);
    NET.set({ k: 'tv', t0, phase: st.phase, gid: st.gid, ctrl: st.ctrl, seats: st.seats, ask: asking(there), spare: here.length < 4, last: !!st.done?.last });
  }
  const held = {}; let lit = {};
  let t0 = 0, then = 0;
  function frame(now) {
    const dt = Math.min(.1, (now - then) / 1000 || 0); then = now;
    if (document.hidden || !$('phone').hidden) return requestAnimationFrame(frame);
    clock += dt; if (running) tick(dt); draw(dt); requestAnimationFrame(frame);
  }
  const awake = async () => { try { await navigator.wakeLock?.request('screen'); } catch {} };
  window.TV = {
    unlockSound, state: st, game: () => g,
    backdrop() { addEventListener('resize', fit); fit(); requestAnimationFrame(frame); },
    start() {
      t0 = Date.now(); running = true; $('tv').hidden = false; awake();
      document.addEventListener('visibilitychange', () => document.hidden || awake());
      let hide = 0;
      addEventListener('pointerdown', () => { unlockSound(); if (st.phase === 'play') { $('tools').hidden = false; clearTimeout(hide); hide = setTimeout(() => { $('tools').hidden = st.phase === 'play'; }, 4000); } });
      $('prev').onclick = () => { st.level = Math.max(1, st.level - 1); }; $('next').onclick = () => { st.level = Math.min(LEVELS.length, st.level + 1); };
      $('pickLevel').onclick = () => { st.phase = 'lobby'; st.gid++; };
      const el = document.documentElement, full = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!full) $('full').hidden = true;
      $('full').onclick = async () => { try { await full.call(el); } catch { $('full').hidden = true; } };
    }
  };
}
