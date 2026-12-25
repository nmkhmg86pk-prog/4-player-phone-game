// Who holds which of the four seats. Both games build on this.
export const KINDS = ['rabbit', 'duck', 'badger', 'hedgehog'];
const HOLD = 30; // seconds before a stranger may take a dropped seat

export class Seats {
  constructor(rng, state) {
    this.rng = rng;
    this.s = state;
    for (const p of this.s.players) p.connected = false;
  }
  player(id) { return this.s.players.find(p => p.id === id); }
  get online() { return this.s.players.filter(p => p.connected); }
  inUse() { return false; } // a game can protect a dropped seat for longer

  // Returns the seat number, or null when the room is full.
  join(token, rawName) {
    const { players } = this.s;
    let name = String(rawName ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();
    name = [...name].slice(0, 10).join('').trim() || 'Player';
    const same = p => p.name.toLowerCase() === name.toLowerCase();
    let p = players.find(q => q.token === token) || players.find(q => !q.connected && same(q));
    if (!p) {
      if (players.length === 4) {
        const stale = players.find(q => !q.connected && q.goneFor > HOLD && !this.inUse(q));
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
  countGone(dt) { for (const p of this.s.players) if (!p.connected) p.goneFor = (p.goneFor || 0) + dt; }
}
