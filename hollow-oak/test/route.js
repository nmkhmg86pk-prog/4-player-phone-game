// Proves levels can be finished. Each level has a plan: who goes where, in order.
// "m@16,16" sends Mouse to stand on that tile, by a search through real moves under the real rules.
// "b>24" walks Beetle right to column 24 (for pushing acorns), "w60" waits, "n@home" goes to the front door.
import '../engine.js'; import '../levels.js';
const { OAK, LEVELS } = globalThis, { WHO, step, newGame, team } = OAK, dt = 1 / 60;
const NAME = { n: 'newt', b: 'beetle', m: 'mouse', h: 'hedgehog' };
export const copy = g => {
  const map = new Map(), c = b => { const q = { ...b }; map.set(b, q); return q; }, n = { ...g, events: [] };
  for (const w of WHO) n[w] = c(g[w]);
  n.acorns = g.acorns.map(c); n.lifts = g.lifts.map(c); n.doors = g.doors.map(d => ({ ...d })); n.pads = [...g.pads]; n.latched = [...g.latched]; n.flies = [...g.flies];
  for (const b of [...team(n), ...n.acorns]) if (b.on) b.on = map.get(b.on);
  return n;
};
const MOVES = [];
for (const x of [-1, 1]) { MOVES.push({ x, n: 5 }, { x, n: 13 }, { x, n: 40 }); for (const s of [10, 22, 99]) MOVES.push({ x, j: 1, s }); MOVES.push({ x, j: 1, s: 99, late: 14 }); }
const FLOAT = []; for (const x of [-1, 1]) for (const up of [60, 100, 140, 190]) FLOAT.push({ x, up });
MOVES.push({ x: 0, j: 1, s: 0 }, { x: 0, n: 40 }, { x: 0, n: 120 });
function play(g, who, m) {
  const fell = team(g).reduce((s, b) => s + b.falls, 0), st = i => step(g, { [who]: i }, dt), b = g[who]; let k = 0;
  if (m.up) { for (; k < m.up; k++) st({ x: 0 }); for (; k < m.up + 14 || (!b.ground && k < m.up + 160); k++) st({ x: m.x }); }
  else if (m.j) do { st({ x: m.late && k < m.late ? 0 : k < m.s ? m.x : 0, jump: true, press: k === 0 }); k++; } while (!b.ground && !b.floating && k < 160 && !g.won);
  else for (; k < m.n && !g.won; k++) st({ x: m.x });
  for (let i = 0; i < 6 || (!b.ground && !b.floating && i < 120); i++) st({ x: 0 });
  return (b.ground || b.floating) && team(g).reduce((s, q) => s + q.falls, 0) === fell;
}
export function reach(g, who, goal, max = 9000) {
  const seen = new Set(), q = [copy(g)], cells = new Set(); let n = 0;
  const key = s => { const b = s[who]; return `${b.x / 13 | 0},${b.y / 13 | 0}|${s.doors.map(d => +d.open).join('')}${s.latched.map(Number).join('')}|${s.lifts.map(l => Math.round(l.u * 4) + (l.dir > 0 ? '+' : '-')).join()}|${s.lifts.indexOf(b.on)}|${s.acorns.map(a => a.x / 20 | 0).join()}`; };
  seen.add(key(q[0])); if (goal?.(q[0])) return { g: q[0] };
  for (let h = 0; h < q.length && n < max * MOVES.length; h++) {
    for (const m of who === 'newt' && q[h].newt.floating ? FLOAT : MOVES) {
      n++; const s = copy(q[h]); if (!play(s, who, m)) continue;
      if (goal?.(s)) return { g: s, n };
      const k = key(s); if (seen.has(k)) continue; seen.add(k); q.push(s);
      cells.add(`${(s[who].x + s[who].w / 2) / 40 | 0},${(s[who].y + s[who].h) / 40 - 1 + .01 | 0}`);
    }
    q[h] = null;
  }
  return { g: null, cells, n };
}
export function run(L, plan, tune, log) {
  let g = newGame(L, tune); for (let i = 0; i < 10; i++) step(g, {}, dt);
  for (const c of plan.trim().split(/\s+/)) {
    if (g.won) break; let m;
    if ((m = c.match(/^w(\d+)$/))) { for (let i = 0; i < +m[1]; i++) step(g, {}, dt); continue; }
    const who = NAME[c[0]], b0 = g[who];
    if ((m = c.match(/^.([<>])([\d.]+)$/))) {
      const d = m[1] === '>' ? 1 : -1, t = (+m[2] + .5) * 40; let k = 0;
      while ((b0.x + b0.w / 2 - t) * d < 0 && k++ < 1500) step(g, { [who]: { x: d } }, dt);
      for (let i = 0; i < 10; i++) step(g, {}, dt); if (k >= 1500 || b0.dead) return { ok: false, at: c, g };
    } else {
      const to = c.slice(2) === 'home' ? null : c.slice(2).split(',').map(Number);
      const goal = s => { const b = s[who]; return s.won || (to ? b.ground && Math.abs(b.x + b.w / 2 - (to[0] + .5) * 40) < 13 && Math.abs(b.y + b.h - (to[1] + 1) * 40) < 20 : b.home); };
      const t = Date.now(), r = reach(g, who, goal); if (log) console.log('  ', c.padEnd(9), r.g ? 'ok' : 'STUCK', r.n || 0, Date.now() - t + 'ms');
      if (!r.g) return { ok: false, at: c, g, cells: r.cells }; g = r.g;
    }
  }
  return { ok: g.won, at: 'end', g };
}
export function map(L, g, cells) {
  const G = L.grid.map(r => [...r]); for (const k of cells || []) { const [x, y] = k.split(',').map(Number); if (G[y]?.[x] === '.' || G[y]?.[x] === 'u') G[y][x] = '+'; }
  L.doors.forEach((d, i) => { for (let y = d.y1; y <= d.y2; y++) G[y][d.x] = g.doors[i].open ? ':' : '|'; }); L.pads.forEach(p => { G[p.y][p.x] = p.g; });
  for (const a of g.acorns) G[(a.y + 20) / 40 | 0][(a.x + 18) / 40 | 0] = 'O';
  for (const w of WHO) { const b = g[w]; G[Math.min(17, (b.y + b.h - 5) / 40 | 0)][(b.x + b.w / 2) / 40 | 0] = w[0].toUpperCase(); } return G.map(r => r.join('')).join('\n') + '\nlifts ' + g.lifts.map(l => l.u.toFixed(2)).join();
}
const HOME = ' n@home b@home m@home h@home';
export const PLANS = [
  HOME,
  'n@12,16 b@20,16 n@24,16 m@26,16 h@28,16' + HOME,
  'm@15,16' + HOME,
  'h@21,16' + HOME,
  'n@4,7' + HOME,
  'b@12,16 n@17,12' + HOME,
  'b@9,11' + HOME,
  'n@18,11 b@8,11 n@6,11 m@6,11 h@6,11 b@home' + HOME,
  'n@15,16 b>9.8 b@15,16 m@15,16 h@15,16 b@18,16 n@25,16 b@27,16 m@27,16 h@27,16' + HOME,
  'b@13,16 n@8,16 b@20,10 n@13,16 w200 b@18,10 n@20,10 b@20,10 m@13,16 w200 b@18,10 m@20,10 b@20,10 h@13,16 w200 b@18,10 h@20,10 b@20,10 n@28,10 b@22,10 n@25,4 b@28,10 w200 n@24,4 b@22,4 n@22,4 m@28,10 w200 n@24,4 m@22,4 n@22,4 h@28,10 w200 n@24,4 h@22,4' + HOME,
  'b>14 b@13,8' + HOME,
  'm@12,11 n@14,16 b@14,16 h@14,16 m@18,11 n@20,16 b@20,16 h@20,16 m@24,11 h@home b@home n@home' + HOME,
  'b@6,16 n@11,11 m@10,11 b@14,16 h@13,16 n@21,11 m@20,11 b@19,16 h@19,16' + HOME,
  'b@11,16 n@16,12 b@20,16 m@20,16 h@20,16 n@26,13 b@23,16 m@26,13 h@26,13 n@23,16 b@26,13 n@26,13 n@15,9 b@9,9 n@7,9 m@5,9 h@3,9 b@home' + HOME,
  'b@13,16 n@18,6 b@4,16 m@4,16 h@4,16 n@16,6' + HOME,
  'b>13.4 n@7,16 w200 b>20.9 n@23,10 b@18,10 w10 b@20,10 m@14,16 h@15,16 w200 b@18,10 m@20,10 h@20,10' + HOME,
  'b@6,16 m@28,16 b@28,16 n@28,16 h@28,16 n@17,10 b@home m@home h@home' + HOME,
  'b@6,16 n@14,10 b@3,16 m@3,16 h@3,16 n@11,10 w200 b@14,10 m@14,10 h@14,10 b@19,10 b>23.9 n@21,4 b@24,4 b@15,4 n@14,4 m@24,4 m@14,4 h@24,4 h@14,4' + HOME,
  'm@8,16 h@18,16 n@26,8 b@25,16' + HOME,
  'b@5,16 n@11,16 b@12,16 m@16,16 h@26,16 n@22,11 b@18,11 m@18,11 h@18,11 n@16,11 b@9,11 n@7,11 m@7,11 h@7,11' + HOME
];
if (process.argv[1].endsWith('route.js')) {
  const only = process.argv[2]?.split(',').map(Number);
  LEVELS.forEach((L, i) => {
    if (only && !only.includes(i + 1)) return; const t = Date.now();
    const r = run(L, PLANS[i], { jump: .96, speed: .94 }, !!only);
    console.log(i + 1, L.name, r.ok ? 'OK' : '*** stopped at ' + r.at, ((Date.now() - t) / 1000).toFixed(1) + 's'); if (!r.ok) console.log(map(L, r.g, r.cells));
  });
}
