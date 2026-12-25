// The rules of Paint the Floor. No screen or network code here.
import { Seats, KINDS } from './seats.js';

export const W = 1600, H = 760, CELL = 20, COLS = W / CELL, ROWS = H / CELL;
export const WINS = 3;
export const TIME = { countFirst: 7, count: 3.5, play: 75, end: 7 };
export const POWERS = ['fast', 'big', 'splash'];
const R = 38, BRUSH = 54, BIG = 92, SPLASH = 180;
const SPEED = 300, FAST = 460, DASH = 820, DASH_FOR = .2, DASH_WAIT = 1.6, STUN = .8, SAFE = 1.2;
const START = [[.12, .32], [.88, .32], [.12, .9], [.88, .9]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Paint extends Seats {
  constructor(rng = Math.random, saved = null, seconds = TIME.play) {
    super(rng, saved || { phase: 'lobby', round: 0, players: [], wins: [0, 0, 0, 0], left: 0, total: 0, el: 0, winner: null });
    this.seconds = seconds;
    this.events = []; // for the TV to draw and play sounds; it empties the list
    this.clear();
    // The painted floor is not saved, so a refreshed TV plays the round again.
    if (saved && ['count', 'play', 'end'].includes(saved.phase)) this.startRound();
  }

  clear() {
    this.grid = new Int8Array(COLS * ROWS).fill(-1);
    this.cells = [0, 0, 0, 0];
    this.items = [];
    this.itemIn = 5;
    this.runners = KINDS.map((kind, id) => ({ id, kind, x: START[id][0] * W, y: START[id][1] * H, ix: 0, iy: 0, fx: id % 2 ? -1 : 1, fy: 0, dash: 0, wait: 0, stun: 0, safe: 0, fast: 0, big: 0, moving: false, goal: null, think: 0 }));
    this.events.push({ t: 'clear' });
  }
  name(id) { return this.player(id)?.name || KINDS[id][0].toUpperCase() + KINDS[id].slice(1); }
  human(id) { return !!this.player(id)?.connected; }
  percent(id) { return Math.round(this.cells[id] / this.grid.length * 100); }
  enter(phase, seconds) { Object.assign(this.s, { phase, left: seconds, total: seconds, el: 0 }); }

  start() {
    const { s } = this;
    if ((s.phase !== 'lobby' && s.phase !== 'final') || !this.online.length) return false;
    s.players = this.online;
    s.wins = [0, 0, 0, 0];
    s.round = 1;
    this.startRound();
    return true;
  }
  startRound() { this.clear(); this.s.winner = null; this.enter('count', this.s.round === 1 ? TIME.countFirst : TIME.count); }
  reset() { this.s.round = 0; this.s.wins = [0, 0, 0, 0]; this.clear(); this.enter('lobby', 0); }

  // Returns false when nothing on the phones needs to change.
  act(id, m) {
    const r = this.runners[id];
    if (!m || typeof m !== 'object' || !r) return false;
    if (m.t === 'start') return this.start();
    if (m.t === 'move') {
      let x = Number(m.x), y = Number(m.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) x = y = 0;
      const d = Math.max(1, Math.hypot(x, y));
      r.ix = x / d; r.iy = y / d;
    }
    if (m.t === 'dash') this.dash(r);
    return false;
  }
  dash(r) {
    if (this.s.phase !== 'play' || r.wait > 0 || r.stun > 0) return;
    r.dash = DASH_FOR; r.wait = DASH_WAIT;
    this.events.push({ t: 'dash', id: r.id });
  }

  brush(id, x, y, rad) {
    for (let j = Math.max(0, Math.floor((y - rad) / CELL)); j <= Math.min(ROWS - 1, (y + rad) / CELL); j++) {
      for (let i = Math.max(0, Math.floor((x - rad) / CELL)); i <= Math.min(COLS - 1, (x + rad) / CELL); i++) {
        if (Math.hypot((i + .5) * CELL - x, (j + .5) * CELL - y) > rad) continue;
        const k = j * COLS + i, was = this.grid[k];
        if (was === id) continue;
        if (was >= 0) this.cells[was]--;
        this.grid[k] = id; this.cells[id]++;
      }
    }
    this.events.push({ t: 'paint', id, x, y, r: rad });
  }

  tick(dt) {
    const { s } = this;
    this.countGone(dt);
    if (s.phase === 'lobby') {
      s.players = s.players.filter(p => p.connected || p.goneFor < 20);
      return;
    }
    if (s.phase === 'final' || !this.online.length) return;
    s.left -= dt; s.el += dt;
    if (s.phase === 'play') this.move(dt);
    if (s.left > 0) return;
    if (s.phase === 'count') this.enter('play', this.seconds);
    else if (s.phase === 'play') {
      const top = Math.max(...this.cells), best = [0, 1, 2, 3].filter(i => this.cells[i] === top);
      s.winner = best.length === 1 ? best[0] : null;
      if (s.winner !== null) s.wins[s.winner]++;
      this.enter('end', TIME.end);
    } else if (s.phase === 'end') {
      if (Math.max(...s.wins) >= WINS) this.enter('final', 0);
      else { s.round++; this.startRound(); }
    }
  }

  move(dt) {
    for (const r of this.runners) {
      for (const k of ['dash', 'wait', 'stun', 'safe', 'fast', 'big']) r[k] = Math.max(0, r[k] - dt);
      const human = this.human(r.id);
      if (!human) this.think(r, dt);
      const push = Math.hypot(r.ix, r.iy);
      if (push > .15) { r.fx = r.ix / push; r.fy = r.iy / push; }
      let v = r.stun ? 0 : r.dash ? DASH : push > .15 ? (r.fast ? FAST : SPEED) * push : 0;
      if (!human) v *= .8;
      r.moving = v > 0;
      if (!v) continue;
      r.x = clamp(r.x + r.fx * v * dt, R, W - R);
      r.y = clamp(r.y + r.fy * v * dt, R, H - R);
      this.brush(r.id, r.x, r.y, r.big ? BIG : BRUSH);
    }
    for (const a of this.runners) for (const b of this.runners) {
      if (a === b || !a.dash || b.stun || b.safe || Math.hypot(a.x - b.x, a.y - b.y) > R * 2 + 8) continue;
      b.stun = STUN; b.safe = STUN + SAFE; b.dash = 0;
      this.events.push({ t: 'bump', id: b.id });
    }
    if ((this.itemIn -= dt) <= 0 && this.items.length < 3) {
      this.itemIn = 6;
      this.items.push({ k: POWERS[Math.floor(this.rng() * 3)], x: 100 + this.rng() * (W - 200), y: 100 + this.rng() * (H - 200) });
    }
    this.items = this.items.filter(it => {
      const r = this.runners.find(q => !q.stun && Math.hypot(q.x - it.x, q.y - it.y) < R + 34);
      if (!r) return true;
      if (it.k === 'fast') r.fast = 5;
      if (it.k === 'big') r.big = 6;
      if (it.k === 'splash') this.brush(r.id, r.x, r.y, SPLASH);
      this.events.push({ t: 'power', k: it.k, id: r.id, x: r.x, y: r.y });
      return false;
    });
  }

  // Computer animals wander toward floor that is not theirs yet.
  think(r, dt) {
    if ((r.think -= dt) > 0 && r.goal && Math.hypot(r.goal.x - r.x, r.goal.y - r.y) > 40) return this.steer(r);
    r.think = .8 + this.rng();
    let best = -Infinity;
    for (let i = 0; i < 10; i++) {
      const x = R + this.rng() * (W - 2 * R), y = R + this.rng() * (H - 2 * R);
      const own = this.grid[Math.floor(y / CELL) * COLS + Math.floor(x / CELL)] === r.id;
      const score = (own ? -900 : 0) - Math.hypot(x - r.x, y - r.y) * .6 + this.rng() * 300;
      if (score > best) { best = score; r.goal = { x, y }; }
    }
    if (this.rng() < .12) this.dash(r);
    this.steer(r);
  }
  steer(r) {
    const x = r.goal.x - r.x, y = r.goal.y - r.y, d = Math.hypot(x, y) || 1;
    r.ix = x / d; r.iy = y / d;
  }

  view(id) {
    const { s } = this, me = this.player(id);
    if (!me) return null;
    return {
      game: 'paint', phase: s.phase, id, name: me.name, kind: me.kind, left: Math.max(0, Math.ceil(s.left)),
      canStart: true, percent: this.percent(id), wins: s.wins[id], round: s.round,
      won: s.phase === 'final' ? s.wins[id] >= WINS : s.winner === id,
    };
  }
}
