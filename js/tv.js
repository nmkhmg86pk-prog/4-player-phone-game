// The front page: pick a game, then hand the screen to it.
import { store, testQuery } from './net.js?v=6233645e';
import * as sound from './sound.js?v=6233645e';
import { toggleMusic, musicOn } from './music.js?v=6233645e';
import { $ } from './tv-ui.js?v=6233645e';
import * as pieGame from './tv-pie.js?v=6233645e';
import * as paintGame from './tv-paint.js?v=6233645e';
import * as raceGame from './tv-race.js?v=6233645e';
import * as whereGame from './tv-where.js?v=6233645e';

const GAMES = { pie: pieGame, paint: paintGame, race: raceGame, where: whereGame };
let game = null;
$('art-pie').innerHTML = pie();
$('art-paint').innerHTML = roller();
$('art-race').innerHTML = flag();
$('art-where').innerHTML = mapPin();
if (testQuery) $('joinlink').href += '?' + testQuery.slice(1);
for (const b of document.querySelectorAll('[data-game]')) b.onclick = () => open(b.dataset.game, null);

function open(name, state) {
  sound.unlock();
  document.body.className = 'tvpage';
  $('front').hidden = true;
  $('stage').hidden = false;
  game = GAMES[name].open(state);
}
// After a refresh, carry on with the same game and room.
const saved = store.get('match', sessionStorage);
if (saved?.s && GAMES[saved.game]) open(saved.game, saved.s);

$('stage').addEventListener('click', e => { sound.unlock(); if (e.target.closest('[data-start]')) game.start(); });
let hide;
$('stage').addEventListener('pointermove', () => {
  $('stage').classList.add('awake');
  clearTimeout(hide);
  hide = setTimeout(() => $('stage').classList.remove('awake'), 2500);
});
$('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $('stage').requestFullscreen?.())?.catch?.(() => {});
$('mute').onclick = e => { e.target.textContent = sound.toggle() ? 'Effects off' : 'Effects on'; };
const label = () => { $('music').textContent = musicOn() ? 'Music off' : 'Music on'; };
// The choice is remembered on this device.
$('music').onclick = () => { store.set('music', toggleMusic()); label(); };
if (store.get('music') === false) { toggleMusic(); label(); }
// Two taps, so a stray click never ends a game.
function confirmTap(id, text, sure, act) {
  let at = 0;
  $(id).onclick = () => {
    if (Date.now() - at < 4000) { at = 0; $(id).textContent = text; return act(); }
    at = Date.now();
    $(id).textContent = sure;
    setTimeout(() => { $(id).textContent = text; }, 4000);
  };
}
confirmTap('over', 'Start over', 'Tap again to erase scores', () => game.reset());
// The room code is kept, so phones rejoin by themselves in the next game.
confirmTap('menu', 'Other games', 'Tap again to leave this game', () => { game.close(); store.set('match', null, sessionStorage); location.reload(); });
