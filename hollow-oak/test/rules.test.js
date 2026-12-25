import test from 'node:test'; import A from 'node:assert';
import { run, reach, PLANS } from './route.js';
const { OAK, LEVELS } = globalThis, { WHO, newGame, step } = OAK, dt = 1 / 60;

LEVELS.forEach((L, i) => {
  test(`${i + 1} ${L.name}: can be finished with slightly weak jumps`, () => { const r = run(L, PLANS[i], { jump: .96, speed: .94 }); A.ok(r.ok, 'stopped at ' + r.at); });
  test(`${i + 1} ${L.name}: doors, switches and lights are in sensible places`, () => {
    const at = (x, y) => L.grid[y][x];
    for (const [x, y] of L.flies) A.notEqual(at(x, y), '#');
    for (const [x, y] of [...L.pads.map(p => [p.x, p.y]), ...Object.values(L.exit), ...Object.values(L.start)]) { A.ok(at(x, y) !== '#', `${x},${y}`); A.equal(at(x, y + 1), '#', `${x},${y}`); }
  });
  // The complaint that started this: a pool under a low ceiling. Everybody who has to jump must have plenty of room for error.
  test(`${i + 1} ${L.name}: every pool is comfortable to jump`, () => {
    for (let y = 2; y < 18; y++) for (let x = 1; x < 31; x++) {
      const c = L.grid[y][x]; if (!'~%^'.includes(c) || L.grid[y][x - 1] === c) continue;
      let e = x; while (L.grid[y][e + 1] === c) e++;
      if (e - x > 1 || L.grid[y][x - 2] !== '#' || L.grid[y][x - 3] !== '#' || L.grid[y][e + 1] !== '#') continue; // wide ones are for riding over
      for (const w of WHO) {
        if (OAK.KIND[w].safe === c) continue; let good = 0;
        for (let off = 0; off < 130; off += 4) { // take off at every point of the run-up
          const g = newGame({ ...L, doors: [], acorns: [], flies: [], lifts: [] }); for (const o of WHO) { g[o].x = 2; g[o].y = -400; g[o].dead = 99; }
          const b = g[w]; b.dead = 0; b.x = x * 40 - off - b.w / 2; b.y = y * 40 - b.h; b.vx = OAK.KIND[w].speed; b.ground = true; b.coyote = .1;
          let k = 0; do { step(g, { [w]: { x: 1, jump: true, press: k === 0 } }, dt); k++; } while (!b.ground && !b.dead && k < 120);
          for (let n = 0; n < 4; n++) step(g, { [w]: { x: 0 } }, dt);
          if (!b.dead && b.x + b.w / 2 > (e + 1) * 40 - 6 && Math.abs(b.y + b.h - y * 40) < 2) good += 4;
        }
        A.ok(good >= 56, `${w} at column ${x}, row ${y}: only ${good} px of run-up works`);
      }
    }
  });
});
test('switches matter: with them dead, no medium or hard level can be finished by walking and jumping', () => {
  LEVELS.forEach((L, i) => { if (i < 7) return; const g = newGame(L, { pads: false }); for (let k = 0; k < 10; k++) step(g, {}, dt);
    A.ok(WHO.some(w => !reach(g, w, s => s[w].home, 1500).g), L.name); });
});
test('each character is safe in its own colour only', () => {
  const L = LEVELS[0], spot = { '~': 8, '%': 14, '^': 20 };
  for (const w of WHO) for (const c in spot) { const g = newGame(L); g[w].x = spot[c] * 40 + 20; g[w].y = 17 * 40 - g[w].h; for (let i = 0; i < 20; i++) step(g, {}, dt); A.equal(g[w].falls, OAK.KIND[w].safe === c ? 0 : 1, w + c); }
});
test('only Mouse fits the hole', () => { for (const w of WHO) { const g = newGame(LEVELS[2]); for (let i = 0; i < 400; i++) step(g, { [w]: { x: 1 } }, dt); A.equal(g[w].x > 12 * 40, w === 'mouse', w); } });
test('a tower of four walks together and the bottom one cannot jump', () => {
  const g = newGame(LEVELS[0]), T = ['beetle', 'hedgehog', 'newt', 'mouse']; let y = 17 * 40; for (const w of T) { y -= g[w].h; g[w].x = 60; g[w].y = y; }
  for (let i = 0; i < 20; i++) step(g, {}, dt); A.equal(g.mouse.on, g.newt); const x = g.mouse.x;
  for (let i = 0; i < 40; i++) step(g, { beetle: { x: 1, jump: true, press: i === 0 } }, dt); A.ok(g.mouse.x > x + 60); A.ok(Math.abs(g.beetle.y + g.beetle.h - 680) < 1);
});
