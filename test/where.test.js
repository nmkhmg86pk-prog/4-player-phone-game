import test from 'node:test';
import assert from 'node:assert/strict';
import { Where, points, ROUNDS } from '../js/where.js';
import { km, project, unproject, AREAS, SIZE } from '../js/geo.js';
const seeded = n => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 2 ** 32; };
const PH = [...AREAS.flatMap((h, i) => [0, 1, 2].map(j => ({ id: `h${i}${j}`, lat: h.lat, lon: h.lon, near: h.name, country: h.country }))), ...Array.from({ length: 12 }, (_, i) => ({ id: `o${i}`, lat: 60 + i / 3, lon: 25, near: 'Town', country: 'Finland' }))];
const room = (n = 2, seed = 1, used) => { const g = new Where(seeded(seed), null, PH, used); ['Ana', 'Ben', 'Cy', 'Dee'].slice(0, n).forEach(x => g.join('t' + x, x)); return g; };
const run = (g, s) => { for (let i = 0; i < s * 10; i++) g.tick(.1); };

test('map positions convert both ways, and distances are right', () => {
  for (const h of AREAS) { const [x, y] = project(h.lat, h.lon), [a, b] = unproject(x, y); assert.ok(km(a, b, h.lat, h.lon) < .01); assert.ok(x > 0 && x < SIZE.w && y > 0 && y < SIZE.h); }
  const d = km(60.17, 24.94, 59.437, 24.745); assert.ok(d > 79 && d < 85, `Helsinki to Tallinn ${d}`);
});
test('every match has one photo from around each main area, and no repeats', () => {
  for (let s = 1; s < 40; s++) {
    const set = room(1, s).choose(); assert.equal(new Set(set).size, ROUNDS);
    for (let i = 0; i < 4; i++) assert.equal(set.filter(id => id.startsWith('h' + i)).length, 1);
  }
});
test('photos already seen wait until the others have been used', () => {
  const g = room(1); const a = g.choose(); g.used = a; assert.equal(g.choose().filter(id => a.includes(id)).length, 0);
});
test('closer is better', () => { assert.equal(points(2), 1000); assert.ok(points(20) > points(50)); assert.ok(points(1000) < 5); });
test('scoring, a missing pin, and locking', () => {
  const g = room(3); g.start(); const p = g.photo;
  g.act(0, { t: 'lock' }); assert.ok(!g.s.locked[0], 'cannot lock without a pin');
  g.act(0, { t: 'pin', lat: p.lat, lon: p.lon }); g.act(1, { t: 'pin', lat: p.lat + 1, lon: p.lon });
  g.act(0, { t: 'lock' }); g.act(0, { t: 'pin', lat: 58, lon: 25 }); assert.equal(g.s.pins[0][0], p.lat, 'a locked pin stays put');
  run(g, 91); assert.equal(g.s.phase, 'reveal');
  assert.equal(g.player(0).score, 1000); assert.ok(g.player(1).score > 300 && g.player(1).score < 700); assert.equal(g.player(2).score, 0);
});
test('when everyone locks in, the answer comes quickly; a sleeping phone does not hold it up', () => {
  const g = room(3); g.start(); g.setConnected(2, false);
  for (const i of [0, 1]) { g.act(i, { t: 'pin', lat: 60, lon: 25 }); g.act(i, { t: 'lock' }); }
  run(g, 3); assert.equal(g.s.phase, 'reveal');
});
test('phones do not get the answer before the reveal', () => {
  const g = room(2); g.start(); const v = JSON.stringify(g.view(0));
  assert.ok(!v.includes(g.photo.near)); assert.equal(g.view(0).answer, undefined);
  run(g, 91); assert.deepEqual(g.view(0).answer, [g.photo.lat, g.photo.lon]);
});
test('a full game ends after eight photos and can be replayed', () => {
  const g = room(1); g.start(); for (let i = 0; i < 9000 && g.s.phase !== 'final'; i++) g.tick(.1);
  assert.equal(g.s.phase, 'final'); assert.equal(g.s.round, 8); assert.ok(g.start()); assert.equal(g.player(0).score, 0);
});
test('bad messages are ignored', () => {
  const g = room(1); g.start(); for (const m of [null, 4, {}, { t: 'pin' }, { t: 'pin', lat: 'x', lon: 1 }, { t: 'pin', lat: Infinity, lon: 1 }]) g.act(0, m);
  assert.deepEqual(g.s.pins, {}); g.act(0, { t: 'pin', lat: 900, lon: -900 }); assert.ok(g.s.pins[0][0] < 71 && g.s.pins[0][1] > 18);
});
test('every photo exists, is credited, and is on the map', async () => {
  const { PHOTOS } = await import('../js/photos.js'), { existsSync, readFileSync } = await import('node:fs');
  const credits = readFileSync(new URL('../credits.html', import.meta.url), 'utf8');
  assert.equal(credits.match(/<li>/g).length, PHOTOS.length);
  for (const p of PHOTOS) {
    assert.ok(existsSync(new URL(`../photos/${p.id}.jpg`, import.meta.url)), `photo ${p.id}`); assert.ok(p.by && p.license);
    const [x, y] = project(p.lat, p.lon); assert.ok(x > 0 && x < SIZE.w && y > 0 && y < SIZE.h);
    const h = AREAS.find(a => a.name === p.near); if (h) assert.ok(km(h.lat, h.lon, p.lat, p.lon) < 30, `photo ${p.id} is near ${p.near}`);
  }
  for (const a of AREAS) assert.ok(PHOTOS.filter(p => p.near === a.name).length >= 8);
});
