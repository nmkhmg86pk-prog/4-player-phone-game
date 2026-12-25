import test from 'node:test';
import assert from 'node:assert/strict';
import { Paint, W } from '../js/paint.js';
import { WINS } from '../js/rounds.js';
const seeded = n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
const room = (n = 2, seed = 1, secs) => { const g = new Paint(seeded(seed), null, secs); ['Ana', 'Ben', 'Cy', 'Dee'].slice(0, n).forEach(x => g.join('t' + x, x)); return g; };
const until = (g, phase) => { for (let i = 0; i < 40000 && g.s.phase !== phase; i++) g.tick(1 / 60); assert.equal(g.s.phase, phase); };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.tick(1 / 60); };

test('one person can start; nobody cannot', () => { assert.equal(room(0).start(), false); assert.equal(room(1).start(), true); });
test('driving paints the floor, and the count always matches the floor', () => {
  const g = room(1); g.start(); until(g, 'play');
  g.act(0, { t: 'move', x: 1, y: 0 }); run(g, 2);
  assert.ok(g.cells[0] > 50); assert.ok(g.runners[0].x > W * .12 + 400);
  for (let i = 0; i < 4; i++) assert.equal(g.cells[i], g.grid.filter(c => c === i).length);
});
test('you can paint over someone else', () => {
  const g = room(4); g.start(); until(g, 'play'); g.brush(0, 400, 400, 60); const n = g.cells[0]; g.brush(1, 400, 400, 60);
  assert.ok(n > 10); assert.equal(g.cells[0], 0); assert.equal(g.cells[1], n);
});
test('a dash stuns someone once, then they are safe for a moment', () => {
  const g = room(4); g.start(); until(g, 'play'); const [a, b] = g.runners;
  Object.assign(a, { x: 500, y: 300, fx: 1, fy: 0 }); Object.assign(b, { x: 610, y: 300 });
  g.act(0, { t: 'dash' }); run(g, .15); assert.ok(b.stun > 0);
  run(g, 1); assert.equal(b.stun, 0); assert.ok(b.safe > 0);
});
test('players stay inside the floor', () => {
  const g = room(4); g.start(); until(g, 'play'); g.act(0, { t: 'move', x: -1, y: -1 }); run(g, 10);
  assert.ok(g.runners[0].x >= 38 && g.runners[0].y >= 38);
});
test('bad messages are ignored', () => {
  const g = room(4); g.start(); until(g, 'play');
  for (const m of [null, 3, {}, { t: 'move' }, { t: 'move', x: 'a', y: {} }, { t: 'move', x: Infinity, y: 0 }]) g.act(0, m);
  g.act(9, { t: 'move', x: 1, y: 1 });
  assert.deepEqual([g.runners[0].ix, g.runners[0].iy], [0, 0]);
  g.act(0, { t: 'move', x: 900, y: 0 }); assert.equal(g.runners[0].ix, 1);
});
test('first to three rounds wins, then play again starts fresh', () => {
  const g = room(2, 5, 10); g.start(); until(g, 'final');
  assert.equal(Math.max(...g.s.wins), WINS); assert.ok(g.start()); assert.deepEqual(g.s.wins, [0, 0, 0, 0]);
});
test('computer animals drive empty and dropped seats, and a returning phone takes over', () => {
  const g = room(2); g.start(); until(g, 'play'); run(g, 3);
  assert.equal(g.cells[0], 0); assert.ok(g.cells[2] > 0);
  g.setConnected(0, false); run(g, 3); assert.ok(g.cells[0] > 0);
  assert.equal(g.join('tAna', 'Ana'), 0); assert.equal(g.human(0), true);
});
test('a fair game: someone steering sensibly beats the computer animals', () => {
  let won = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const g = room(1, seed * 101); g.start(); until(g, 'play');
    for (let t = 0; g.s.phase === 'play'; t++) { // sweeps up and down like a lawnmower
      const r = g.runners[0], k = Math.floor(t / 190);
      g.act(0, { t: 'move', x: t % 190 > 165 ? (Math.floor(k / 16) % 2 ? -1 : 1) : 0, y: t % 190 > 165 ? 0 : k % 2 ? -1 : 1 }); g.tick(1 / 60);
    }
    if (g.s.winner === 0) won++;
  }
  assert.ok(won >= 4, `won ${won} of 6`);
});
test('a refreshed TV replays the round and keeps wins', () => {
  const g = room(2); g.start(); g.s.wins = [2, 1, 0, 0]; until(g, 'play');
  const h = new Paint(seeded(2), JSON.parse(JSON.stringify(g.s)));
  assert.equal(h.s.phase, 'count'); assert.deepEqual(h.s.wins, [2, 1, 0, 0]);
  run(h, 60); assert.equal(h.s.phase, 'count', 'waits for a phone');
});
