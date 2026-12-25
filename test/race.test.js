import test from 'node:test';
import assert from 'node:assert/strict';
import { Race } from '../js/race.js';
import { WINS } from '../js/rounds.js';
const seeded = n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
const room = (n = 1, seed = 1, length) => { const g = new Race(seeded(seed), null, length); ['Ana', 'Ben', 'Cy', 'Dee'].slice(0, n).forEach(x => g.join('t' + x, x)); g.start(); return g; };
const until = (g, phase) => { for (let i = 0; i < 60000 && g.s.phase !== phase; i++) g.tick(1 / 60); assert.equal(g.s.phase, phase); };
// A person who taps this many times a second and jumps this far before each obstacle.
function play(g, id, taps, early) {
  let t = 0;
  while (g.s.phase === 'play') {
    const r = g.runners[id], o = g.course[r.next];
    if ((t += taps / 60) >= 1) { t--; g.act(id, { t: 'run' }); }
    if (o && o.x - r.x < early) g.act(id, { t: 'jump' });
    g.tick(1 / 60);
  }
}

test('tapping runs, and running does not start before the countdown ends', () => {
  const g = room(4); g.act(0, { t: 'run' }); assert.equal(g.runners[0].v, 0);
  until(g, 'play'); for (let i = 0; i < 60; i++) { if (i % 12 === 0) g.act(0, { t: 'run' }); g.tick(1 / 60); }
  assert.ok(g.runners[0].x > g.runners[1].x + 50);
});
test('every obstacle can be cleared at a slow jog and at full speed', () => {
  for (const v of [120, 520]) for (const k of ['log', 'puddle']) {
    const g = room(4); until(g, 'play'); const r = g.runners[0];
    g.course = [{ k, x: 1000 }]; Object.assign(r, { x: 1000 - 110, v, next: 0 }); g.events = [];
    g.act(0, { t: 'jump' }); for (let i = 0; i < 60; i++) g.tick(1 / 60);
    assert.ok(!g.events.some(e => e.id === 0 && e.t === k), `${k} at ${v}`); assert.equal(r.next, 1);
  }
});
test('running into a log stops you for a moment, a puddle slows you, and neither traps you', () => {
  for (const k of ['log', 'puddle']) {
    const g = room(4); until(g, 'play'); const r = g.runners[0];
    g.course = [{ k, x: 1000 }]; Object.assign(r, { x: 930, v: 500 });
    for (let i = 0; i < 12; i++) g.tick(1 / 60);
    assert.ok(r.v < 260); assert.equal(r.stun > 0, k === 'log');
    for (let i = 0; i < 90; i++) g.tick(1 / 60);
    assert.ok(r.x > 1060); assert.equal(r.next, 1);
  }
});
test('first across wins, places are unique, and the race ends', () => {
  const g = room(2, 3); until(g, 'play'); play(g, 0, 6, 100);
  assert.equal(g.s.phase, 'end'); assert.equal(g.s.winner, g.order[0].id); assert.equal(g.s.wins[g.s.winner], 1);
  assert.equal(new Set([0, 1, 2, 3].map(i => g.placeOf(i))).size, 4);
});
test('fair to people: a steady player beats the computer more often than not, a slow one still has a chance to finish', () => {
  let won = 0, lengths = [];
  for (let s = 1; s <= 20; s++) { const g = room(1, s * 77); until(g, 'play'); const n = g.s; play(g, 0, 5, 100); if (g.s.winner === 0) won++; lengths.push(g.runners[0].time); }
  assert.ok(won >= 12, `won ${won} of 20`);
  assert.ok(Math.max(...lengths) < 40 && Math.min(...lengths) > 15, `${lengths}`);
  const g = room(1, 5); until(g, 'play'); play(g, 0, 2.5, 100); assert.ok(g.progress(0) > .7, `${g.progress(0)}`);
});
test('first to three races wins', () => { const g = room(1, 9, 2500); until(g, 'final'); assert.equal(Math.max(...g.s.wins), WINS); });
test('bad messages are ignored', () => {
  const g = room(4); until(g, 'play'); for (const m of [null, 1, {}, { t: 'fly' }]) g.act(0, m); g.act(7, { t: 'run' });
  assert.equal(g.runners[0].v, 0);
});
