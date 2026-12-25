// The rules of Animal Race. No screen or network code here.
import { KINDS } from './seats.js?v=0614404d';
import { Rounds } from './rounds.js?v=0614404d';

export const LENGTH = 9000;
export const JUMP = 130; // height at the top of a jump
const TAP = 95, TOP = 520, JOG = 120, DRAG = .95; // about five taps a second is full speed
const AIR = .7, AIR_SPEED = 330, STUN = .7, CLEAR = 25;
const WIDTH = { log: 50, puddle: 90 }, FOOT = 10;
const AFTER_WINNER = 8, LONGEST = 90;
export const PLACES = ['1st', '2nd', '3rd', '4th'];

export class Race extends Rounds {
  constructor(rng = Math.random, saved = null, length = LENGTH) {
    super('race', rng, saved, LONGEST);
    this.length = length;
    this.ready();
  }

  setup() {
    // The same course in every lane, so the race is fair.
    this.course = [];
    for (let x = 900; x < this.length - 350; x += 480 + this.rng() * 260) this.course.push({ k: this.rng() < .5 ? 'log' : 'puddle', x });
    this.finished = 0;
    this.runners = KINDS.map((kind, id) => ({ id, kind, x: 0, v: 0, air: 0, h: 0, stun: 0, next: 0, time: null, place: null, wait: 0, pace: 3.5 + this.rng(), leap: null }));
    this.events.push({ t: 'clear' });
  }

  // Returns false when nothing on the phones needs to change.
  act(id, m) {
    const r = this.runners[id];
    if (!m || typeof m !== 'object' || !r) return false;
    if (m.t === 'start') return this.start();
    if (m.t === 'run') this.run(r);
    if (m.t === 'jump') this.jump(r);
    return false;
  }
  free(r) { return this.s.phase === 'play' && !r.stun && !r.air && r.time === null; }
  run(r) { if (this.free(r)) r.v = Math.min(TOP, r.v + TAP); }
  jump(r) {
    if (!this.free(r)) return;
    r.air = AIR;
    this.events.push({ t: 'jump', id: r.id });
  }

  step(dt) {
    const { s } = this, lead = Math.max(...this.runners.map(r => r.x));
    const done = [];
    for (const r of this.runners) {
      if (r.time !== null) { r.x += Math.max(0, r.v *= 1 - 2 * dt) * dt; r.h = 0; continue; }
      if (!this.human(r.id)) this.think(r, dt);
      r.stun = Math.max(0, r.stun - dt);
      r.air = Math.max(0, r.air - dt);
      const t = r.air / AIR;
      r.h = 4 * t * (1 - t) * JUMP;
      if (!r.air) r.v = Math.max(JOG, r.v * (1 - DRAG * dt));
      // Those behind get a little help, so the race stays close.
      const help = 1 + Math.min(.15, (lead - r.x) / 6000);
      if (!r.stun) r.x += (r.air ? Math.max(AIR_SPEED, r.v) : r.v) * help * dt;
      const o = this.course[r.next];
      if (o) {
        const half = WIDTH[o.k] / 2 + FOOT;
        if (r.x > o.x + half) r.next++;
        else if (r.x > o.x - half && r.h < CLEAR) {
          r.next++;
          r.air = r.h = 0;
          if (o.k === 'log') { r.v = JOG; r.stun = STUN; } else r.v *= .4;
          this.events.push({ t: o.k, id: r.id });
        }
      }
      if (r.x >= this.length) { r.time = s.el - (r.x - this.length) / Math.max(1, r.v); done.push(r); }
    }
    for (const r of done.sort((a, b) => a.time - b.time)) {
      r.place = this.finished++;
      r.air = r.h = 0;
      this.events.push({ t: 'finish', id: r.id });
      if (r.place === 0) s.left = Math.min(s.left, AFTER_WINNER);
    }
    if (this.finished && this.runners.every(r => r.time !== null || !this.human(r.id))) s.left = Math.min(s.left, 1.2);
  }

  // Computer animals tap at a steady pace and misjudge about one jump in five.
  think(r, dt) {
    if ((r.wait -= dt) <= 0) { this.run(r); r.wait = 1 / r.pace; }
    const o = this.course[r.next];
    if (!o) return;
    if (r.leap?.n !== r.next) r.leap = { n: r.next, early: this.rng() < .8 ? 95 + this.rng() * 25 : 15 };
    if (o.x - r.x < r.leap.early) this.jump(r);
  }

  // Runners from first to last right now.
  get order() { return [...this.runners].sort((a, b) => (a.place ?? 9) - (b.place ?? 9) || b.x - a.x); }
  placeOf(id) { return PLACES[this.order.findIndex(r => r.id === id)]; }
  progress(id) { return Math.min(1, this.runners[id].x / this.length); }
  best() { return this.order[0].id; }
  extra(id) {
    const r = this.runners[id];
    return { info: this.s.phase === 'play' ? this.placeOf(id) : '', done: this.s.phase === 'play' && r.place !== null ? PLACES[r.place] : null };
  }
}
