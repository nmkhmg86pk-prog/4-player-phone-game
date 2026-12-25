// The rules of Who Took the Pie? No screen or network code here.
// All state lives in `this.s`, plain data, so the TV can save and restore it.
export const TRAITS = ['hat', 'boots', 'scarf'];
export const PLACES = ['garden', 'pond', 'library'];
export const SNACKS = ['apple', 'cookie', 'cheese'];
export const KINDS = ['rabbit', 'duck', 'badger', 'hedgehog'];
export const ROUNDS = 5;
export const TIME = { introFirst: 18, intro: 4, secretFirst: 40, secret: 25, talk: 95, vote: 15, reveal: 20 };
export const SUSPENSE = 3.5; // seconds before the reveal names the thief
const WAIT = 30, CLUE_EVERY = 6, MORE = 30, MAX_MORE = 2, LOBBY_GONE = 20;

// Any two traits identify one animal in either set, so one fake clue
// always leaves the thief under suspicion.
const OUTFITS = [
  [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]],
  [[1, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
];

const fresh = () => ({ phase: 'lobby', round: 0, players: [], r: null, left: 0, total: 0, el: 0, wait: null });

export class Match {
  constructor(rng = Math.random, saved = null) {
    this.rng = rng;
    this.s = saved || fresh();
    for (const p of this.s.players) p.connected = false;
  }

  pick(list) { return list[Math.floor(this.rng() * list.length)]; }
  shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  player(id) { return this.s.players.find(p => p.id === id); }
  get online() { return this.s.players.filter(p => p.connected); }

  // Returns the seat number, or null when the room is full.
  join(token, rawName) {
    const { players } = this.s;
    let name = String(rawName ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
    name = [...name].slice(0, 10).join('').trim() || 'Player';
    const same = p => p.name.toLowerCase() === name.toLowerCase();
    let p = players.find(q => q.token === token) || players.find(q => !q.connected && same(q));
    if (!p) {
      if (players.length === 4) {
        const stale = players.find(q => !q.connected && q.goneFor > WAIT && !this.s.r?.active.includes(q.id));
        if (!stale) return null;
        players.splice(players.indexOf(stale), 1);
      }
      const id = [0, 1, 2, 3].find(i => !this.player(i));
      p = { id, kind: KINDS[id], score: 0, thiefs: 0, away: false };
      players.push(p);
      players.sort((a, b) => a.id - b.id);
    }
    if (p.name !== name) {
      const base = [...name].slice(0, 8).join('');
      for (let n = 2; players.some(q => q !== p && same(q)); n++) name = `${base} ${n}`;
    }
    Object.assign(p, { token, name, connected: true, goneFor: 0 });
    return p.id;
  }

  setConnected(id, on) {
    const p = this.player(id);
    if (p) { p.connected = on; p.goneFor = 0; }
  }

  enter(phase, seconds) { Object.assign(this.s, { phase, left: seconds, total: seconds, el: 0, wait: null }); }

  start() {
    const { s } = this;
    if (s.phase !== 'lobby' && s.phase !== 'final') return false;
    if (this.online.length < 3) {
      if (s.phase === 'final') this.toLobby(0);
      return false;
    }
    if (s.phase === 'final' || s.round === 0) {
      s.round = 1;
      s.players = this.online;
      for (const p of s.players) Object.assign(p, { score: 0, thiefs: 0, away: false });
    }
    for (const p of s.players) p.away = !p.connected;
    this.startRound();
    return true;
  }

  // round 0 is a new match; otherwise scores are kept and play can carry on
  toLobby(round) { this.s.round = round; this.s.r = null; this.enter('lobby', 0); }
  reset() { this.toLobby(0); for (const p of this.s.players) p.score = 0; }

  startRound() {
    const { s } = this;
    for (const p of s.players) if (p.connected) p.away = false;
    const active = s.players.filter(p => !p.away);
    if (active.length < 3) return this.toLobby(s.round);
    const outfits = this.shuffle(this.pick(OUTFITS));
    const wear = {};
    active.forEach((p, i) => { wear[p.id] = Object.fromEntries(TRAITS.map((t, j) => [t, outfits[i][j]])); });
    // Leans strongly toward people who have not been the thief, but is never certain.
    const weight = active.map(p => 3 ** -p.thiefs);
    let roll = this.rng() * weight.reduce((a, b) => a + b, 0);
    let k = 0;
    while (k < active.length - 1 && (roll -= weight[k]) >= 0) k++;
    active[k].thiefs++;
    s.r = { active: active.map(p => p.id), wear, thief: active[k].id, picks: {}, votes: {}, ready: {}, more: 0, clues: null, result: null };
    for (const id of s.r.active) s.r.picks[id] = {};
    this.enter('intro', s.round === 1 ? TIME.introFirst : TIME.intro);
  }

  // A message from a phone. Anything unexpected is ignored.
  act(id, m) {
    const { s } = this, r = s.r;
    if (!m || typeof m !== 'object' || !this.player(id)) return;
    if (m.t === 'start') return void this.start();
    if (!r || !r.active.includes(id)) return;
    const thief = id === r.thief;
    if (m.t === 'skip' && s.wait != null) return this.dropMissing();
    if (s.wait != null) return;
    if (s.phase === 'intro' && m.t === 'ready' && s.el > 1) s.left = 0;
    if (s.phase === 'secret') {
      if (m.t === 'place' && PLACES.includes(m.v)) r.picks[id].place = m.v;
      if (m.t === 'extra' && (thief ? TRAITS : SNACKS).includes(m.v)) r.picks[id].extra = m.v;
    }
    if (s.phase === 'talk') {
      if (m.t === 'more' && r.more < MAX_MORE) { r.more++; s.left += MORE; s.total = Math.max(s.total, s.left); r.ready = {}; }
      if (m.t === 'ready' && this.cluesShown === 3) r.ready[id] = !r.ready[id];
    }
    if (s.phase === 'vote' && m.t === 'vote' && m.v !== id && r.active.includes(m.v)) r.votes[id] = m.v;
    if (s.phase === 'reveal' && m.t === 'ready' && s.el > SUSPENSE + 3) s.left = 0;
  }

  get cluesShown() { return this.s.phase === 'talk' ? Math.min(3, 1 + Math.floor(this.s.el / CLUE_EVERY)) : 3; }
  done(id) {
    const r = this.s.r;
    if (this.s.phase === 'secret') return !!(r.picks[id].place && r.picks[id].extra);
    if (this.s.phase === 'vote') return r.votes[id] !== undefined;
    return true;
  }
  // Offline players the game cannot go on without right now.
  get missing() { return this.s.r ? this.s.r.active.filter(id => !this.player(id)?.connected && !this.done(id)) : []; }

  dropMissing() {
    const { s } = this;
    for (const id of this.missing) this.player(id).away = true;
    this.player(s.r.thief).thiefs--;
    this.startRound();
  }

  tick(dt) {
    const { s } = this;
    for (const p of s.players) if (!p.connected) p.goneFor = (p.goneFor || 0) + dt;
    if (s.phase === 'lobby') {
      if (s.round === 0) s.players = s.players.filter(p => p.connected || p.goneFor < LOBBY_GONE);
      return;
    }
    if (s.phase === 'final') return;
    if (!this.online.length) return; // e.g. the TV page was just refreshed
    if (this.missing.length) {
      s.wait = (s.wait ?? WAIT) - dt;
      if (s.wait <= 0) this.dropMissing();
      return;
    }
    s.wait = null;
    s.el += dt;
    s.left -= dt;
    const r = s.r;
    // Once everyone has chosen, leave a moment to change a mistaken tap.
    if ((s.phase === 'secret' || s.phase === 'vote') && r.active.every(id => this.done(id))) s.left = Math.min(s.left, 3);
    if (s.phase === 'talk' && r.active.filter(id => r.ready[id]).length >= 2
      && r.active.every(id => r.ready[id] || !this.player(id).connected)) s.left = 0;
    if (s.left <= 0) this.next();
  }

  next() {
    const { s } = this, r = s.r;
    if (s.phase === 'intro') return this.enter('secret', s.round === 1 ? TIME.secretFirst : TIME.secret);
    if (s.phase === 'secret') {
      for (const id of r.active) {
        r.picks[id].place ||= this.pick(PLACES);
        r.picks[id].extra ||= this.pick(id === r.thief ? TRAITS : SNACKS);
      }
      r.fake = r.picks[r.thief].extra;
      r.clues = this.shuffle(TRAITS).map(k => ({ k, has: k === r.fake ? 1 - r.wear[r.thief][k] : r.wear[r.thief][k] }));
      return this.enter('talk', TIME.talk);
    }
    if (s.phase === 'talk') return this.enter('vote', TIME.vote);
    if (s.phase === 'vote') { this.score(); return this.enter('reveal', TIME.reveal); }
    if (s.phase === 'reveal') {
      if (s.round >= ROUNDS) { s.r = null; return this.enter('final', 0); }
      s.round++;
      this.startRound();
    }
  }

  score() {
    const { s } = this, r = s.r, times = s.round >= ROUNDS ? 2 : 1;
    const by = r.active.filter(id => id !== r.thief && r.votes[id] === r.thief);
    const caught = by.length >= 2;
    const gain = Object.fromEntries(r.active.map(id => [id, 0]));
    for (const id of by) gain[id] = 2 * times;
    if (!caught) gain[r.thief] = 3 * times;
    for (const id of r.active) this.player(id).score += gain[id];
    r.result = { by, caught, gain };
  }

  get winners() {
    const top = Math.max(...this.s.players.map(p => p.score));
    return this.s.players.filter(p => p.score === top);
  }

  // What one phone may know. Never includes another player's secret.
  view(id) {
    const { s } = this, r = s.r, me = this.player(id);
    if (!me) return null;
    const v = {
      phase: s.phase, round: s.round, rounds: ROUNDS, left: Math.max(0, Math.ceil(s.left)),
      id, name: me.name, kind: me.kind, score: me.score,
      canStart: this.online.length >= 3,
      players: s.players.map(p => ({ id: p.id, name: p.name, kind: p.kind, wear: r?.wear[p.id] || {}, playing: !r || r.active.includes(p.id) })),
    };
    if (s.phase === 'final') v.won = this.winners.some(p => p.id === id);
    if (!r) return v;
    v.wear = r.wear[id] || {};
    if (!r.active.includes(id)) return { ...v, phase: 'sitout' };
    if (s.wait != null) v.wait = { left: Math.ceil(s.wait), names: this.missing.map(i => this.player(i).name) };
    const thief = id === r.thief;
    if (s.phase !== 'intro') v.thief = thief;
    if (s.phase === 'secret') {
      v.pick = r.picks[id];
      v.extras = thief ? TRAITS.map(k => ({ k, has: 1 - r.wear[id][k] })) : SNACKS.map(k => ({ k }));
    }
    if (s.phase === 'talk') {
      v.place = r.picks[id].place;
      const same = r.active.filter(i => i !== id && r.picks[i].place === v.place);
      const names = list => list.map(i => this.player(i).name);
      if (thief) { v.realThere = names(same); v.fake = r.clues.find(c => c.k === r.fake); }
      else { v.saw = names(same.filter(i => i !== r.thief)); v.liar = names(same.filter(i => i === r.thief)); }
      v.canMore = r.more < MAX_MORE;
      v.canReady = this.cluesShown === 3;
      v.ready = !!r.ready[id];
    }
    if (s.phase === 'vote') v.vote = r.votes[id] ?? null;
    if (s.phase === 'reveal') {
      v.shown = s.el >= SUSPENSE;
      if (v.shown) Object.assign(v, { gain: r.result.gain[id], caught: r.result.caught, canNext: s.el > SUSPENSE + 3 });
      else { delete v.thief; v.score -= r.result.gain[id]; }
    }
    return v;
  }
}
