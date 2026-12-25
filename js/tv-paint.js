import { Paint, SECONDS } from './paint.js?v=897fccc7';
import { arcade, sprites, icon, label, W, H, COLOR } from './tv-arcade.js?v=897fccc7';
import { testSeconds } from './net.js?v=897fccc7';
import * as sound from './sound.js?v=897fccc7';

const WORD = { fast: 'Fast!', big: 'Big brush!', splash: 'Splash!' };
const ICON = {
  fast: '<path d="M36 6L14 36h14l-6 24 26-34H32z" fill="#ffc93c"/>',
  big: '<rect x="10" y="10" width="40" height="20" rx="6" fill="#7ea9ef"/><path d="M50 20h6v18H32v18" fill="none"/>',
  splash: '<path d="M32 6q18 22 18 34a18 18 0 0 1-36 0q0-12 18-34z" fill="#f58ea2"/>',
};

export function open(state) {
  const game = new Paint(Math.random, state, testSeconds || SECONDS);
  const pics = sprites(), icons = Object.fromEntries(Object.entries(ICON).map(([k, d]) => [k, icon(d)]));
  const floor = document.createElement('canvas');
  floor.width = W; floor.height = H;
  const wet = floor.getContext('2d');
  let floats = [];

  return arcade(game, {
    name: 'paint', heading: 'Paint<br>the Floor', art: roller(), wins: 'round', timed: true,
    say: 'Cover the most floor in your color!',
    clock: () => String(game.s.phase === 'count' ? Math.ceil(game.seconds) : game.s.phase === 'play' ? Math.max(0, Math.ceil(game.s.left)) : 0),
    value: id => `${game.percent(id)}%`,
    results() {
      const ids = [0, 1, 2, 3].sort((a, b) => game.cells[b] - game.cells[a]), top = Math.max(1, game.cells[ids[0]]);
      return ids.map(id => ({ id, size: game.cells[id] / top, text: `${game.percent(id)}%` }));
    },
    arena(fg, now, events) {
      for (const e of events) {
        if (e.t === 'clear') { wet.fillStyle = '#fffdf6'; wet.fillRect(0, 0, W, H); floats = []; }
        if (e.t === 'paint') { wet.fillStyle = COLOR[e.id]; wet.beginPath(); wet.arc(e.x, e.y, e.r, 0, 7); wet.fill(); }
        if (e.t === 'power') { floats.push({ text: WORD[e.k], x: e.x, y: e.y - 210, at: now }); sound.play(e.k === 'splash' ? 'splash' : 'join'); }
        if (e.t === 'bump') sound.play('bump');
        if (e.t === 'dash' && game.human(e.id)) sound.play('dash');
      }
      if (!fg) return;
      fg.drawImage(floor, 0, 0);
      for (const it of game.items) {
        const b = Math.sin(now * 4 + it.x) * 5;
        fg.fillStyle = '#fff8ea'; fg.strokeStyle = '#43304f'; fg.lineWidth = 5;
        fg.beginPath(); fg.arc(it.x, it.y + b, 36, 0, 7); fg.fill(); fg.stroke();
        fg.drawImage(icons[it.k], it.x - 25, it.y - 25 + b, 50, 50);
      }
      fg.textAlign = 'center';
      for (const r of [...game.runners].sort((a, b) => a.y - b.y)) {
        fg.fillStyle = '#43304f33';
        fg.beginPath(); fg.ellipse(r.x, r.y + 8, 52, 20, 0, 0, 7); fg.fill();
        fg.strokeStyle = COLOR[r.id]; fg.lineWidth = 6; fg.stroke(); // whose animal this is
        const hop = r.moving ? Math.abs(Math.sin(now * 13 + r.id)) * 12 : 0, size = r.big ? 1.25 : 1;
        fg.save();
        fg.translate(r.x, r.y + 14 - hop);
        fg.rotate(r.stun ? Math.sin(now * 18) * .3 : r.moving ? r.fx * .14 : 0);
        fg.scale(size, size * (r.dash ? .86 : 1));
        fg.drawImage((r.stun ? pics.happy : pics.normal)[r.id], -63, -192, 126, 200);
        fg.restore();
        label(fg, r.stun ? '★ ★ ★' : game.name(r.id), r.x, Math.max(38, r.y - 186 * size - hop), 38, r.stun ? '#ffc93c' : '#fff');
      }
      floats = floats.filter(f => now - f.at < 1.2);
      for (const f of floats) label(fg, f.text, f.x, Math.max(60, f.y - (now - f.at) * 50), 60);
    },
  });
}
