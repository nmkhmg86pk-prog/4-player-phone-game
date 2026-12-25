// All the pictures, drawn in code. World units: 40 per tile.
{
  const T = 40, TAU = Math.PI * 2;
  const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const GROUP = [null, '#a6e34d', '#c3a6ff', '#6f9dff', '#ffe04a'] // switches; the four characters keep teal, amber, white and magenta to themselves
  const DOOR = { newt: ['#0f5f6b', '#2fb9c4', '#0a3b45'], beetle: ['#8a4506', '#f59a1b', '#4d2404'], mouse: ['#77697f', '#f1eaf2', '#4a3f52'], hedgehog: ['#7d1f55', '#f0569b', '#48112f'] };
  const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const oval = (c, x, y, rx, ry, f, a = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
  const line = (c, w, col, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const round = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

  // hollow trunk with a knothole letting the sunset in
  function heart(c, W, H, seed, at) {
    const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#2c1427'); g.addColorStop(.5, '#5b2f4b'); g.addColorStop(1, '#2c1427');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const R = rng(seed * 77 + 5), hx = W * (at ? at[0] : .3 + R() * .4), hy = H * (at ? at[1] : .3 + R() * .2), hr = H * .2;
    for (let i = 0; i < 46; i++) { // grain bends round the knot
      const x = i / 45 * W; c.strokeStyle = i % 3 ? 'rgba(30,10,28,.28)' : 'rgba(255,190,150,.09)'; c.lineWidth = 3 + R() * 7; c.beginPath();
      for (let y = -10; y <= H + 10; y += 24) { const dx = x - hx, dy = (y - hy) / 1.5, p = Math.exp(-(dx * dx + dy * dy) / (hr * hr * 3)) * hr * .9; const X = x + Math.sign(dx || 1) * p + Math.sin(y / 90 + i) * 4; y < 0 ? c.moveTo(X, y) : c.lineTo(X, y); } c.stroke();
    }
    oval(c, hx, hy, hr * .92, hr * 1.16, '#24101f'); oval(c, hx, hy, hr * .84, hr * 1.06, '#7a3f4e');
    c.save(); c.beginPath(); c.ellipse(hx, hy, hr * .72, hr * .94, 0, 0, TAU); c.clip();
    const s = c.createLinearGradient(0, hy - hr, 0, hy + hr); s.addColorStop(0, '#f08a6b'); s.addColorStop(.6, '#ffc46b'); s.addColorStop(1, '#ffe3a1'); c.fillStyle = s; c.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
    dot(c, hx + hr * .2, hy + hr * .25, hr * .24, '#fff3cf');
    for (let i = 0; i < 5; i++) { oval(c, hx - hr + i * hr * .5, hy + hr * (.95 + R() * .1), hr * .42, hr * .3, '#a14f55'); }
    c.restore();
    const l = c.createLinearGradient(hx, hy, hx + W * .16, H); l.addColorStop(0, 'rgba(255,205,130,.2)'); l.addColorStop(1, 'rgba(255,205,130,0)');
    c.fillStyle = l; c.beginPath(); c.moveTo(hx - hr * .6, hy); c.lineTo(hx + hr * .6, hy); c.lineTo(hx + W * .3, H); c.lineTo(hx - W * .02, H); c.fill();
  }

  // floors, walls and brambles: everything that never moves
  function level(c, L, n) {
    heart(c, 1280, 720, n + 1);
    const at = (x, y) => y < 0 || x < 0 || x > 31 || y > 17 ? '#' : L.grid[y][x], R = rng(n * 31 + 9);
    const isWood = (x, y) => '#~%^m'.includes(at(x, y));
    for (let y = 0; y < 18; y++) for (let x = 0; x < 32; x++) if (isWood(x, y)) {
      const X = x * T, Y = y * T, edge = x === 0 || x === 31 || y === 0, r = [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]].map(([a, b]) => !isWood(x + a, y) && !isWood(x, y + b) ? 12 : 0);
      round(c, X - .5, Y - .5, T + 1, T + 1, r, edge ? '#3d1d30' : '#c98a55');
      if (!edge) {
        c.fillStyle = '#b67747'; c.fillRect(X + (r[3] ? 8 : -.5), Y + 28, T + 1 - (r[3] ? 8 : 0) - (r[2] ? 8 : 0), 5);
        if (!isWood(x, y + 1)) { c.fillStyle = '#8d5638'; c.fillRect(X + (r[3] ? 9 : 0), Y + 35, T - (r[3] ? 9 : 0) - (r[2] ? 9 : 0), 5); }
        if (R() > .72) { c.strokeStyle = '#a86a41'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(X + 20, Y + 19, 9, 5, 0, 0, TAU); c.stroke(); oval(c, X + 20, Y + 19, 3, 2, '#a86a41'); }
      }
    }
    for (let y = 1; y < 18; y++) for (let x = 1; x < 31; x++) {
      const X = x * T, Y = y * T, k = at(x, y);
      if (k === '#' && !isWood(x, y - 1)) { // moss
        c.fillStyle = '#7f9c2f'; c.beginPath(); c.roundRect(X - 1, Y - 3, T + 2, 11, 5); c.fill(); c.fillStyle = '#a9c243'; c.fillRect(X, Y - 3, T, 4);
        for (let i = 0; i < 3; i++) dot(c, X + 6 + i * 13 + R() * 4, Y + 8, 4 + R() * 3, '#7f9c2f');
      }
      if (k === 'm') { c.fillStyle = '#f1eaf2'; c.beginPath(); c.arc(X + 20, Y + 22, 17, Math.PI, 0); c.lineTo(X + 37, Y + 41); c.lineTo(X + 3, Y + 41); c.fill(); c.fillStyle = '#24101f'; c.fillRect(X - 1, Y + 14, T + 2, 27); c.beginPath(); c.arc(X + 20, Y + 22, 13, Math.PI, 0); c.fill(); c.fillStyle = '#f1eaf2'; c.fillRect(X, Y + 11, 5, 30); c.fillRect(X + 35, Y + 11, 5, 30); }
      if (k === '^') { round(c, X, Y - 2, T, 14, 0, '#4a1a3f'); for (let i = 0; i < 4; i++) { const u = X + 5 + i * 10, h = 15 + (i * 7 + x * 5) % 9; c.fillStyle = i % 2 ? '#d8447e' : '#8d2a63'; c.beginPath(); c.moveTo(u - 7, Y + 2); c.lineTo(u + (i % 2 ? 4 : -4), Y - h); c.lineTo(u + 7, Y + 2); c.fill(); } }
      if (k === '~' || k === '%') round(c, X, Y - 2, T, 28, at(x - 1, y) !== k ? [0, 0, at(x + 1, y) !== k ? 12 : 0, 12] : at(x + 1, y) !== k ? [0, 0, 12, 0] : 0, k === '~' ? '#1d93b5' : '#d97a0c');
    }
    for (const who in DOOR) { // each has a front door in their own colour
      const [x, y] = L.exit[who], X = x * T + 20, Y = (y + 1) * T - 3, a = DOOR[who];
      const arch = (w, h, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(X - w, Y); c.lineTo(X - w, Y - h + w); c.arc(X, Y - h + w, w, Math.PI, 0); c.lineTo(X + w, Y); c.fill(); };
      arch(27, 66, a[0]); arch(22, 60, a[1]); arch(16, 53, a[2]);
      if (who === 'newt') { c.fillStyle = a[1]; c.beginPath(); c.moveTo(X, Y - 42); c.quadraticCurveTo(X + 12, Y - 24, X, Y - 21); c.quadraticCurveTo(X - 12, Y - 24, X, Y - 42); c.fill(); }
      else if (who === 'mouse') { dot(c, X - 7, Y - 37, 6, a[1]); dot(c, X + 7, Y - 37, 6, a[1]); oval(c, X, Y - 29, 9, 8, a[1]); }
      else if (who === 'hedgehog') { c.fillStyle = a[1]; c.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 6 : 12; c.lineTo(X + Math.cos(i * TAU / 16) * r, Y - 31 + Math.sin(i * TAU / 16) * r); } c.fill(); }
      else { c.fillStyle = a[1]; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(X + Math.cos(i * TAU / 6) * 10, Y - 31 + Math.sin(i * TAU / 6) * 10); c.fill(); }
    }
  }

  function newt(c, m) { // m: walk phase, air, vy, blink
    const s = Math.sin(m.walk) * (m.air ? 0 : 1), sw = m.air ? .3 : Math.sin(m.t * 4) * .15;
    c.save(); c.translate(-8, -8); c.rotate(-.3 + sw); c.fillStyle = '#1c93a3'; c.beginPath(); c.moveTo(4, -7); c.quadraticCurveTo(-18, -6, -27, -16); c.quadraticCurveTo(-18, 6, 4, 6); c.fill(); c.restore();
    line(c, 7, '#1c93a3', [-5, -8], [-5 - s * 6, -1 - Math.max(0, -s) * 3]); line(c, 7, '#1c93a3', [5, -8], [5 + s * 6, -1 - Math.max(0, s) * 3]);
    oval(c, 0, -14, 11, 12, '#2fb9c4'); oval(c, 4, -12, 6, 9, '#c8f3e6');
    for (const [a, l] of [[-2.6, 13], [-2.2, 15], [-1.75, 12]]) { const x = -4 + Math.cos(a) * 12, y = -28 + Math.sin(a) * 9; line(c, 5, '#ff7d6b', [x, y], [x + Math.cos(a + sw) * l * .8, y + Math.sin(a + sw) * l * .8]); }
    oval(c, 2, -28, 16, 12, '#2fb9c4'); oval(c, 8, -23, 9, 5, '#c8f3e6');
    face(c, 3, 12, -31, m); line(c, 2, '#0a3b45', [7, -23], [10, -21.5], [14, -23]);
    line(c, 5, '#1c93a3', [1, -17], [7 + s * 4, m.air ? -24 : -11]);
  }
  function face(c, x1, x2, y, m) { for (const x of [x1, x2]) { if (m.blink) line(c, 2.5, '#2a1224', [x - 3, y], [x + 3, y]); else { dot(c, x, y, 5.2, '#fff'); dot(c, x + 1.6, y + .5, 2.9, '#2a1224'); } } }
  function beetle(c, m) {
    const s = Math.sin(m.walk) * (m.air ? 0 : 1);
    for (const [x, k] of [[-10, 1], [-1, -1], [8, 1]]) line(c, 5, '#4d2404', [x, -9], [x + s * k * 5, -1 - Math.max(0, s * k) * 3]);
    oval(c, 11, -20, 12, 13, '#6b3208');
    line(c, 4, '#4d2404', [12, -31], [16, -40], [22, -42]); line(c, 4, '#4d2404', [7, -31], [7, -41], [12, -45]);
    oval(c, -3, -21, 18, 18, '#c96f08'); oval(c, -4, -23, 16.5, 15.5, '#f59a1b');
    oval(c, -9, -30, 6, 3.5, '#ffd58a', -.5); line(c, 2.5, '#a85a06', [-4, -38], [-1, -22], [-4, -8]);
    dot(c, -12, -19, 3, '#c96f08'); dot(c, 5, -25, 3, '#c96f08');
    face(c, 11, 19, -23, m); line(c, 2, '#fff1d6', [14, -14], [17, -13], [20, -15]);
    if (m.push) line(c, 5, '#4d2404', [10, -12], [20, -14]);
  }
  function mouse(c, m) {
    const s = Math.sin(m.walk) * (m.air ? 0 : 1), w = Math.sin(m.t * 3) * 3;
    c.strokeStyle = '#f2a7b5'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(-22, -3, -23, -16 + w); c.quadraticCurveTo(-24, -22 + w, -18, -22 + w); c.stroke();
    for (const [x, k] of [[-6, 1], [5, -1]]) line(c, 5, '#c9bccd', [x, -5], [x + s * k * 5, -1 - Math.max(0, s * k) * 3]);
    oval(c, -2, -10, 12, 9.5, '#e4dae6'); oval(c, 0, -7, 8, 5.5, '#fff');
    for (const x of [-2, 9]) { dot(c, x, -26, 7.5, '#e4dae6'); dot(c, x, -26, 4.6, '#f2a7b5'); }
    oval(c, 5, -17, 11, 9, '#f1eaf2'); dot(c, 16, -15, 2.8, '#e8708a'); face(c, 3, 11, -19, m);
    line(c, 1.5, '#a596a9', [10, -13], [18, -11]); line(c, 1.5, '#a596a9', [10, -12], [17, -8]);
  }
  function hedgehog(c, m) {
    const s = Math.sin(m.walk) * (m.air ? 0 : 1);
    for (const [x, k] of [[-8, 1], [0, -1], [9, 1]]) line(c, 6, '#8f4a3a', [x, -7], [x + s * k * 5, -1 - Math.max(0, s * k) * 3]);
    c.fillStyle = '#a32a6d'; c.beginPath(); for (let i = 0; i <= 18; i++) { const a = Math.PI * (.93 + i / 18 * .92), r = i % 2 ? 17 : 25; c.lineTo(-3 + Math.cos(a) * r, -13 + Math.sin(a) * r * .92); } c.lineTo(8, -4); c.lineTo(-16, -4); c.fill();
    c.fillStyle = '#f0569b'; c.beginPath(); for (let i = 0; i <= 14; i++) { const a = Math.PI * (.98 + i / 14 * .8), r = i % 2 ? 11 : 18; c.lineTo(-3 + Math.cos(a) * r, -11 + Math.sin(a) * r * .92); } c.lineTo(4, -5); c.lineTo(-14, -5); c.fill();
    oval(c, 9, -13, 11, 10, '#ffd9b8'); oval(c, 17, -11, 6, 4.5, '#ffd9b8'); dot(c, 22, -12, 3, '#2a1224'); oval(c, 1, -6, 11, 5, '#ffd9b8');
    face(c, 7, 14, -16, m); line(c, 2, '#8f4a3a', [13, -7], [16, -6], [19, -8]);
  }
  function badge(c, x, y, n, f, a) { c.globalAlpha = a; c.fillStyle = f; c.beginPath(); c.moveTo(x - 7, y - 9); c.lineTo(x + 7, y - 9); c.lineTo(x, y + 1); c.fill(); dot(c, x, y - 18, 13, f); c.fillStyle = '#2a1224'; c.font = '800 18px Grandstander,"Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, y - 17); c.globalAlpha = 1; }
  function acorn(c, x, y) {
    c.save(); c.translate(x, y); c.fillStyle = '#b8672c'; c.beginPath(); c.moveTo(-15, -22); c.quadraticCurveTo(-15, 0, 0, 0); c.quadraticCurveTo(15, 0, 15, -22); c.fill();
    oval(c, -6, -12, 3, 7, '#db9150', .3); c.fillStyle = '#70452c'; c.beginPath(); c.roundRect(-18, -34, 36, 14, [12, 12, 5, 5]); c.fill();
    c.fillStyle = '#8f5d3c'; for (let i = 0; i < 4; i++) dot(c, -11 + i * 7.4, -27, 2.6, '#8f5d3c'); line(c, 5, '#70452c', [0, -33], [2, -37]); c.restore();
  }
  function pad(c, p, down) {
    const x = p.x * T + 20, y = (p.y + 1) * T - 3, f = GROUP[p.g], h = down ? 5 : 13;
    round(c, x - 20, y - 4, 40, 7, 3, '#4a2338');
    if (p.heavy) { round(c, x - 18, y - h - 3, 36, h + 2, 4, '#2a1224'); round(c, x - 14, y - h - 1, 28, h - 2, 3, f); }
    else { c.fillStyle = f; c.beginPath(); c.roundRect(x - 17, y - h, 34, h, [10, 10, 2, 2]); c.fill(); }
    if (!down) for (let i = 0; i < p.g; i++) dot(c, x + (i - (p.g - 1) / 2) * 7, y - 6, 2.2, '#2a1224');
  }
  function door(c, d, o) { // o: 0 shut .. 1 open
    const x = d.x * T, y = d.y1 * T, h = (d.y2 - d.y1 + 1) * T, len = h * (1 - o) + 8 * o, f = GROUP[d.g];
    round(c, x + 5, y - 2, 30, len, 5, '#4a2338');
    for (const u of [11, 20, 29]) line(c, 5, f, [x + u, y + 3], [x + u, y + len - 7]);
    if (o < .5) { const m = y + len / 2; round(c, x + 3, m - 12, 34, 24, 8, f); for (let i = 0; i < d.g; i++) dot(c, x + 20 + (i - (d.g - 1) / 2) * 8, m, 3, '#2a1224'); }
  }
  function lift(c, l, s) {
    const x = s.x, y = s.y, w = l.w * T, f = l.g ? GROUP[l.g] : '#a9c243';
    if (l.dy) { c.globalAlpha = .4; const a = Math.min(l.y, l.y + l.dy) * T, b = Math.max(l.y, l.y + l.dy) * T; for (const u of [12, w - 12]) line(c, 3, '#24101f', [l.x * T + u, a - 26], [l.x * T + u, b]); c.globalAlpha = 1; }
    round(c, x, y, w, 15, 7, '#4a2338'); round(c, x + 2, y, w - 4, 9, 5, f);
    for (let i = 0; i < l.g; i++) dot(c, x + w / 2 + (i - (l.g - 1) / 2) * 9, y + 5, 2.4, '#2a1224');
  }
  function liquid(c, L, t) { // drawn over the feet
    for (let y = 1; y < 18; y++) for (let x = 1; x < 31; x++) { const k = L.grid[y][x]; if (k !== '~' && k !== '%') continue;
      const X = x * T, Y = y * T, w = k === '~', sp = w ? 3 : 1.1, amp = w ? 2.4 : 1.6;
      c.fillStyle = w ? 'rgba(64,196,226,.82)' : 'rgba(255,164,38,.86)'; c.beginPath(); c.moveTo(X, Y + 8);
      for (let u = 0; u <= 40; u += 8) c.lineTo(X + u, Y - 9 + Math.sin((X + u) / 15 + t * sp) * amp); c.lineTo(X + 40, Y + 8); c.fill();
      if (w) line(c, 2.5, 'rgba(235,255,255,.8)', [X + 8, Y - 2], [X + 20, Y - 2]); else { const b = (t * .4 + x * .37) % 1; dot(c, X + 14 + (x * 7) % 14, Y + 4 - b * 10, 3 * (1 - b) + 1, '#ffe0a0'); }
    }
  }
  function draught(c, L, t) {
    for (let x = 1; x < 31; x++) { let a = -1, b = -1; for (let y = 1; y < 18; y++) if (L.grid[y][x] === 'u') { if (a < 0) a = y; b = y; } if (a < 0) continue;
      const H = (b - a + 1) * T; c.fillStyle = 'rgba(255,241,214,.09)'; c.fillRect(x * T, a * T, T, H);
      for (let i = 0; i < 4; i++) { const u = ((t * .28 + i / 4 + x * .13) % 1), y = (b + 1) * T - u * H; c.globalAlpha = Math.sin(u * Math.PI) * .75; const X = x * T + 20 + Math.sin(u * 9 + x) * 8; line(c, 3.5, '#fff1d6', [X - 7, y + 7], [X, y], [X + 7, y + 7]); c.globalAlpha = 1; } }
  }
  const fly = (c, x, y, t) => { const X = x * T + 20 + Math.sin(t * 1.3 + x) * 4, Y = y * T + 20 + Math.sin(t * 2 + y) * 5; dot(c, X, Y, 17, 'rgba(255,230,120,.16)'); dot(c, X, Y, 10, 'rgba(255,230,120,.35)'); oval(c, X - 5, Y - 5, 5, 3, 'rgba(255,255,255,.8)', .7); oval(c, X + 5, Y - 5, 5, 3, 'rgba(255,255,255,.8)', -.7); dot(c, X, Y, 4.6, '#fff6b8'); };
  window.ART = { DOOR, mouse, hedgehog, badge, heart, level, newt, beetle, acorn, pad, door, lift, liquid, draught, fly, dot, round, oval, rng, GROUP };
}
