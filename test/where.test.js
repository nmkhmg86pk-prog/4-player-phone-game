import test from 'node:test';
import assert from 'node:assert/strict';
import { Where, points, ROUNDS, TIME } from '../js/where.js';
import { km, AREAS, TOWNS, PLACES, BOX } from '../js/geo.js';
const seeded = n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
const room = (n = 2, seed = 1, used) => { const g = new Where(seeded(seed), null, used); ['Ana', 'Ben', 'Cy', 'Dee'].slice(0, n).forEach(x => g.join('t' + x, x)); return g; };
const run = (g, s) => { for (let i = 0; i < s * 10; i++) g.tick(.1); };
const find = g => g.found({ pano: 'p', heading: 0, ...g.aim() });

test('distances are right', () => { const d = km(60.17, 24.94, 59.437, 24.745); assert.ok(d > 79 && d < 85, `Helsinki to Tallinn ${d}`); });
test('every place is on the map, and names are unique', () => {
  assert.equal(new Set(PLACES.map(p => p.name)).size, PLACES.length);
  for (const p of PLACES) for (const [n, lat, lon] of p.spots) assert.ok(lat > BOX.south && lat < BOX.north && lon > BOX.west && lon < BOX.east, n);
  for (const a of AREAS) for (const s of a.spots) assert.ok(km(a.spots[0][1], a.spots[0][2], s[1], s[2]) < 25, s[0]);
});
test('every game has the four main areas and four towns, with no repeats', () => {
  for (let s = 1; s < 40; s++) {
    const set = room(1, s).choose(); assert.equal(set.length, ROUNDS); assert.equal(new Set(set).size, ROUNDS);
    for (const a of AREAS) assert.ok(set.includes(a.name));
  }
});
test('towns already seen wait until the others have been used', () => {
  const g = room(1), a = g.choose(), t = TOWNS.map(x => x.name); g.used = a; assert.equal(g.choose().filter(n => a.includes(n) && t.includes(n)).length, 0);
});
test('random points stay close to their place', () => {
  const g = room(1); g.start();
  for (let i = 0; i < 300; i++) { const p = g.aim(); assert.ok(g.place.spots.some(s => s[0] === p.name && km(s[1], s[2], p.lat, p.lon) <= s[3] + .05)); }
});
test('closer is better', () => { assert.equal(points(.5), 1000); assert.ok(points(20) > points(50)); assert.ok(points(1000) < 5); });
test('scoring, a missing pin, and locking', () => {
  const g = room(3); g.start(); run(g, 200); assert.equal(g.s.phase, 'find', 'the clock waits for the street'); find(g); const p = g.s.spot;
  g.act(0, { t: 'lock' }); assert.ok(!g.s.locked[0], 'cannot lock without a pin');
  g.act(0, { t: 'pin', lat: p.lat, lon: p.lon }); g.act(1, { t: 'pin', lat: p.lat + 1, lon: p.lon });
  g.act(0, { t: 'lock' }); g.act(0, { t: 'pin', lat: 58, lon: 25 }); assert.equal(g.s.pins[0][0], p.lat, 'a locked pin stays put');
  run(g, TIME.look + 1); assert.equal(g.s.phase, 'reveal');
  assert.equal(g.player(0).score, 1000); assert.ok(g.player(1).score > 300 && g.player(1).score < 700); assert.equal(g.player(2).score, 0);
});
test('when everyone locks in, the answer comes quickly; a sleeping phone does not hold it up', () => {
  const g = room(3); g.start(); find(g); g.setConnected(2, false);
  for (const i of [0, 1]) { g.act(i, { t: 'pin', lat: 60, lon: 25 }); g.act(i, { t: 'lock' }); }
  run(g, 3); assert.equal(g.s.phase, 'reveal');
});
test('phones do not get the answer before the reveal', () => {
  const g = room(2); g.start(); find(g); const v = JSON.stringify(g.view(0));
  assert.ok(!v.includes(g.s.spot.name) && !v.includes(String(g.s.spot.lat))); run(g, TIME.look + 1); assert.deepEqual(g.view(0).answer, [g.s.spot.lat, g.s.spot.lon]);
});
test('a full game ends after eight places and can be replayed, unless Google is not ready', () => {
  const g = room(1); g.start(); for (let i = 0; i < 12000 && g.s.phase !== 'final'; i++) { if (g.s.phase === 'find') find(g); g.tick(.1); }
  assert.equal(g.s.phase, 'final'); g.closed = true; assert.ok(!g.start()); g.closed = false; assert.ok(g.start()); assert.equal(g.player(0).score, 0);
});
test('bad messages and games saved by the photo version are ignored', () => {
  const g = room(1); g.start(); find(g); for (const m of [null, 4, {}, { t: 'pin' }, { t: 'pin', lat: 'x', lon: 1 }, { t: 'pin', lat: Infinity, lon: 1 }]) g.act(0, m);
  assert.deepEqual(g.s.pins, {}); g.act(0, { t: 'pin', lat: 900, lon: -900 }); assert.ok(g.s.pins[0][0] < 71 && g.s.pins[0][1] > 18);
  assert.equal(new Where(Math.random, { phase: 'look', set: [3], round: 1, players: [] }).s.phase, 'lobby');
});
