import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, TRAITS, PLACES, SNACKS, TIME } from '../js/match.js';

const seeded = n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
const room = (n = 4, seed = 1) => {
  const m = new Match(seeded(seed));
  ['Ana', 'Ben', 'Cy', 'Dee'].slice(0, n).forEach(x => m.join('t' + x, x));
  return m;
};
const until = (m, phase) => { for (let i = 0; i < 20000 && m.s.phase !== phase; i++) m.tick(.1); assert.equal(m.s.phase, phase); };
const choose = m => m.s.r.active.forEach(id => {
  m.act(id, { t: 'place', v: 'pond' });
  m.act(id, { t: 'extra', v: id === m.s.r.thief ? 'boots' : 'cookie' });
});
const helpers = m => m.s.r.active.filter(i => i !== m.s.r.thief);

test('needs three players to start', () => {
  assert.equal(room(2).start(), false);
  assert.equal(room(3).start(), true);
});

test('one fake clue always keeps the thief suspected; four players leave three suspects', () => {
  for (const n of [3, 4]) for (let seed = 1; seed < 200; seed++) {
    const m = room(n, seed); m.start(); until(m, 'secret');
    m.act(m.s.r.thief, { t: 'extra', v: TRAITS[seed % 3] });
    until(m, 'talk');
    const { wear, clues, thief, active } = m.s.r;
    const misses = id => clues.filter(c => c.has !== wear[id][c.k]).length;
    assert.equal(misses(thief), 1);
    const suspects = active.filter(id => misses(id) === 1);
    if (n === 4) assert.equal(suspects.length, 3); else assert.ok(suspects.length >= 2);
  }
});

test('scoring: caught, escaped, and last round doubled', () => {
  for (const [votes, round, wantThief, wantHelper] of [[2, 1, 0, 2], [1, 1, 3, 2], [0, 5, 6, 0], [3, 5, 0, 4]]) {
    const m = room(4); m.start(); m.s.round = round; until(m, 'secret'); choose(m); until(m, 'vote');
    const h = helpers(m), t = m.s.r.thief;
    h.forEach((id, i) => m.act(id, { t: 'vote', v: i < votes ? t : h.find(x => x !== id) }));
    m.act(t, { t: 'vote', v: h[0] });
    until(m, 'reveal');
    assert.equal(m.player(t).score, wantThief);
    assert.equal(m.player(h[0]).score, wantHelper);
  }
});

test('a full match ends after five rounds and can be replayed', () => {
  const m = room(3); m.start(); until(m, 'final');
  assert.equal(m.s.round, 5);
  assert.ok(m.start()); assert.equal(m.s.round, 1);
  assert.ok(m.s.players.every(p => p.score === 0));
});

test('phones never learn another player\'s secret', () => {
  const m = room(4); m.start(); until(m, 'secret'); choose(m);
  for (const phase of ['secret', 'talk', 'vote']) {
    until(m, phase);
    for (const id of helpers(m)) {
      const v = m.view(id);
      assert.equal(v.thief, false);
      assert.equal(v.fake, undefined);
      assert.equal(v.realThere, undefined);
    }
  }
  until(m, 'reveal');
  assert.equal(m.view(0).shown, false);
  assert.equal(m.view(0).gain, undefined);
});

test('a helper sees real company and spots a false alibi', () => {
  const m = room(4); m.start(); until(m, 'secret'); choose(m); until(m, 'talk');
  const v = m.view(helpers(m)[0]);
  assert.equal(v.saw.length, 2);
  assert.deepEqual(v.liar, [m.player(m.s.r.thief).name]);
});

test('bad messages are ignored', () => {
  const m = room(4); m.start(); until(m, 'secret');
  for (const x of [null, 5, 'x', {}, { t: 'place', v: 'moon' }, { t: 'place', v: { a: 1 } }, { t: 'extra', v: '__proto__' }, { t: 'vote', v: 1 }]) m.act(0, x);
  m.act(99, { t: 'place', v: 'pond' });
  assert.deepEqual(m.s.r.picks[0], {});
  until(m, 'vote');
  m.act(0, { t: 'vote', v: 0 }); m.act(0, { t: 'vote', v: 44 });
  assert.deepEqual(m.s.r.votes, {});
});

