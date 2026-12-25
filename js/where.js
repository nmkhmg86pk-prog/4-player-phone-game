// The rules of Where Is It? No screen, network or Google code here.
import { Seats } from './seats.js?v=6233645e';
import { km, BOX, AREAS, TOWNS, PLACES } from './geo.js?v=6233645e';

export const ROUNDS = 8;
export const STEPS = 12; // how far everyone together may walk from each place
export const TIME = { look: 90, reveal: 14 };
export const BEST = 1000;
// Full points within 1 km, about half at 100 km, almost nothing at 600 km.
export const points = d => Math.round(BEST * Math.exp(-Math.max(0, d - 1) / 145));

export class Where extends Seats {
  constructor(rng, saved, used = []) {
    super(rng, (saved && 'spot' in saved && saved) || { phase: 'lobby', round: 0, players: [], set: [], spot: null, steps: 0, pins: {}, locked: {}, gain: {}, dist: {}, left: 0, total: 0, el: 0 });
    this.used = used; // towns shown before, oldest first
    this.key = null; // the Google key the phones need for their map
    this.closed = false; // no new game while Google is not ready
  }
  enter(phase, seconds) { Object.assign(this.s, { phase, left: seconds, total: seconds, el: 0 }); }
  get place() { return PLACES.find(p => p.name === this.s.set[this.s.round - 1]); }

  // All four main areas, and four towns that have not come up lately.
  choose() {
    const towns = TOWNS.map(t => [this.used.indexOf(t.name), this.rng(), t.name]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(t => t[2]);
    const set = [...AREAS.map(a => a.name), ...towns.slice(0, ROUNDS - AREAS.length)];
    for (let i = set.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
    return set;
  }
  // A random point to look for a street near, in this round's place.
  aim() {
    const [name, lat, lon, r] = this.place.spots[Math.floor(this.rng() * this.place.spots.length)];
    const a = this.rng() * 2 * Math.PI, d = r * Math.sqrt(this.rng());
    return { name, lat: lat + d * Math.sin(a) / 111.2, lon: lon + d * Math.cos(a) / (111.2 * Math.cos(lat * Math.PI / 180)) };
  }

  start() {
    const { s } = this;
    if (this.closed || (s.phase !== 'lobby' && s.phase !== 'final') || !this.online.length) return false;
    s.players = this.online;
    for (const p of s.players) p.score = 0;
    s.set = this.choose();
    s.round = 0;
    this.next();
    return true;
  }
  next() {
    const { s } = this;
    s.round++;
    Object.assign(s, { pins: {}, locked: {}, gain: {}, dist: {}, spot: null, steps: STEPS });
    const name = s.set[s.round - 1];
    this.used = [...this.used.filter(u => u !== name), name];
    this.enter('find', 0);
  }
  // The TV found a street: {pano, heading, lat, lon, name}
  found(spot) {
    if (this.s.phase !== 'find') return;
    this.s.spot = spot;
    this.enter('look', TIME.look);
  }
  reset() { this.s.round = 0; for (const p of this.s.players) p.score = 0; this.enter('lobby', 0); }

  // Returns false when nothing on the screens needs to change.
  act(id, m) {
    const { s } = this;
    if (!m || typeof m !== 'object' || !this.player(id)) return false;
    if (m.t === 'start') return this.start();
    if (m.t === 'next' && s.phase === 'reveal' && s.el > 4) { s.left = 0; return false; }
    if (s.phase !== 'look') return false;
    if (m.t === 'pin' && !s.locked[id] && Number.isFinite(m.lat) && Number.isFinite(m.lon)) {
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      s.pins[id] = [clamp(m.lat, BOX.south, BOX.north), clamp(m.lon, BOX.west, BOX.east)];
      return false;
    }
    if (m.t === 'lock' && s.pins[id]) { s.locked[id] = !s.locked[id]; return true; }
    return false;
  }

  tick(dt) {
    const { s } = this;
    this.countGone(dt);
    if (s.phase === 'lobby') { s.players = s.players.filter(p => p.connected || p.goneFor < 20); return; }
    if (s.phase === 'final' || s.phase === 'find' || !this.online.length) return;
    s.left -= dt; s.el += dt;
    // Once everyone has locked in, leave a moment to change a mistaken tap.
    if (s.phase === 'look' && this.online.every(p => s.locked[p.id])) s.left = Math.min(s.left, 2);
    if (s.left > 0) return;
    if (s.phase === 'look') {
      for (const p of s.players) {
        const pin = s.pins[p.id];
        s.dist[p.id] = pin ? km(pin[0], pin[1], s.spot.lat, s.spot.lon) : null;
        p.score += s.gain[p.id] = pin ? points(s.dist[p.id]) : 0;
      }
      this.enter('reveal', TIME.reveal);
    } else if (s.round >= s.set.length) this.enter('final', 0);
    else this.next();
  }
  get top() { return Math.max(0, ...this.s.players.map(p => p.score)); }
  // "Põlva, Estonia"
  get label() { return `${this.s.spot.name}, ${this.place.country}`; }

  // What a phone may know: never the answer before the reveal.
  view(id) {
    const { s } = this, me = this.player(id);
    if (!me) return null;
    const v = { game: 'where', phase: s.phase, id, name: me.name, kind: me.kind, score: me.score, round: s.round, rounds: s.set.length, left: Math.max(0, Math.ceil(s.left)), key: this.key, closed: this.closed };
    if (s.phase === 'look') Object.assign(v, { locked: !!s.locked[id], pin: s.pins[id] || null, steps: s.steps });
    if (s.phase === 'reveal') Object.assign(v, { answer: [s.spot.lat, s.spot.lon], label: this.label, pin: s.pins[id] || null, dist: s.dist[id] ?? null, gain: s.gain[id] ?? 0 });
    if (s.phase === 'final') v.won = me.score === this.top;
    return v;
  }
}
export const far = d => (d === null ? 'No pin' : d < 10 ? `${d.toFixed(1)} km` : `${Math.round(d)} km`);
