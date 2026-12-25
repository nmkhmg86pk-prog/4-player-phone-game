// Hollow Oak rules: movement, liquids, pads, doors, lifts. No drawing or networking.
(function (root) {
  const T = 40, COLS = 32, ROWS = 18, W = T * COLS, H = T * ROWS, G = 1700;
  const KIND = {
    newt: { w: 24, h: 34, speed: 200, jump: 700, safe: '~' },      // wades water, jumps high, floats on draughts
    beetle: { w: 34, h: 39, speed: 190, jump: 605, safe: '%' },    // wades sap, pushes acorns, presses stiff pads
    mouse: { w: 24, h: 24, speed: 205, jump: 605, safe: '' },      // fits through mouse holes
    hedgehog: { w: 34, h: 30, speed: 190, jump: 605, safe: '^' },  // walks on brambles
    acorn: { w: 36, h: 38 }
  };
  const WHO = ['newt', 'beetle', 'mouse', 'hedgehog'];
  const team = g => WHO.map(w => g[w]);
  const body = (k, tx, ty) => { const q = KIND[k]; return { k, w: q.w, h: q.h, x: tx * T + (T - q.w) / 2, y: (ty + 1) * T - q.h, vx: 0, vy: 0, dx: 0, ground: false, on: null, face: 1 }; };

  function newGame(level, tune = {}) {
    const p = k => ({ ...body(k, ...level.start[k]), coyote: 0, buffer: 0, dead: 0, falls: 0, safe: null, home: false, drop: 0 });
    const g = {
      level, tune: { jump: 1, speed: 1, pads: true, ...tune }, t: 0, won: false, events: [],
      newt: p('newt'), beetle: p('beetle'), mouse: p('mouse'), hedgehog: p('hedgehog'), acorns: level.acorns.map(a => body('acorn', ...a)),
      doors: level.doors.map(d => ({ open: !!d.inv })), pads: level.pads.map(() => false), latched: level.pads.map(() => false),
      lifts: level.lifts.map(l => ({ x: l.x * T, y: l.y * T, u: 0, dir: 1, wait: 0 })), flies: level.flies.map(() => false)
    };
    for (const b of team(g)) b.safe = [b.x, b.y];
    return g;
  }

  const tile = (g, x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS) ? '#' : g.level.grid[y][x];
  function solid(g, x, y, k) {
    const c = tile(g, x, y);
    if (c === '#' || c === '~' || c === '%' || c === '^' || (c === 'm' && k !== 'mouse')) return true;
    const ds = g.level.doors;
    for (let i = 0; i < ds.length; i++) if (!g.doors[i].open && ds[i].x === x && y >= ds[i].y1 && y <= ds[i].y2) return true;
    return false;
  }
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const near = (v) => Math.floor(v / T);

  // sideways; returns how far it really went
  function moveX(g, b, dx) {
    if (!dx) return 0;
    const x0 = b.x, e = .001, y1 = near(b.y + e), y2 = near(b.y + b.h - e);
    let x = b.x + dx;
    const lead = dx > 0 ? near(x + b.w - e) : near(x + e), was = dx > 0 ? near(x0 + b.w - e) : near(x0 + e);
    if (lead !== was) for (let y = y1; y <= y2; y++) if (solid(g, lead, y, b.k)) { x = dx > 0 ? lead * T - b.w : (lead + 1) * T; break; }
    for (const a of g.acorns) {
      if (a === b || overlap(b, a)) continue;
      const t = { x, y: b.y, w: b.w, h: b.h };
      if (!overlap(t, a) || b.y + b.h - a.y < 3) continue;
      if (b.k === 'beetle' && b.ground && a.ground) { b.pushing = true; moveX(g, a, Math.sign(dx) * Math.min(Math.abs(dx), 1.7)); }
      x = dx > 0 ? Math.min(x, a.x - b.w) : Math.max(x, a.x + a.w);
    }
    if (b.k === 'acorn') for (const p of team(g)) {
      if (p.dead || overlap(p, b) || !overlap({ x, y: b.y, w: b.w, h: b.h }, p) || p.y + p.h - b.y < 3) continue;
      x = dx > 0 ? Math.min(x, p.x - b.w) : Math.max(x, p.x + p.w);
    }
    if (dx > 0 ? x < x0 : x > x0) x = x0;
    b.x = x; return x - x0;
  }

  function moveY(g, b, dy) {
    const e = .001, x1 = near(b.x + e), x2 = near(b.x + b.w - e), foot = b.y + b.h;
    b.ground = false; b.on = null;
    if (dy < 0) {
      const y = b.y + dy, r = near(y + e);
      if (r !== near(b.y + e)) for (let x = x1; x <= x2; x++) if (solid(g, x, r, b.k)) { b.y = (r + 1) * T; return; } // a bumped head slides along: the jump still goes its full distance
      b.y = y; return;
    }
    let top = foot + dy, on = null, hit = false;
    const land = (t, what) => { if (t <= top + e && foot <= t + 1.5) { top = Math.min(top, t); hit = true; on = what; } };
    for (let r = near(foot - e) ; r <= near(foot + dy); r++) for (let x = x1; x <= x2; x++) {
      if (solid(g, x, r, b.k) || (tile(g, x, r) === '=' && !(b.drop > 0))) land(r * T, null);
    }
    g.level.lifts.forEach((l, i) => { const q = g.lifts[i]; if (b.x < q.x + l.w * T && b.x + b.w > q.x) land(q.y, q); });
    for (const a of g.acorns) if (a !== b && b.x < a.x + a.w - 2 && b.x + b.w > a.x + 2) land(a.y, a);
    if (b.k !== 'acorn') for (const o of team(g)) { if (o !== b && o.ground && !o.dead && o.on !== b && b.x < o.x + o.w - 2 && b.x + b.w > o.x + 2) land(o.y, o); }
    if (hit) { b.y = top - b.h; b.vy = 0; b.ground = true; b.on = on; } else b.y = foot + dy - b.h;
  }

  const inDraught = (g, b) => tile(g, near(b.x + b.w / 2), near(b.y + b.h - 4)) === 'u' || tile(g, near(b.x + b.w / 2), near(b.y + b.h + 12)) === 'u';

  function player(g, b, i, dt) {
    const q = KIND[b.k];
    if (b.dead > 0) { b.dead -= dt; if (b.dead <= 0) { b.dead = 0; b.dx = 0; [b.x, b.y] = b.safe; b.vx = b.vy = 0; } return; }
    b.pushing = false;
    const carried = b.on && b.ground && b.on.dx ? moveX(g, b, b.on.dx) : 0;
    const want = Math.max(-1, Math.min(1, i.x || 0)) * q.speed * g.tune.speed, acc = (b.ground ? 2600 : 1700) * dt;
    b.vx += Math.max(-acc, Math.min(acc, want - b.vx));
    if (Math.abs(i.x) > .1) b.face = Math.sign(i.x);
    b.own = moveX(g, b, b.vx * dt); b.dx = b.own + carried; if (Math.abs(b.own) < .01 && Math.abs(b.vx) > 40) b.vx *= .5;

    b.buffer = i.press ? .15 : b.buffer - dt; b.coyote = b.ground ? .13 : b.coyote - dt;
    b.drop = i.down && b.ground ? .18 : b.drop - dt;
    if (b.buffer > 0 && b.coyote > 0 && !team(g).some(o => o.on === b && o.ground && !o.dead)) { // no jumping with a friend on your head
      b.vy = -q.jump * g.tune.jump; b.buffer = b.coyote = 0; b.ground = false; b.held = true; g.events.push('jump-' + b.k);
    }
    if (!i.jump) b.held = false;
    b.floating = b.k === 'newt' && inDraught(g, b);
    if (b.floating) b.vy += (-210 - b.vy) * Math.min(1, dt * 7);
    else b.vy += G * dt * (b.vy < -200 && !b.held ? 2.2 : 1);
    b.vy = Math.min(b.vy, 640);
    const fell = b.vy; moveY(g, b, b.vy * dt); b.landed = b.ground && fell > 200;

    if (b.ground && !b.on) {
      const r = near(b.y + b.h + 2), cx = b.x + b.w / 2, under = [tile(g, near(cx - 6), r), tile(g, near(cx + 6), r)];
      const bad = c => (c === '^' || c === '~' || c === '%') && c !== q.safe;
      if (under.every(bad)) { b.dead = .9; b.falls++; b.ground = false; g.events.push('splash'); return; }
      const c = near(cx), ok = x => tile(g, x, r) === '#';
      if (ok(c - 1) && ok(c) && ok(c + 1) && !g.level.doors.some(d => Math.abs(d.x - c) < 1)) b.safe = [c * T + (T - b.w) / 2, b.y];
    }
    g.level.flies.forEach(([x, y], n) => { if (!g.flies[n] && Math.hypot(b.x + b.w / 2 - (x + .5) * T, b.y + b.h / 2 - (y + .5) * T) < 34) { g.flies[n] = true; g.events.push('fly'); } });
    const [ex, ey] = g.level.exit[b.k];
    b.home = b.ground && Math.abs(b.x + b.w / 2 - (ex + .5) * T) < 24 && Math.abs(b.y + b.h - (ey + 1) * T) < 3;
  }

  function pressed(g, p) {
    const on = b => !b.dead && b.x + b.w > p.x * T + 6 && b.x < p.x * T + 34 && Math.abs(b.y + b.h - (p.y + 1) * T) < 3;
    return on(g.beetle) || (!p.heavy && team(g).some(on)) || g.acorns.some(on);
  }

  function step(g, inp, dt) {
    if (g.won) return g;
    const L = g.level; g.t += dt;
    // pads
    L.pads.forEach((p, i) => {
      const v = g.tune.pads && (g.latched[i] || pressed(g, p));
      if (v && !g.pads[i]) { g.events.push('pad'); if (p.latch) g.latched[i] = true; }
      g.pads[i] = v;
    });
    const on = n => L.pads.some((p, i) => p.g === n && g.pads[i]);
    const all = [...team(g), ...g.acorns];
    L.doors.forEach((d, i) => {
      const open = on(d.g) !== !!d.inv, s = g.doors[i];
      if (open === s.open) return;
      if (!open && all.some(b => !b.dead && overlap(b, { x: d.x * T, y: d.y1 * T, w: T, h: (d.y2 - d.y1 + 1) * T }))) return;
      s.open = open; g.events.push('door');
    });
    // lifts carry whatever stands on them
    L.lifts.forEach((l, i) => {
      const s = g.lifts[i], len = Math.hypot(l.dx, l.dy) * T, sp = (l.g && !l.cycle ? 95 : 70) * dt / len, u0 = s.u;
      if (l.cycle && !on(l.g)) { /* stopped until switched on */ }
      else if (l.g && !l.cycle) s.u = Math.max(0, Math.min(1, s.u + (on(l.g) ? sp : -sp)));
      else if (s.wait > 0) s.wait -= dt;
      else { s.u += sp * s.dir; if (s.u >= 1 || s.u <= 0) { s.u = Math.max(0, Math.min(1, s.u)); s.dir *= -1; s.wait = 1.6; } }
      const x = (l.x + l.dx * s.u) * T, y = (l.y + l.dy * s.u) * T, y0 = s.y;
      s.dx = x - s.x; s.x = x; s.y = y; s.moving = s.u !== u0;
      for (const b of all) if (!b.dead && b.vy >= 0 && b.x < x + l.w * T && b.x + b.w > x) {
        const f = b.y + b.h; if ((b.on === s && b.ground) || (y < y0 && f <= y0 + 1 && f >= y)) { b.y = y - b.h; b.on = s; b.ground = true; }
      }
    });
    for (const a of g.acorns) {
      const x0 = a.x; if (a.ground && a.on?.dx) moveX(g, a, a.on.dx);
      a.vy = Math.min(a.vy + G * dt, 600); moveY(g, a, a.vy * dt); a.dx = 0;
    }
    const none = { x: 0 };
    // lowest first, so whoever stands on a friend's head moves with them
    for (const b of team(g).sort((a, c) => c.y + c.h - a.y - a.h)) player(g, b, inp[b.k] || none, dt);
    if (team(g).every(b => b.home && !b.dead)) { g.won = true; g.events.push('won'); }
    return g;
  }

  const api = { T, COLS, ROWS, W, H, KIND, WHO, team, newGame, step };
  root.OAK = api;
})(globalThis);
