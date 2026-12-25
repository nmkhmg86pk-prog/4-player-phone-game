import { startMusic } from './music.js?v=0614404d';
// Small synthesized sounds for the TV.
let ctx, out, on = true;
export function unlock() {
  try {
    ctx ||= new AudioContext();
    ctx.resume();
    if (!out) { out = ctx.createGain(); out.gain.value = .35; out.connect(ctx.destination); startMusic(ctx); }
  } catch { /* no audio on this device */ }
}
export const toggle = () => (on = !on);
function note(f, at, len, type = 'triangle', vol = .5) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
const tune = (list, gap, len, type, vol) => list.forEach((f, i) => f && note(f, i * gap, len, type, vol));
const SOUNDS = {
  join: () => tune([523, 784], .09, .25),
  done: () => tune([880], 0, .15, 'sine', .3),
  intro: () => tune([392, 523, 659, 523, 784], .13, .3),
  secret: () => tune([330, 311, 294, 247], .2, .5, 'sine'),
  clue: () => tune([659, 988], .1, .4),
  vote: () => tune([523, 523, 698], .15, .3),
  tick: () => tune([1200], 0, .05, 'square', .12),
  drum: () => { for (let i = 0; i < 40; i++) note(110 + (i % 2) * 14, i * .08, .1, 'triangle', .15 + i * .012); },
  caught: () => tune([523, 659, 784, 1047], .12, .45),
  escaped: () => tune([392, 370, 349, 330, 0, 262], .16, .4, 'sawtooth', .22),
  go: () => tune([523, 1047], .1, .3),
  dash: () => tune([440, 660], .04, .12, 'sine', .25),
  bump: () => tune([196, 147], .07, .2, 'triangle', .6),
  splash: () => tune([784, 587, 440, 330], .05, .25, 'sine', .5),
  win: () => tune([523, 523, 523, 698, 880, 784, 880, 1047], .15, .5),
};
export function play(name) { if (on && ctx?.state === 'running') SOUNDS[name]?.(); }
