// Pieces shared by the TV screens of both games.
import { esc, testQuery } from './net.js?v=6233645e';
export const $ = id => document.getElementById(id);
export const SKY = {
  day: { sky: '#c3e4f1', far: '#cfe8c4', mid: '#bfe0bb', near: '#a9d3a5', tree: '#8cc293' },
  dusk: { sky: '#8f86c4', far: '#8fa3bd', mid: '#7f97b0', near: '#a9b8d6', tree: '#6b86a0', night: 1 },
  dawn: { sky: '#fbd3cf', far: '#e3e6bd', mid: '#d2e0b5', near: '#bdd8a8', tree: '#a4c694' },
  gold: { sky: '#ffe39a', far: '#e6e3a6', mid: '#d3dc9e', near: '#bcd394', tree: '#a2c083' },
};
const long = t => (t.length > 11 ? ' long' : '');
export const tag = (p, text = p.name, extra = '') => `<span class="tag${long(text)}" style="background:var(--c${p.id})">${esc(text)}${extra}</span>`;
export const title = (t, cls = '', style = 'top:5cqw') => `<div class="at big mid ${cls}" style="${style}">${t}</div>`;
// Largest size, up to max, at which text of this length fits the width (all in cqw).
export const fit = (text, max, width) => Math.min(max, width / (text.length * .62)).toFixed(2);
export const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

// heading and note are fixed text; button is '' when the game cannot start yet
export function lobby(game, code, { heading, art, note, button }) {
  const qr = window.qrcode(0, 'M');
  qr.addData(new URL(`play.html?r=${code}${testQuery}`, location.href).href);
  qr.make();
  const all = ['rabbit', 'duck', 'badger', 'hedgehog'].map((kind, id) => game.player(id) || { id, kind, empty: true });
  return `<div class="at big" style="left:4cqw;top:4cqw;font-size:7cqw">${heading}</div>
    <div class="at" style="left:42cqw;top:4.5cqw;width:14cqw">${art}</div>
    <div class="at card" style="right:3cqw;top:2.5cqw;width:36cqw;padding:1.2cqw;display:flex;gap:1.6cqw;align-items:center">
    <div style="width:19cqw;height:19cqw;flex:none">${code ? qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) : ''}</div>
    <div>Scan to play<div style="font-size:1.8cqw;margin-top:1.4cqw">or enter</div><div id="code" class="big" style="font-size:4.4cqw">${code || '...'}</div></div></div>
    <div class="at" style="left:4cqw;top:20cqw;width:52cqw;display:flex;gap:2cqw;align-items:center">${button ? `<button class="tvbtn" data-start>${button}</button>` : ''}${note ? `<span>${note}</span>` : ''}</div>
    <div class="row">${all.map(p => `<div class="who ${p.empty ? 'empty' : p.connected ? '' : 'away'}"><div class="a">${animal(p.kind)}</div>${p.empty ? '<span class="tag">Join in!</span>' : tag(p)}</div>`).join('')}</div>`;
}
export const podium = (ps, won, label) => {
  const top = Math.max(1, ...ps.map(p => p.points));
  return `<div class="at podium">${ps.map(p => `<div><div class="${won(p) ? 'hop' : ''}" style="height:${won(p) ? 23 : 17}cqw">${animal(p.kind, {}, { happy: 1, pie: label === 'pie' && won(p) })}</div><div class="step" style="height:${5 + 11 * p.points / top}cqw;background:var(--c${p.id});font-size:${fit(`${p.name} ${p.points}`, 2.7, 19)}cqw">${esc(p.name)} ${p.points}</div></div>`).join('')}</div>
    <button class="tvbtn at" style="right:3cqw;top:13cqw;font-size:2.4cqw" data-start>Play again</button>`;
};
export const offline = room => room.online ? '' : `<div class="in" style="pointer-events:none"><div class="card warn">${room.code ? 'Reconnecting. New phones can’t join yet' : 'Connecting to the internet...'}</div></div>`;
export const put = (el, html) => { if (el.dataset.v !== html) { el.dataset.v = html; el.innerHTML = html; } };
