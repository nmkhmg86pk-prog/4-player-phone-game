import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Drawings used as canvas pictures must be strict XML; browsers forgive less there.
test('no drawing repeats an attribute', () => {
  const art = new Function(readFileSync(new URL('../js/art.js', import.meta.url), 'utf8') + ';return { animal, pie, roller, flag, mapPin, item, place, snack, pieTimer };')();
  const all = [art.pie(), art.roller(), art.flag(), art.mapPin(), art.pieTimer(.5, 9)];
  for (const k of ['rabbit', 'duck', 'badger', 'hedgehog']) for (const o of [{}, { happy: 1 }, { pie: 1 }]) all.push(art.animal(k, { hat: 1, boots: 1, scarf: 1 }, o), art.animal(k, {}, o));
  for (const k of ['hat', 'boots', 'scarf']) all.push(art.item(k), art.item(k, 0));
  for (const k of ['garden', 'pond', 'library']) all.push(art.place(k));
  for (const k of ['apple', 'cookie', 'cheese']) all.push(art.snack(k));
  for (const svg of all) for (const [el] of svg.matchAll(/<[a-z][^>]*>/gi)) {
    const names = [...el.matchAll(/\s([\w:-]+)="/g)].map(m => m[1]);
    assert.equal(new Set(names).size, names.length, el);
  }
});
