// Levels, drawn with a few helpers on a 32 x 18 grid. Column 0 is left, row 0 is the top.
// Pools and brambles to jump need at least four free rows above them (a test checks).
(function (root) {
  function level(tier, name, hint, draw) {
    const grid = Array.from({ length: 18 }, () => Array(32).fill('.'));
    const L = { tier, name, hint, pads: [], doors: [], lifts: [], acorns: [], flies: [], start: {}, exit: {} };
    const box = (x1, y1, x2, y2, c = '#') => { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) grid[y][x] = c; };
    const four = a => ({ newt: a[0], beetle: a[1], mouse: a[2], hedgehog: a[3] });
    box(0, 0, 31, 0); box(0, 17, 31, 17); box(0, 0, 0, 17); box(31, 0, 31, 17);
    draw({
      box, floor: (y, x1, x2) => box(x1, y, x2, y), wall: (x, y1, y2) => box(x, y1, x, y2), hole: (x, y) => box(x, y, x, y, 'm'),
      water: (y, x1, x2) => box(x1, y, x2, y, '~'), sap: (y, x1, x2) => box(x1, y, x2, y, '%'), thorns: (y, x1, x2) => box(x1, y, x2, y, '^'),
      draught: (x1, y1, x2, y2) => box(x1, y1, x2, y2, 'u'),
      pad: (x, y, g, o = {}) => L.pads.push({ x, y, g, ...o }), door: (x, y1, y2, g) => L.doors.push({ x, y1, y2, g }),
      lift: (x, y, w, g, dx, dy, cycle) => L.lifts.push({ x, y, w, g, dx, dy, cycle }), acorn: (x, y) => L.acorns.push([x, y]),
      flies: (...f) => L.flies.push(...f),
      // four places each: newt, beetle, mouse, hedgehog
      start: (...p) => { L.start = four(p); }, exit: (y, ...x) => { L.exit = four(x.map(v => [v, y])); }
    });
    L.grid = grid.map(r => r.join(''));
    return L;
  }
  const heavy = { heavy: true }, latch = { latch: true }, heavyLatch = { heavy: true, latch: true };
  const row = (y, ...x) => x.map(v => [v, y]);

  root.LEVELS = [
    // ---------- easy ----------
    level('Easy', 'Hello', 'Walk through your own colour. Jump over the rest.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.water(17, 8, 9); d.sap(17, 14, 15); d.thorns(17, 20, 21);
      d.exit(16, 24, 26, 28, 30); d.flies([11, 15], [17, 15], [22, 14]);
    }),
    level('Easy', 'After you', 'Someone holds the switch while the others go through.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.thorns(17, 7, 8); d.wall(16, 1, 12); d.door(16, 13, 16, 1);
      d.pad(12, 16, 1); d.pad(20, 16, 1); d.exit(16, 24, 26, 28, 30); d.flies([7, 14], [14, 15], [22, 15]);
    }),
    level('Easy', 'Mouse first', 'Only Mouse fits through the little hole.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.wall(11, 1, 12); d.door(11, 13, 15, 1); d.hole(11, 16); d.pad(15, 16, 1, latch);
      d.water(17, 19, 20); d.exit(16, 24, 26, 28, 30); d.flies([6, 15], [13, 15], [19, 14]);
    }),
    level('Easy', 'Hedgehog\'s path', 'Hedgehog can walk on brambles and send the leaf for you.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.thorns(17, 10, 18); d.pad(21, 16, 1, latch); d.lift(7, 15, 3, 1, 9, 0, true);
      d.exit(16, 24, 26, 28, 30); d.flies([14, 16], [14, 12], [22, 15]);
    }),
    level('Easy', 'Warm air', 'Newt floats up where the air rises.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.draught(10, 5, 11, 16); d.floor(8, 1, 9); d.pad(4, 7, 1, latch);
      d.wall(17, 1, 12); d.door(17, 13, 16, 1); d.sap(17, 20, 21); d.exit(16, 24, 26, 28, 30); d.flies([10, 11], [7, 7], [22, 15]);
    }),
    level('Easy', 'Hop on', 'Stand on a friend\'s head, then jump.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.box(14, 13, 30, 16); d.pad(17, 12, 1, latch); d.lift(10, 17, 3, 1, 0, -4, true);
      d.exit(12, 22, 24, 26, 28); d.flies([8, 14], [14, 11], [20, 10]);
    }),
    level('Easy', 'Upstairs', 'Climb to the top. Beetle opens the last door.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.water(17, 9, 10); d.sap(17, 16, 17); d.floor(15, 27, 30); d.floor(13, 24, 26); d.floor(12, 1, 22);
      d.thorns(12, 16, 17); d.pad(9, 11, 1, heavyLatch); d.floor(10, 1, 3); d.floor(8, 5, 7); d.floor(7, 9, 30); d.door(15, 1, 6, 1);
      d.exit(6, 20, 23, 26, 29); d.flies([13, 14], [16, 9], [18, 5]);
    }),
    // ---------- medium ----------
    level('Medium', 'Roots', 'Every door needs a friend on each side.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.water(17, 7, 8); d.sap(17, 12, 13); d.thorns(17, 17, 18);
      d.floor(15, 27, 30); d.floor(13, 24, 26); d.floor(12, 1, 22); d.pad(18, 11, 1); d.pad(8, 11, 1); d.door(13, 8, 11, 1);
      d.floor(10, 1, 3); d.floor(8, 5, 6); d.floor(7, 8, 30); d.water(7, 13, 14); d.sap(7, 18, 19); d.exit(6, 23, 25, 27, 29);
      d.flies([10, 15], [29, 12], [16, 5]);
    }),
    level('Medium', 'Push', 'Beetle pushes acorns. The dark-rimmed switch needs a heavy foot.', d => {
      d.start([4, 16], [1, 16], [3, 16], [2, 16]); d.acorn(7, 16); d.box(12, 14, 13, 16); d.floor(9, 1, 25);
      d.pad(18, 16, 1, heavy); d.door(22, 10, 16, 1); d.pad(25, 16, 1); d.lift(27, 17, 3, 0, 0, -8);
      d.sap(9, 19, 20); d.water(9, 13, 14); d.exit(8, 9, 7, 5, 3); d.flies([12, 12], [24, 15], [16, 6]);
    }),
    level('Medium', 'Going up', 'Hold the switch for the lift. Then somebody has to fetch you.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.pad(8, 16, 1); d.lift(12, 17, 3, 1, 0, -6); d.floor(11, 15, 26); d.thorns(17, 18, 30);
      d.pad(18, 10, 1); d.pad(22, 10, 2); d.lift(27, 11, 3, 2, 0, -6); d.floor(5, 2, 26); d.pad(24, 4, 2);
      d.water(5, 18, 19); d.sap(5, 13, 14); d.exit(4, 9, 7, 5, 3); d.flies([20, 8], [30, 16], [16, 2]);
    }),
    level('Medium', 'Let it drop', 'A falling acorn can hold a switch for you.', d => {
      d.start([4, 8], [1, 8], [3, 8], [2, 8]); d.floor(9, 1, 14); d.acorn(8, 8); d.pad(15, 16, 1, heavy); d.water(17, 9, 10);
      d.box(20, 1, 20, 9); d.door(20, 10, 16, 1); d.sap(17, 23, 24); d.lift(28, 17, 3, 0, 0, -8); d.floor(9, 21, 27);
      d.exit(8, 21, 23, 25, 27); d.flies([4, 15], [23, 14], [29, 5]);
    }),
    level('Medium', 'Mouse run', 'Mouse takes the top road and opens the doors below.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.floor(15, 1, 2); d.floor(13, 4, 5); d.floor(12, 7, 26);
      for (const x of [9, 15, 21]) { d.wall(x, 1, 10); d.hole(x, 11); }
      d.pad(12, 11, 1); d.pad(18, 11, 2); d.pad(24, 11, 3); d.door(10, 13, 16, 1); d.door(16, 13, 16, 2); d.door(22, 13, 16, 3);
      d.thorns(17, 12, 13); d.water(17, 18, 19); d.exit(16, 24, 26, 28, 30); d.flies([8, 15], [18, 14], [28, 11]);
    }),
    level('Medium', 'Two roads', 'Split up. Each road opens the other.', d => {
      d.start([1, 11], [1, 16], [2, 11], [2, 16]); d.floor(12, 1, 24); d.floor(6, 1, 24);
      d.pad(6, 16, 1); d.door(8, 7, 11, 1); d.pad(11, 11, 2); d.door(9, 13, 16, 2); d.pad(14, 16, 3); d.door(14, 7, 11, 3); d.pad(21, 11, 4); d.door(17, 13, 16, 4);
      d.water(12, 4, 5); d.sap(12, 17, 18); d.thorns(17, 11, 12); d.water(17, 20, 21); d.exit(16, 24, 26, 28, 30); d.flies([17, 9], [12, 14], [28, 13]);
    }),
    // ---------- hard ----------
    level('Hard', 'Shoulders', 'High ledges, short legs. Who should go last?', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.box(12, 13, 18, 14); d.door(12, 15, 16, 1); d.pad(16, 12, 1, latch);
      d.box(24, 14, 30, 16); d.floor(12, 21, 22); d.floor(10, 1, 18); d.floor(5, 1, 18);
      d.pad(15, 9, 2); d.pad(9, 9, 2); d.door(12, 6, 9, 2); d.exit(9, 7, 5, 3, 1); d.flies([15, 15], [28, 11], [13, 7]);
    }),
    level('Hard', 'The chimney', 'Newt goes up alone and sends the lift for everyone.', d => {
      d.start([1, 16], [9, 16], [2, 16], [8, 16]); d.pad(13, 16, 1, heavy); d.door(19, 8, 16, 1); d.thorns(17, 15, 16);
      d.floor(7, 7, 25); d.draught(27, 5, 29, 16); d.pad(18, 6, 2); d.lift(3, 7, 3, 2, 0, 10); d.floor(7, 1, 2);
      d.sap(7, 21, 22); d.exit(6, 8, 10, 12, 14); d.flies([28, 10], [28, 3], [2, 4]);
    }),
    level('Hard', 'Special delivery', 'Take an acorn up the lift. It has work to do.', d => {
      d.start([1, 16], [4, 16], [2, 16], [3, 16]); d.pad(7, 16, 1); d.acorn(10, 16); d.lift(13, 17, 4, 1, 0, -6);
      d.floor(11, 17, 24); d.pad(22, 10, 2, heavy); d.door(20, 12, 16, 2); d.draught(26, 9, 28, 16); d.pad(18, 10, 1);
      d.floor(9, 19, 20); d.floor(7, 16, 17); d.floor(5, 1, 14); d.water(5, 10, 10); d.sap(5, 12, 12);
      d.exit(4, 8, 6, 4, 2); d.flies([27, 7], [18, 13], [12, 2]);
    }),
    level('Hard', 'Drifting', 'Ride the leaves. One wall needs a friend to stand on.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.pad(6, 16, 1); d.thorns(17, 9, 23); d.lift(8, 15, 3, 0, 4, 0); d.lift(21, 14, 3, 0, -4, 0);
      d.floor(11, 1, 26); d.door(26, 12, 16, 1); d.pad(28, 16, 1); d.floor(15, 30, 30); d.floor(13, 27, 28);
      d.box(16, 8, 16, 10); d.sap(11, 21, 22); d.water(11, 11, 12); d.exit(10, 8, 6, 4, 2); d.flies([15, 13], [30, 12], [16, 5]);
    }),
    level('Hard', 'The old crown', 'Take it one floor at a time.', d => {
      d.start([2, 16], [6, 16], [3, 16], [1, 16]); d.pad(6, 16, 1, heavy); d.door(9, 12, 16, 1); d.floor(11, 5, 15); d.sap(17, 12, 13);
      d.draught(16, 8, 17, 16); d.pad(11, 10, 2); d.lift(2, 17, 3, 2, 0, -6); d.box(18, 11, 27, 11); d.thorns(17, 18, 30);
      d.acorn(20, 10); d.pad(25, 10, 3, heavy); d.lift(28, 11, 3, 3, 0, -6, true);
      d.floor(5, 1, 27); d.pad(21, 4, 4); d.pad(15, 4, 4); d.door(18, 1, 4, 4); d.thorns(5, 11, 12);
      d.exit(4, 8, 6, 4, 2); d.flies([16, 7], [23, 7], [11, 2]);
    }),
    level('Expert', 'Four keys', 'Mouse, then Hedgehog, then Newt, then Beetle.', d => {
      d.start(...row(16, 1, 2, 3, 4)); d.wall(6, 1, 12); d.door(6, 13, 15, 1); d.hole(6, 16); d.pad(8, 16, 1, latch);
      d.thorns(17, 11, 16); d.pad(18, 16, 2, latch); d.lift(8, 15, 3, 2, 8, 0, true);
      d.draught(20, 6, 21, 16); d.floor(9, 22, 27); d.floor(9, 7, 19); d.pad(26, 8, 3, latch); d.door(23, 10, 16, 3);
      d.pad(25, 16, 4, heavyLatch); d.lift(28, 17, 3, 4, 0, -8, true); d.exit(8, 14, 12, 10, 8);
      d.flies([13, 16], [20, 5], [29, 5]);
    }),
    level('Expert', 'Top of the oak', 'Everything you know, all the way up. Good luck!', d => {
      d.start(...row(16, 1, 5, 2, 3)); d.pad(5, 16, 1, heavy); d.door(8, 13, 16, 1); d.pad(11, 16, 1);
      d.door(14, 13, 15, 2); d.hole(14, 16); d.pad(16, 16, 2, latch);
      d.thorns(17, 19, 24); d.pad(26, 16, 3, latch); d.lift(16, 15, 3, 3, 8, 0, true); d.lift(28, 17, 3, 0, 0, -5); d.floor(12, 1, 27);
      d.wall(21, 9, 11); d.pad(16, 11, 4); d.pad(9, 11, 4); d.door(12, 8, 11, 4); d.floor(10, 1, 3); d.floor(8, 5, 6); d.floor(7, 8, 20);
      d.water(7, 11, 12); d.exit(6, 14, 16, 18, 20); d.flies([21, 15], [21, 7], [29, 9]);
    })
  ];
})(globalThis);
