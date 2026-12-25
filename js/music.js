// Quiet background music for the TV, written for this game and played by the browser.
// Each mood is a loop of eight bars of eight steps. Melody numbers are semitones above
// middle C; '.' is a rest. Chords are [bass, note, note, note], one per bar.
const C = [-12, 0, 4, 7], F = [-7, 0, 5, 9], G = [-5, -1, 2, 7], Am = [-3, 0, 4, 9], Dm = [-10, 2, 5, 9], Em = [-8, -1, 4, 7], E7 = [-8, -4, 2, 4];
const MOODS = {
  village: { bpm: 96, vol: 1, chords: [C, Am, F, G, C, Em, F, G],
    tune: '7 . 4 . 7 9 7 . | 4 . 0 . 4 . . . | 5 . 9 . 7 5 4 . | 2 . . . . . . . | 7 . 4 . 7 12 11 . | 7 . 4 . 7 . . . | 9 7 5 . 4 . 2 . | 0 . . . . . . .' },
  sneaky: { bpm: 84, vol: .9, chords: [Am, Am, Dm, E7, Am, F, Dm, E7],
    tune: '9 . . 8 9 . . . | 4 . . . . . 0 2 | 5 . . 4 5 . . . | 4 . . . . . . . | 9 . . 8 9 . 12 . | 9 . . . . . . . | 5 . 4 . 2 . . . | -4 . . . . . . .' },
  chat: { bpm: 76, vol: .55, chords: [F, C, Dm, C, F, Am, G, C],
    tune: '9 . . . . . 7 . | . . . . . . . . | 5 . . . . . 4 . | . . . . . . . . | 9 . . . . . 12 . | . . . . . . . . | 7 . . . . . 2 . | . . . . . . . .' },
  chase: { bpm: 126, vol: .9, chords: [C, F, C, G, Am, F, G, C],
    tune: '0 . 4 . 7 . 4 . | 9 . 7 . 5 . . . | 7 . 4 . 0 . 4 . | 2 . . . . . -1 . | 0 . 4 . 9 . 7 . | 5 . 9 . 12 . 9 . | 7 . 5 . 2 . -1 . | 0 . . . . . . .' },
};
for (const m of Object.values(MOODS)) m.tune = m.tune.split('|').map(b => b.trim().split(/\s+/).map(n => (n === '.' ? null : +n)));
const FOR = { lobby: 'village', final: 'village', intro: 'sneaky', secret: 'sneaky', vote: 'sneaky', talk: 'chat', reveal: null, 'where-lobby': 'village', 'where-find': 'chat', 'where-look': 'chat', 'where-reveal': 'chat', 'where-final': 'village', 'arcade-lobby': 'village', 'arcade-play': 'chase', 'arcade-final': 'village' };

const hz = n => 261.63 * 2 ** (n / 12);
function pluck(ctx, out, n, at, len, vol, type) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = hz(n);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + .02);
  g.gain.exponentialRampToValueAtTime(.0005, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len);
}
export const stepTime = mood => 30 / MOODS[mood].bpm;
export function playStep(ctx, out, mood, step, at) {
  const m = MOODS[mood], bar = Math.floor(step / 8) % 8, i = step % 8, beat = stepTime(mood), v = m.vol;
  const chord = m.chords[bar], n = m.tune[bar][i];
  if (i === 0 || (i === 4 && mood !== 'chat')) pluck(ctx, out, chord[0], at, beat * 3.5, .30 * v, 'sine');
  if (i % 2 === 0 && i > 0) pluck(ctx, out, chord[1 + (i / 2) % 3], at, beat * 2, .10 * v, 'triangle');
  if (n !== null) pluck(ctx, out, n + 12, at, beat * 4, .16 * v, 'sine');
}

let ctx, bus, mood = null, step = 0, next = 0, on = true;
export function startMusic(audio) {
  if (ctx) return;
  ctx = audio;
  bus = ctx.createGain(); bus.gain.value = on ? .22 : 0; bus.connect(ctx.destination);
  setInterval(() => {
    if (!mood || !on || ctx.state !== 'running') return;
    if (next < ctx.currentTime) next = ctx.currentTime + .05; // after a pause or a slow moment
    for (; next < ctx.currentTime + .4; next += stepTime(mood)) playStep(ctx, bus, mood, step++, next);
  }, 100);
}
export function setScene(phase) {
  const m = FOR[phase] ?? null;
  if (m === mood) return;
  mood = m; step = 0;
  if (ctx) next = ctx.currentTime + 1.2; // leave room for the scene's own sound
}
export function toggleMusic() {
  on = !on;
  if (ctx) bus.gain.setTargetAtTime(on ? .22 : 0, ctx.currentTime, .1);
  return on;
}
export const musicOn = () => on;
