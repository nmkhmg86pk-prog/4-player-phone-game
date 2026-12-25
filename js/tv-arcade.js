// The TV side shared by the action games: lobby, scores along the top, countdown,
// round results and the winner. Each game draws its own arena on a canvas.
import { WINS } from './rounds.js?v=0614404d';
import { openRoom } from './host.js?v=0614404d';
import { esc } from './net.js?v=0614404d';
import { $, SKY, title, fit, lobby, podium, offline, put } from './tv-ui.js?v=0614404d';
import * as sound from './sound.js?v=0614404d';
import { setScene } from './music.js?v=0614404d';

export const W = 1600, H = 760;
export const COLOR = ['#f58ea2', '#ffc93c', '#7ea9ef', '#84cc7b'];
const KINDS = ['rabbit', 'duck', 'badger', 'hedgehog'];
export const picture = svg => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); return i; };
export const icon = d => picture(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><g stroke="#43304f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${d}</g></svg>`);
const sprite = svg => picture(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="368" height="584" '));
export const sprites = () => ({ normal: KINDS.map(k => sprite(animal(k))), happy: KINDS.map(k => sprite(animal(k, {}, { happy: 1 }))) });
export function label(fg, t, x, y, size, fill = '#fff') {
  fg.font = `800 ${size}px Grandstander, sans-serif`;
  fg.lineJoin = 'round';
  fg.lineWidth = size * .3; fg.strokeStyle = '#43304f'; fg.strokeText(t, x, y);
  fg.fillStyle = fill; fg.fillText(t, x, y);
}

// spec: {name, heading, art, say, wins, clock(): text for the middle box, value(id): text
// on a score card, results(): [{id, size: 0 to 1, text}] best first, sounds(events),
// arena(fg, now, events)}. fg is null when the arena is not showing.
export function arcade(game, spec) {
  let room = null, last = '', lastPhase = '', ticked = 0, fg = null, running = true, then = performance.now();
  const people = () => KINDS.map((kind, id) => ({ id, kind, name: game.name(id), points: game.s.wins[id] }));

  function build(inArena) {
    const { s } = game;
    if (s.phase === 'lobby') {
      const n = game.online.length;
      return village(SKY.day) + lobby(game, room.code, {
        heading: spec.heading, art: spec.art, button: n ? 'Start' : '',
        note: n ? 'Computer animals fill empty spots' : 'One to four players',
      });
    }
    if (!inArena) {
      const ps = people(), t = `${ps.find(p => p.points >= WINS)?.name} wins!`;
      return village(SKY.gold) + title(esc(t), 'pop', `top:3cqw;font-size:${fit(t, 8, 90)}cqw`) + podium(ps, p => p.points >= WINS, '');
    }
    const cards = people().map(p => `<div class="pc" style="background:${COLOR[p.id]}"><b${p.name.length > 7 ? ' class="tight"' : ''}>${esc(p.name)}</b><span id="val${p.id}"></span><i>${'●'.repeat(p.points)}${'○'.repeat(Math.max(0, WINS - p.points))}</i></div>`);
    return `<div class="hud">${cards[0]}${cards[1]}<div id="clock" class="clock"></div>${cards[2]}${cards[3]}</div><canvas id="arena" width="${W}" height="${H}"></canvas><div id="over-arena"></div>`;
  }
  function overlay() {
    const { s } = game, left = Math.ceil(s.left);
    if (s.phase === 'count') return `<div class="call"><div class="say">${s.round === 1 ? spec.say : `Round ${s.round}`}</div><div class="num">${left > 3 ? '' : left}</div></div>`;
    if (s.phase !== 'end') return '';
    const t = s.winner === null ? 'It’s a tie!' : `${game.name(s.winner)} wins the ${spec.wins}!`;
    return `<div class="result card pop"><div class="big" style="font-size:${fit(t, 5.6, 56)}cqw;white-space:nowrap">${esc(t)}</div>${spec.results().map(r => `<div class="res"><b>${esc(game.name(r.id))}</b><span class="bar" style="width:${Math.max(1, r.size * 28)}cqw;background:${COLOR[r.id]}"></span><b>${r.text}</b></div>`).join('')}</div>`;
  }
  const text = (id, t) => { const el = $(id); if (el.textContent !== t) el.textContent = t; };

  function draw() {
    if (!room) return;
    const { s } = game, inArena = ['count', 'play', 'end'].includes(s.phase);
    setScene('arcade-' + s.phase);
    const key = JSON.stringify([inArena || s.phase, room.code, s.players.map(p => [p.id, p.name, p.connected]), s.wins]);
    if (key !== last) {
      last = key;
      $('scene').innerHTML = `<div class="in${inArena ? ' floorbg' : ''}">${build(inArena)}</div>`;
      fg = $('arena')?.getContext('2d') || null;
    }
    if (s.phase !== lastPhase) {
      if (lastPhase) sound.play({ count: 'intro', play: 'go', end: 'caught', final: 'win' }[s.phase]);
      lastPhase = s.phase;
    }
    if (inArena) {
      text('clock', spec.clock());
      for (let i = 0; i < 4; i++) text('val' + i, spec.value(i));
      put($('over-arena'), overlay());
      const left = Math.ceil(s.left);
      if (spec.timed && s.phase === 'play' && left <= 5 && left > 0 && left !== ticked) sound.play('tick');
      ticked = left;
    }
    put($('veil'), offline(room));
  }

  room = openRoom(spec.name, game, draw, (id, m) => game.act(id, m));
  requestAnimationFrame(function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame); // first, so one drawing error cannot freeze the game
    let dt = Math.min((now - then) / 1000, .25);
    then = now;
    for (; dt > 0; dt -= 1 / 60) game.tick(Math.min(dt, 1 / 60));
    draw();
    spec.arena(fg?.canvas.isConnected ? fg : null, now / 1000, game.events.splice(0));
  });
  return {
    start() { game.start(); room.update(); },
    reset() { game.reset(); room.update(); },
    close() { running = false; room.close(); },
  };
}
