import { Race, LENGTH, PLACES } from './race.js?v=f96c58bf';
import { arcade, sprites, picture, label, W, H, COLOR } from './tv-arcade.js?v=f96c58bf';
import { testSeconds } from './net.js?v=f96c58bf';
import * as sound from './sound.js?v=f96c58bf';

const LANE = H / 4, HOME = 480, SPREAD = 420;
const GRASS = ['#fbd9df', '#ffedb8', '#d5e2fa', '#d8efd3'];
const SOUND = { jump: 'dash', log: 'bump', puddle: 'splash', finish: 'join' };
const WORD = { log: 'Bonk!', puddle: 'Splash!' };
const S = 'stroke="#43304f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';

export function open(state) {
  const game = new Race(Math.random, state, testSeconds ? 3000 : LENGTH);
  const pics = sprites();
  const things = {
    log: picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 70" width="180" height="140"><rect x="14" y="14" width="62" height="46" rx="20" fill="#a97c62" ${S}/><ellipse cx="62" cy="37" rx="16" ry="23" fill="#f0cfa4" ${S}/><ellipse cx="62" cy="37" rx="6" ry="10" fill="none" ${S}/></svg>`),
    puddle: picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 130 50" width="260" height="100"><path d="M18 28q4-18 34-16 40-8 60 8 14 20-22 22-60 8-72-14z" fill="#8fd0ea" ${S}/><path d="M42 26q8-6 16 0t16 0" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/></svg>`),
  };
  let floats = [];

  return arcade(game, {
    name: 'race', heading: 'Animal<br>Race', art: flag(), wins: 'race',
    say: 'Run to the finish. Jump over everything!',
    clock: () => (game.s.phase === 'play' ? String(Math.floor(game.s.el)) : ''),
    value: id => (game.s.phase === 'count' ? '' : game.placeOf(id)),
    results: () => game.order.map((r, i) => ({ id: r.id, size: game.progress(r.id), text: PLACES[i] })),
    arena(fg, now, events) {
      for (const e of events) {
        if (e.t === 'clear') floats = [];
        if (WORD[e.t]) floats.push({ text: WORD[e.t], id: e.id, at: now });
        if (SOUND[e.t] && (game.human(e.id) || e.t === 'finish')) sound.play(SOUND[e.t]);
      }
      if (!fg) return;
      const mean = game.runners.reduce((a, r) => a + r.x, 0) / 4;
      for (const r of game.runners) {
        const top = r.id * LANE, ground = top + LANE - 34;
        // Each lane scrolls with its own runner. Gaps between runners show true to size
        // when small and are squeezed when large, so nobody leaves the screen.
        const sx = HOME + SPREAD * Math.tanh((r.x - mean) / SPREAD);
        const at = x => sx + (x - r.x);
        fg.save();
        fg.beginPath(); fg.rect(0, top, W, LANE); fg.clip();
        fg.fillStyle = GRASS[r.id]; fg.fillRect(0, top, W, LANE);
        fg.fillStyle = COLOR[r.id]; fg.fillRect(0, ground - 22, W, 60);
        fg.fillStyle = '#ffffff88';
        for (let x = Math.floor((r.x - sx) / 160) * 160; at(x) < W; x += 160) fg.fillRect(at(x), ground + 14, 70, 7);
        if (at(0) > -60) { fg.fillStyle = '#fff'; fg.fillRect(at(0) + 50, ground - 22, 12, 60); }
        const end = at(game.length);
        if (end < W) for (let i = 0; i < 2; i++) for (let y = 0; y < LANE; y += 24) {
          fg.fillStyle = (y / 24 + i) % 2 ? '#43304f' : '#fff';
          fg.fillRect(end + i * 24, top + y, 24, 24);
        }
        for (const o of game.course) {
          const x = at(o.x);
          if (x < -100 || x > W + 100) continue;
          if (o.k === 'log') fg.drawImage(things.log, x - 45, ground - 52, 90, 70); else fg.drawImage(things.puddle, x - 65, ground - 18, 130, 50);
        }
        const running = game.s.phase === 'play' && !r.stun && r.v > 5, hop = running && !r.h ? Math.abs(Math.sin(now * (6 + r.v / 50))) * 9 : 0;
        fg.fillStyle = '#43304f33';
        fg.beginPath(); fg.ellipse(sx, ground + 8, 42 - r.h * .12, 12, 0, 0, 7); fg.fill();
        fg.save();
        fg.translate(sx, ground + 12 - hop - r.h * .8);
        fg.rotate(r.stun ? Math.sin(now * 18) * .3 : running ? .12 : 0);
        fg.drawImage((r.stun || r.place !== null ? pics.happy : pics.normal)[r.id], -47, -143, 94, 149);
        fg.restore();
        fg.textAlign = 'right';
        label(fg, game.name(r.id), W - 24, top + 46, 36);
        fg.textAlign = 'center';
        floats = floats.filter(f => now - f.at < .9);
        for (const f of floats) if (f.id === r.id) label(fg, f.text, sx + 110, top + 70, 44);
        fg.restore();
        if (r.id) { fg.fillStyle = '#43304f'; fg.fillRect(0, top - 2, W, 4); }
      }
    },
  });
}
