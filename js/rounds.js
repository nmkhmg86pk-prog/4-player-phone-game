// What the action games share: short rounds, first to three wins, and computer
// animals in every seat without a phone. A game supplies setup(), step(dt) and best().
import { Seats, KINDS } from './seats.js?v=897fccc7';
export const WINS = 3;
export const COUNT_FIRST = 7, COUNT = 3.5, END = 7;

export class Rounds extends Seats {
  // seconds: how long a round lasts, or the longest it may last
  constructor(gameName, rng, saved, seconds) {
    super(rng, saved || { phase: 'lobby', round: 0, players: [], wins: [0, 0, 0, 0], left: 0, total: 0, el: 0, winner: null });
    this.gameName = gameName;
    this.seconds = seconds;
    this.events = []; // for the TV to draw and play sounds; it empties the list
  }
  // Call at the end of the game's constructor. A round in progress is not saved,
  // so a refreshed TV plays that round again.
  ready() { if (['count', 'play', 'end'].includes(this.s.phase)) this.startRound(); else this.setup(); }

  name(id) { return this.player(id)?.name || KINDS[id][0].toUpperCase() + KINDS[id].slice(1); }
  human(id) { return !!this.player(id)?.connected; }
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
  startRound() { this.setup(); this.s.winner = null; this.enter('count', this.s.round === 1 ? COUNT_FIRST : COUNT); }
  reset() { this.s.round = 0; this.s.wins = [0, 0, 0, 0]; this.setup(); this.enter('lobby', 0); }

  tick(dt) {
    const { s } = this;
    this.countGone(dt);
    if (s.phase === 'lobby') {
      s.players = s.players.filter(p => p.connected || p.goneFor < 20);
      return;
    }
    if (s.phase === 'final' || !this.online.length) return;
    s.left -= dt; s.el += dt;
    if (s.phase === 'play') this.step(dt);
    if (s.left > 0) return;
    if (s.phase === 'count') this.enter('play', this.seconds);
    else if (s.phase === 'play') {
      s.winner = this.best(); // null for a tie
      if (s.winner !== null) s.wins[s.winner]++;
      this.enter('end', END);
    } else if (s.phase === 'end') {
      if (Math.max(...s.wins) >= WINS) this.enter('final', 0);
      else { s.round++; this.startRound(); }
    }
  }
  view(id) {
    const { s } = this, me = this.player(id);
    if (!me) return null;
    return {
      game: this.gameName, phase: s.phase, id, name: me.name, kind: me.kind, wins: s.wins[id], round: s.round,
      won: s.phase === 'final' ? s.wins[id] >= WINS : s.winner === id, ...this.extra(id),
    };
  }
}