test('names are cleaned and duplicates numbered; a fifth player is refused', () => {
  const m = new Match(seeded(3));
  m.join('a', '  Ana\n'); m.join('b', 'ana'); m.join('c', ''); m.join('d', 'Wolfeschlegelstein');
  assert.deepEqual(m.s.players.map(p => p.name), ['Ana', 'ana 2', 'Player', 'Wolfeschle']);
  assert.equal(m.join('e', 'Eve'), null);
});

test('a dropped phone pauses the choice, then resumes in the same seat', () => {
  const m = room(4); m.start(); until(m, 'secret');
  m.setConnected(1, false); m.tick(1);
  const left = m.s.left; m.tick(5);
  assert.equal(m.s.left, left);
  assert.deepEqual(m.view(0).wait.names, ['Ben']);
  assert.equal(m.join('tBen', 'Ben'), 1);
  m.tick(.1); assert.equal(m.s.wait, null);
});

test('a phone asleep while people talk does not pause the game', () => {
  const m = room(4); m.start(); until(m, 'secret'); choose(m); until(m, 'talk');
  m.setConnected(1, false); m.tick(1); assert.equal(m.s.wait, null);
});

test('if they do not return the round restarts without them, then they can rejoin with their score', () => {
  const m = room(4); m.start(); m.player(1).score = 5; until(m, 'secret');
  m.setConnected(1, false); for (let i = 0; i < 32; i++) m.tick(1);
  assert.deepEqual(m.s.r.active, [0, 2, 3]); assert.equal(m.s.round, 1);
  m.join('new', 'Ben');
  assert.equal(m.view(1).phase, 'sitout'); assert.equal(m.player(1).score, 5);
  until(m, 'reveal'); until(m, 'secret');
  assert.deepEqual(m.s.r.active, [0, 1, 2, 3]);
});

test('with too few left it holds in the lobby and carries on with scores', () => {
  const m = room(3); m.start(); m.player(0).score = 4; until(m, 'secret');
  m.setConnected(1, false); m.tick(1); m.act(0, { t: 'skip' });
  assert.equal(m.s.phase, 'lobby'); assert.equal(m.s.round, 1);
  m.join('tBen', 'Ben'); m.act(0, { t: 'start' });
  assert.equal(m.s.phase, 'intro'); assert.equal(m.player(0).score, 4);
});

test('more time is limited, and everyone ready goes to the vote', () => {
  const m = room(3); m.start(); until(m, 'secret'); choose(m); until(m, 'talk');
  for (let i = 0; i < 5; i++) m.act(0, { t: 'more' });
  assert.equal(Math.round(m.s.left), TIME.talk + 60);
  m.act(0, { t: 'ready' }); assert.ok(!m.s.r.ready[0], 'not before all clues are out');
  for (let i = 0; i < 130; i++) m.tick(.1);
  [0, 1, 2].forEach(i => m.act(i, { t: 'ready' })); m.tick(.1);
  assert.equal(m.s.phase, 'vote');
});

test('everyone can be the thief, and being first does not guarantee being last', () => {
  const count = [0, 0, 0, 0]; let repeats = 0;
  for (let seed = 1; seed < 300; seed++) {
    const m = room(4, seed * 7919); const seen = new Set(); m.start();
    for (let i = 0; i < 4; i++) { const t = m.s.r.thief; count[t]++; if (seen.has(t)) repeats++; seen.add(t); m.startRound(); }
  }
  assert.ok(count.every(c => c > 200)); assert.ok(repeats > 50);
});

test('state survives being saved and restored', () => {
  const m = room(4); m.start(); until(m, 'talk');
  const n = new Match(seeded(2), JSON.parse(JSON.stringify(m.s)));
  n.tick(200); assert.equal(n.s.phase, 'talk', 'waits for phones to come back');
  assert.equal(n.join('tCy', 'Cy'), 2); assert.equal(n.s.phase, 'talk'); assert.ok(n.view(2).place);
});
