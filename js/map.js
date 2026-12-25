// The Finland and Estonia map, drawn on a canvas. Used by the phone (drag, pinch, tap to
// pin) and by the TV (shows everyone's pins and the answer).
import { SIZE, project, unproject, AREAS } from './geo.js?v=0614404d';
import { LAND, LAKES, TOWNS } from './map-data.js?v=0614404d';

const INK = '#43304f';
let paths;
const shapes = () => (paths ||= { fi: new Path2D(LAND.fi), ee: new Path2D(LAND.ee), other: new Path2D(LAND.other), lakes: new Path2D(LAKES) });
const places = [...AREAS.map(h => ({ name: h.name, at: project(h.lat, h.lon), home: true })), ...TOWNS.map(([name, lat, lon], i) => ({ name, at: project(lat, lon), rank: i }))];

export class GuessMap {
  constructor(canvas, { onPin = null, labels = 1 } = {}) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    this.labels = labels; this.onPin = onPin;
    this.pins = []; // {lat, lon, color, text, answer}
    this.links = false;
    this.resize();
    // Start on Estonia and the southern two thirds of Finland; the rest is a drag away.
    this.fit([project(66.3, 21), project(57.7, 30.5)], 0);
    new ResizeObserver(() => {
      if (!this.moved) { this.resize(); return this.fit(...this.goal); }
      const { cx, cy } = this.center(); this.resize(); this.look(cx, cy, this.k);
    }).observe(canvas);
    if (onPin) this.listen();
  }
  resize() {
    this.dpr = Math.min(3, devicePixelRatio || 1);
    this.w = this.canvas.clientWidth || 300; this.h = this.canvas.clientHeight || 300;
    this.canvas.width = this.w * this.dpr; this.canvas.height = this.h * this.dpr;
    this.min = Math.min(this.w / SIZE.w, this.h / SIZE.h) * .95;
  }
  center() { return { cx: (this.w / 2 - this.x) / this.k, cy: (this.h / 2 - this.y) / this.k }; }
  look(cx, cy, k) {
    this.k = Math.max(this.min, Math.min(16, k));
    cx = Math.max(0, Math.min(SIZE.w, cx)); cy = Math.max(0, Math.min(SIZE.h, cy));
    this.x = this.w / 2 - cx * this.k; this.y = this.h / 2 - cy * this.k;
    this.paint();
  }
  // Show these map points with room around them.
  fit(pts, pad = 90, most = 9) {
    this.goal = [pts, pad, most]; this.moved = false;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    this.look((a + b) / 2, (c + d) / 2, Math.min(most, (this.w - 2 * pad) / Math.max(1, b - a), (this.h - 2 * pad) / Math.max(1, d - c)));
  }
  zoom(f, px = this.w / 2, py = this.h / 2) {
    this.moved = true;
    const k = Math.max(this.min, Math.min(16, this.k * f)), mx = (px - this.x) / this.k, my = (py - this.y) / this.k;
    this.look(mx + (this.w / 2 - px) / k, my + (this.h / 2 - py) / k, k);
  }
  paint() { if (!this.due) this.due = requestAnimationFrame(() => { this.due = 0; this.draw(); }); }
  draw() {
    const { g, k } = this, s = shapes(), u = this.labels;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#bfe0f0'; g.fillRect(0, 0, this.w, this.h);
    g.translate(this.x, this.y); g.scale(k, k);
    g.lineJoin = 'round'; g.lineWidth = 1.2 / k; g.strokeStyle = '#43304f99';
    for (const [n, c] of [['other', '#ece5dc'], ['fi', '#cfe8c4'], ['ee', '#ffe39a']]) { g.fillStyle = c; g.fill(s[n]); g.stroke(s[n]); }
    g.fillStyle = '#8fc9e6'; g.fill(s.lakes);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.textAlign = 'center'; g.lineJoin = 'round';
    const taken = [], show = 7 + (k / this.min) ** 1.6 * 9;
    for (const p of places) {
      if (!p.home && p.rank > show) continue;
      const x = p.at[0] * k + this.x, y = p.at[1] * k + this.y, size = (p.home ? 15 : 13) * u;
      if (x < -60 || y < -30 || x > this.w + 60 || y > this.h + 30) continue;
      g.font = `${p.home ? 800 : 600} ${size}px Grandstander, sans-serif`;
      const w = g.measureText(p.name).width / 2 + 4, hits = b => taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
      let box = [x - w, y - size * 1.7, x + w, y + 5 * u], ty = y - 9 * u;
      if (hits(box) && p.home) { box = [x - w, y - 5 * u, x + w, y + size * 1.7]; ty = y + 6 * u + size; } // name below instead
      if (hits(box) && !p.home) continue;
      taken.push(box);
      if (p.home) { // a little house marks a main area
        const h = 6 * u;
        g.fillStyle = '#e4605c'; g.strokeStyle = INK; g.lineWidth = 1.5 * u;
        g.beginPath(); g.moveTo(x - h, y + h); g.lineTo(x - h, y - h * .2); g.lineTo(x, y - h * 1.2); g.lineTo(x + h, y - h * .2); g.lineTo(x + h, y + h); g.closePath(); g.fill(); g.stroke();
      } else { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 2.6 * u, 0, 7); g.fill(); }
      g.lineWidth = 3.5 * u; g.strokeStyle = '#fff8ea'; g.strokeText(p.name, x, ty);
      g.fillStyle = INK; g.fillText(p.name, x, ty);
    }
    const spot = p => { const [a, b] = project(p.lat, p.lon); return [a * k + this.x, b * k + this.y]; };
    const answer = this.pins.find(p => p.answer);
    if (answer) for (const p of this.pins) if (!p.answer) {
      const [x1, y1] = spot(p), [x2, y2] = spot(answer);
      g.setLineDash([8 * u, 7 * u]); g.lineWidth = 3 * u; g.strokeStyle = INK;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.setLineDash([]);
    }
    for (const p of [...this.pins].sort((a, b) => !!a.answer - !!b.answer)) {
      const [x, y] = spot(p), r = (p.answer ? 17 : 14) * u;
      g.fillStyle = p.color; g.strokeStyle = INK; g.lineWidth = 3 * u;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - r, y - r * 1.1, x - r, y - r * 1.9);
      g.arc(x, y - r * 1.9, r, Math.PI, 0); g.quadraticCurveTo(x + r, y - r * 1.1, x, y); g.fill(); g.stroke();
      g.fillStyle = p.answer ? '#fff' : INK; g.font = `800 ${r * 1.15}px Grandstander, sans-serif`;
      g.fillText(p.text, x, y - r * 1.5);
    }
  }
  listen() {
    const c = this.canvas, touch = new Map();
    let moved = 0, many = false;
    const at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture(e.pointerId); if (!touch.size) { moved = 0; many = false; } touch.set(e.pointerId, at(e)); if (touch.size > 1) many = true; });
    c.addEventListener('pointermove', e => {
      const was = touch.get(e.pointerId);
      if (!was) return;
      const now = at(e), other = [...touch].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
        this.zoom(d(now, other) / d(was, other), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2);
      }
      const share = other ? .5 : 1;
      moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
      if (moved > 8 || other) { this.moved = true; const { cx, cy } = this.center(); this.look(cx - (now[0] - was[0]) * share / this.k, cy - (now[1] - was[1]) * share / this.k, this.k); }
      touch.set(e.pointerId, now);
    });
    const up = e => {
      const p = touch.get(e.pointerId);
      if (!p) return;
      touch.delete(e.pointerId);
      if (e.type === 'pointerup' && !many && moved <= 8) this.onPin(...unproject((p[0] - this.x) / this.k, (p[1] - this.y) / this.k));
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(t, up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY / 400), ...at(e)); }, { passive: false });
  }
}
