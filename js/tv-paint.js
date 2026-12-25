import { Paint, W, H, WINS, TIME } from './paint.js';
import { openRoom } from './host.js';
import { esc, testSeconds } from './net.js';
import { $, SKY, title, fit, lobby, podium, offline, put } from './tv-ui.js';
import * as sound from './sound.js';
import { setScene } from './music.js';

const PAINT = ['#f58ea2', '#ffc93c', '#7ea9ef', '#84cc7b'];
const WORD = { fast: 'Fast!', big: 'Big brush!', splash: 'Splash!' };
const ICON = {
  fast: '<path d="M36 6L14 36h14l-6 24 26-34H32z" fill="#ffc93c"/>',
  big: '<rect x="10" y="10" width="40" height="20" rx="6" fill="#7ea9ef"/><path d="M50 20h6v18H32v18" fill="none"/>',
  splash: '<path d="M32 6q18 22 18 34a18 18 0 0 1-36 0q0-12 18-34z" fill="#f58ea2"/>',
};
const picture = svg => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); return i; };
const sprite = svg => picture(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="368" height="584" '));

let game, room, last = '', lastPhase = '', floor, fg, view, paintCtx, floats = [], shownLeft = -1;
let sprites, dizzy, icons;

export function open(state) {
  const kinds = ['rabbit', 'duck', 'badger', 'hedgehog'];
  sprites = kinds.map(k => sprite(animal(k)));
  dizzy = kinds.map(k => sprite(animal(k, {}, { happy: 1 })));
  icons = Object.fromEntries(Object.entries(ICON).map(([k, d]) => [k, picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><g stroke="#43304f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${d}</g></svg>`)]));
  floor = document.createElement('canvas'); floor.width = W; floor.height = H;
  paintCtx = floor.getContext('2d');
  game = new Paint(Math.random, state, testSeconds || TIME.play);
  room = openRoom('paint', game, draw, (id, m) => game.act(id, m));
  let then = performance.now(), running = true;
  const frame = now => {
    if (!running) return;
    requestAnimationFrame(frame); // first, so one drawing error cannot freeze the game
    let dt = Math.min((now - then) / 1000, .25);
    then = now;
    for (; dt > 0; dt -= 1 / 60) game.tick(Math.min(dt, 1 / 60));
    draw(); arena(now / 1000);
  };
  requestAnimationFrame(frame);
  return { start() { game.start(); room.update(); }, reset() { game.reset(); room.update(); }, close() { running = false; room.close(); } };
}

const people = () => [0, 1, 2, 3].map(id => ({ id, kind: game.runners[id].kind, name: game.name(id), points: game.s.wins[id] }));

function draw() {
  if (!room) return;
  const { s } = game;
  setScene('paint-' + s.phase);
  const inArena = ['count', 'play', 'end'].includes(s.phase);
  const key = JSON.stringify([inArena || s.phase, room.code, s.players.map(p => [p.id, p.name, p.connected]), s.wins]);
  if (key !== last) {
    last = key;
    let html;
    if (s.phase === 'lobby') {
      const n = game.online.length;
      html = village(SKY.day) + lobby(game, room.code, {
        heading: 'Paint<br>the Floor', art: roller(), button: n ? 'Start' : '',
        note: n ? 'Computer animals fill empty spots' : 'One to four players',
      });
    } else if (s.phase === 'final') {
      const ps = people(), w = ps.filter(p => p.points >= WINS), t = `${w[0].name} wins!`;
      html = village(SKY.gold) + title(esc(t), 'pop', `top:3cqw;font-size:${fit(t, 8, 90)}cqw`) + podium(ps, p => p.points >= WINS, '');
    } else {
      const card = p => `<div class="pc" style="background:${PAINT[p.id]}"><b${p.name.length > 7 ? ' class="tight"' : ''}>${esc(p.name)}</b><span id="pct${p.id}">0%</span><i>${'●'.repeat(p.points)}${'○'.repeat(Math.max(0, WINS - p.points))}</i></div>`;
      const ps = people();
      html = `<div class="hud">${card(ps[0])}${card(ps[1])}<div id="clock" class="clock"></div>${card(ps[2])}${card(ps[3])}</div><canvas id="arena" width="${W}" height="${H}"></canvas><div id="over-arena"></div>`;
    }
    $('scene').innerHTML = `<div class="in${inArena ? ' floorbg' : ''}">${html}</div>`;
    view = $('arena'); fg = view?.getContext('2d'); shownLeft = -1;
  }
  if (s.phase !== lastPhase) {
    if (lastPhase) sound.play({ count: 'intro', play: 'go', end: 'caught', final: 'win' }[s.phase]);
    lastPhase = s.phase;
  }
  if (inArena) {
    const left = Math.max(0, Math.ceil(s.left)), clock = s.phase === 'play' ? left : s.phase === 'count' ? Math.ceil(game.seconds) : 0;
    if (shownLeft !== left + s.phase) {
      shownLeft = left + s.phase;
      $('clock').textContent = clock;
      if (s.phase === 'play' && left <= 5 && left) sound.play('tick');
    }
    for (let i = 0; i < 4; i++) { const t = `${game.percent(i)}%`, el = $('pct' + i); if (el.textContent !== t) el.textContent = t; }
    let over = '';
    if (s.phase === 'count') over = `<div class="call">${s.round === 1 ? '<div class="say">Cover the most floor in your color!</div>' : `<div class="say">Round ${s.round}</div>`}<div class="num">${left > 3 ? '' : left}</div></div>`;
    if (s.phase === 'end') {
      const ps = people().sort((a, b) => game.cells[b.id] - game.cells[a.id]), top = Math.max(1, game.percent(ps[0].id));
      const t = s.winner === null ? 'It’s a tie!' : `${game.name(s.winner)} wins the round!`;
      over = `<div class="result card pop"><div class="big" style="font-size:${fit(t, 5.6, 56)}cqw;white-space:nowrap">${esc(t)}</div>${ps.map(p => `<div class="res"><b>${esc(p.name)}</b><span class="bar" style="width:${Math.max(1, game.percent(p.id) / top * 30)}cqw;background:${PAINT[p.id]}"></span><b>${game.percent(p.id)}%</b></div>`).join('')}</div>`;
    }
    put($('over-arena'), over);
  }
  put($('veil'), offline(room));
}

function arena(now) {
  for (const e of game.events.splice(0)) {
    if (e.t === 'clear') { paintCtx.fillStyle = '#fffdf6'; paintCtx.fillRect(0, 0, W, H); floats = []; }
    if (e.t === 'paint') {
      paintCtx.fillStyle = PAINT[e.id];
      paintCtx.beginPath(); paintCtx.arc(e.x, e.y, e.r, 0, 7); paintCtx.fill();
    }
    if (e.t === 'power') { floats.push({ text: WORD[e.k], x: e.x, y: e.y - 210, at: now }); sound.play(e.k === 'splash' ? 'splash' : 'join'); }
    if (e.t === 'bump') { sound.play('bump'); }
    if (e.t === 'dash' && game.human(e.id)) sound.play('dash');
  }
  if (!fg || !view.isConnected) return;
  fg.drawImage(floor, 0, 0);
  for (const it of game.items) {
    const b = Math.sin(now * 4 + it.x) * 5;
    fg.fillStyle = '#fff8ea'; fg.strokeStyle = '#43304f'; fg.lineWidth = 5;
    fg.beginPath(); fg.arc(it.x, it.y + b, 36, 0, 7); fg.fill(); fg.stroke();
    fg.drawImage(icons[it.k], it.x - 25, it.y - 25 + b, 50, 50);
  }
  fg.textAlign = 'center'; fg.lineJoin = 'round';
  for (const r of [...game.runners].sort((a, b) => a.y - b.y)) {
    fg.fillStyle = '#43304f33';
    fg.beginPath(); fg.ellipse(r.x, r.y + 8, 52, 20, 0, 0, 7); fg.fill();
    fg.strokeStyle = PAINT[r.id]; fg.lineWidth = 6; fg.stroke(); // whose animal this is
    const hop = r.moving ? Math.abs(Math.sin(now * 13 + r.id)) * 12 : 0, size = r.big ? 1.25 : 1;
    fg.save();
    fg.translate(r.x, r.y + 14 - hop);
    fg.rotate(r.stun ? Math.sin(now * 18) * .3 : r.moving ? r.fx * .14 : 0);
    fg.scale(size, size * (r.dash ? .86 : 1));
    fg.drawImage((r.stun ? dizzy : sprites)[r.id], -63, -192, 126, 200);
    fg.restore();
    text(r.stun ? '★ ★ ★' : game.name(r.id), r.x, r.y - 186 * size - hop, 38, r.stun ? '#ffc93c' : '#fff');
  }
  floats = floats.filter(f => now - f.at < 1.2);
  for (const f of floats) text(f.text, f.x, f.y - (now - f.at) * 50, 60, '#fff');
}
function text(t, x, y, size, fill) {
  fg.font = `800 ${size}px Grandstander, sans-serif`;
  y = Math.max(size, y);
  fg.lineWidth = size * .3; fg.strokeStyle = '#43304f'; fg.strokeText(t, x, y);
  fg.fillStyle = fill; fg.fillText(t, x, y);
}
