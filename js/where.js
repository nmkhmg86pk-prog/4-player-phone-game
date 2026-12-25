// The rules of Where Is It? No screen or network code here.
import { Seats } from './seats.js?v=0614404d';
import { km, BOX, AREAS } from './geo.js?v=0614404d';

export const ROUNDS = 8;
export const TIME = { first: 90, look: 60, reveal: 14 };
export const BEST = 1000;
// Full points within 3 km, about half at 100 km, almost nothing at 600 km.
export const points = d => Math.round(BEST * Math.exp(-Math.max(0, d - 3) / 145));

// photos: [{id, lat, lon, near, country}]; near is one of the four main areas or another town
export class Where extends Seats {
  constructor(rng, saved, photos, used = []) {
    super(rng, saved || { phase: 'lobby', round: 0, players: [], set: [], pins: {}, locked: {}, gain: {}, dist: {}, left: 0, total: 0, el: 0 });
    this.photos = photos;
    this.used = used; // ids shown before, oldest first
  }
  enter(phase, seconds) { Object.assign(this.s, { phase, left: seconds, total: seconds, el: 0 }); }
  get photo() { return this.photos.find(p => p.id === this.s.set[this.s.round - 1]); }

  // One photo from around each main area, the rest from all over, newest ones first.
  choose() {
    const fresh = list => {
      const a = list.map(p => [this.used.indexOf(p.id), this.rng(), p]);
      a.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
      return a.map(x => x[2].id);
    };
    const isArea = p => AREAS.some(h => h.name === p.near);
    const set = AREAS.flatMap(h => fresh(this.photos.filter(p => p.near === h.name)).slice(0, 1));
    set.push(...fresh(this.photos.filter(p => !isArea(p))).slice(0, ROUNDS - set.length));
    for (let i = set.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
    return set;
  }

  start() {
    const { s } = this;
    if ((s.phase !== 'lobby' && s.phase !== 'final') || !this.online.length) return false;
    s.players = this.online;
    for (const p of s.players) p.score = 0;
    s.set = this.choose();
    s.round = 0;
    this.nextPhoto();
    return true;
  }
  nextPhoto() {
    const { s } = this;
    s.round++;
    Object.assign(s, { pins: {}, locked: {}, gain: {}, dist: {} });
    const id = s.set[s.round - 1];
    this.used = [...this.used.filter(u => u !== id), id];
    this.enter('look', s.round === 1 ? TIME.first : TIME.look);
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
    if (s.phase === 'final' || !this.online.length) return;
    s.left -= dt; s.el += dt;
    // Once everyone has locked in, leave a moment to change a mistaken tap.
    if (s.phase === 'look' && this.online.every(p => s.locked[p.id])) s.left = Math.min(s.left, 2);
    if (s.left > 0) return;
    if (s.phase === 'look') {
      const at = this.photo;
      for (const p of s.players) {
        const pin = s.pins[p.id];
        s.dist[p.id] = pin ? km(pin[0], pin[1], at.lat, at.lon) : null;
        p.score += s.gain[p.id] = pin ? points(s.dist[p.id]) : 0;
      }
      this.enter('reveal', TIME.reveal);
    } else if (s.round >= s.set.length) this.enter('final', 0);
    else this.nextPhoto();
  }
  get top() { return Math.max(0, ...this.s.players.map(p => p.score)); }

  // What a phone may know: never the answer before the reveal.
  view(id) {
    const { s } = this, me = this.player(id);
    if (!me) return null;
    const v = { game: 'where', phase: s.phase, id, name: me.name, kind: me.kind, score: me.score, round: s.round, rounds: s.set.length, left: Math.max(0, Math.ceil(s.left)) };
    if (s.phase === 'look') Object.assign(v, { pic: s.set[s.round - 1], locked: !!s.locked[id], pin: s.pins[id] || null });
    if (s.phase === 'reveal') {
      const p = this.photo;
      Object.assign(v, { answer: [p.lat, p.lon], near: p.near, country: p.country, pin: s.pins[id] || null, dist: s.dist[id] ?? null, gain: s.gain[id] ?? 0 });
    }
    if (s.phase === 'final') v.won = me.score === this.top;
    return v;
  }
}
export const far = d => (d === null ? 'No pin' : d < 10 ? `${d.toFixed(1)} km` : `${Math.round(d)} km`);
