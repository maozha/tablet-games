// All sound is made here: synthesised effects and music (no audio files), plus the narrator's recorded lines.
import { settings, store } from './store.js';
import { wait, clock } from './engine.js';

let ac = null, master, busMusic, busSfx, busVoice, noiseBuf = null;
export const audioCtx = () => ac;
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older iPads */ } // keeps the storyteller audible in silent mode
    ac = new AC();
    build(ac, ac.destination);
    const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(0);
    if (song) startSong(song);
  }
  if (ac.state !== 'running' && !document.hidden) { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
}
function build(ctx, dest) {
  master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4;
  master.connect(dest);
  const bus = v => { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; };
  busMusic = bus(.3); busSfx = bus(.62); busVoice = bus(1.15);
  const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
}
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { stopVoice(); ac.suspend(); } else ac.resume(); });

// ---------------------------------------------------------------- building blocks
let boost = 1;
function tone(o) {
  if (!ac) return;
  const t = (o.at === undefined ? ac.currentTime + (o.d || 0) : o.at), dur = o.dur || .2, os = ac.createOscillator(), g = ac.createGain();
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.glide || dur));
  if (o.path) { let q = t; for (const [f, s] of o.path) { q += s; os.frequency.linearRampToValueAtTime(f, q); } }
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + .05); }
  const v = (o.v === undefined ? .3 : o.v) * boost;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || .006));
  if (o.hold) g.gain.setValueAtTime(v, t + o.hold);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let last = os;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); last.connect(f); last = f; }
  last.connect(g); g.connect(o.bus || busSfx);
  os.start(t); os.stop(t + dur + .05);
}
function noise(o) {
  if (!ac) return;
  const t = (o.at === undefined ? ac.currentTime + (o.d || 0) : o.at), dur = o.dur || .2, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true;
  f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f || 1000, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const v = (o.v === undefined ? .3 : o.v) * boost;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || .006)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(o.bus || busSfx);
  s.start(t, Math.random() * .8); s.stop(t + dur + .05);
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];

// ---------------------------------------------------------------- effects
const FX = {
  tap() { tone({ f: 520, to: 760, dur: .09, v: .22, type: 'triangle' }); },
  pop(n) { const f = 380 + (n || 0) * 55; tone({ f, to: f * 2.1, dur: .11, v: .3 }); noise({ f: 2400, dur: .03, v: .1 }); },
  pick() { tone({ f: 420, to: 640, dur: .1, v: .2, type: 'triangle' }); },
  drop() { tone({ f: 210, to: 120, dur: .13, v: .34 }); noise({ f: 500, dur: .06, v: .14 }); },
  snap() { tone({ f: 880, to: 1320, dur: .07, v: .22, type: 'square', lp: 3000 }); tone({ f: 240, to: 160, dur: .1, v: .3 }); noise({ f: 3200, dur: .03, v: .18 }); },
  note(i) { const f = hz(PENTA[(i || 0) % PENTA.length]); tone({ f, dur: .55, v: .2 }); tone({ f: f * 2, dur: .3, v: .07 }); tone({ f: f * 3.01, dur: .12, v: .04 }); },
  midi(m, v) { const f = hz(m); tone({ f, dur: .7, v: v || .22 }); tone({ f: f * 2, dur: .35, v: .07 }); tone({ f: f * 4, dur: .12, v: .04 }); },
  good() { [76, 81, 88].forEach((m, i) => { tone({ f: hz(m), dur: .34, v: .2, d: i * .085, type: 'triangle' }); tone({ f: hz(m + 12), dur: .2, v: .05, d: i * .085 }); }); },
  no() { tone({ f: 330, to: 262, dur: .18, v: .2, type: 'triangle' }); tone({ f: 262, to: 208, dur: .26, v: .2, type: 'triangle', d: .16 }); },
  win() { [[72, 0], [76, .12], [79, .24], [84, .36], [79, .52], [84, .64]].forEach(([m, d], i) => { tone({ f: hz(m), dur: i === 5 ? 1 : .26, v: .2, d, type: 'triangle' }); tone({ f: hz(m - 12), dur: i === 5 ? .9 : .22, v: .13, d, type: 'square', lp: 1400 }); }); [84, 88, 91, 96].forEach((m, i) => tone({ f: hz(m), dur: .8, v: .07, d: .72 + i * .06 })); noise({ f: 7000, dur: .5, v: .07, d: .64, ft: 'highpass' }); },
  sparkle() { for (let i = 0; i < 5; i++) tone({ f: hz(PENTA[5 + (i * 3) % 6]), dur: .3, v: .07, d: i * .055 }); },
  whoosh() { noise({ f: 400, to: 2400, dur: .28, v: .22, q: 1.4, a: .08 }); },
  swipe() { noise({ f: 2600, to: 700, dur: .16, v: .26, q: 2 }); },
  slice() { noise({ f: 5200, to: 1500, dur: .13, v: .3, q: 2 }); tone({ f: 1400, to: 520, dur: .12, v: .14, type: 'triangle' }); },
  splash() { noise({ f: 900, to: 300, dur: .45, v: .4, q: .8, a: .01 }); noise({ f: 3000, to: 900, dur: .3, v: .16, d: .04 }); for (let i = 0; i < 4; i++) tone({ f: 500 + Math.random() * 500, to: 1300, dur: .08, v: .08, d: .1 + i * .06 }); },
  plop() { tone({ f: 300, to: 900, dur: .13, v: .34 }); noise({ f: 1200, dur: .12, v: .16, d: .03 }); },
  drip() { tone({ f: 900, to: 1700, dur: .06, v: .12 }); },
  bubble() { tone({ f: 300 + Math.random() * 400, to: 900 + Math.random() * 500, dur: .1, v: .13 }); },
  boing() { tone({ f: 170, dur: .42, v: .3, type: 'triangle', path: [[420, .07], [220, .08], [380, .08], [260, .08], [330, .1]] }); },
  jump() { tone({ f: 260, to: 620, dur: .17, v: .24, type: 'triangle' }); },
  land() { tone({ f: 160, to: 90, dur: .12, v: .34 }); },
  crunch() { for (let i = 0; i < 3; i++) noise({ f: 1700 - i * 250, dur: .06, v: .3, q: 1.2, d: i * .075 }); },
  gulp() { tone({ f: 420, to: 150, dur: .16, v: .3 }); tone({ f: 170, to: 330, dur: .12, v: .24, d: .15 }); },
  slurp() { noise({ f: 700, to: 2600, dur: .38, v: .2, q: 5 }); },
  crack() { for (let i = 0; i < 5; i++) noise({ f: 2600 + Math.random() * 2500, dur: .03, v: .3, d: i * .035 + Math.random() * .02, q: 3 }); },
  click() { noise({ f: 2600, dur: .025, v: .3 }); tone({ f: 1500, dur: .03, v: .1, type: 'square' }); },
  tick() { tone({ f: 1250, dur: .03, v: .13, type: 'triangle' }); },
  flip() { noise({ f: 1500, to: 3600, dur: .1, v: .15 }); tone({ f: 600, to: 900, dur: .07, v: .1 }); },
  toot() { for (const f of [466, 587, 698]) tone({ f, dur: .5, v: .1, type: 'sawtooth', lp: 1900, hold: .36, a: .03 }); noise({ f: 1800, dur: .5, v: .06, a: .04 }); },
  chug(n) { noise({ f: n % 2 ? 700 : 1000, dur: .09, v: .13, q: 1.2 }); },
  bell() { for (const [k, v] of [[1, .22], [2.4, .1], [3.9, .06], [5.2, .03]]) tone({ f: 700 * k, dur: 1.3 / k + .2, v }); },
  ding() { tone({ f: 1568, dur: .8, v: .18 }); tone({ f: 3136, dur: .4, v: .05 }); },
  drum(i) { tone({ f: [120, 170, 230][i || 0], to: 60, dur: .22, v: .5 }); noise({ f: 900, dur: .05, v: .16 }); },
  clap() { for (let i = 0; i < 3; i++) noise({ f: 1500, dur: .05, v: .3, d: i * .014, q: 1.4 }); },
  trumpet() { [[67, 0, .14], [72, .15, .14], [76, .3, .34]].forEach(([m, d, dur]) => tone({ f: hz(m), dur: dur + .1, v: .15, d, type: 'sawtooth', lp: 1800, hold: dur * .8, a: .02 })); },
  guitar() { [52, 59, 64, 68, 71].forEach((m, i) => tone({ f: hz(m), dur: 1.1, v: .13, d: i * .03, type: 'triangle', lp: 2200 })); },
  shutter() { noise({ f: 3500, dur: .04, v: .34 }); noise({ f: 2200, dur: .05, v: .28, d: .09 }); },
  page() { noise({ f: 1600, to: 4200, dur: .22, v: .16, a: .05 }); },
  zap() { tone({ f: 1200, to: 200, dur: .2, v: .14, type: 'sawtooth', lp: 3000 }); },
  beep(i) { tone({ f: [660, 880, 990, 1320][(i || 0) % 4], dur: .09, v: .13, type: 'square', lp: 2600 }); },
  robot() { [660, 990, 740, 1180].forEach((f, i) => tone({ f, dur: .08, v: .12, type: 'square', lp: 2600, d: i * .08 })); },
  bonk() { tone({ f: 300, to: 110, dur: .16, v: .36, type: 'triangle' }); tone({ f: 1100, dur: .09, v: .1, d: .02 }); },
  tire() { tone({ f: 420, to: 150, dur: .5, v: .16, type: 'triangle', vib: [9, 25] }); },
  fall() { tone({ f: 900, to: 180, dur: .55, v: .16, type: 'triangle' }); },
  rise() { tone({ f: 220, to: 900, dur: .5, v: .15, type: 'triangle' }); },
  grow() { [0, 1, 2, 3, 4].forEach(i => tone({ f: hz(PENTA[i + 1]), dur: .16, v: .12, d: i * .06, type: 'triangle' })); },
  fizz() { noise({ f: 5000, to: 2500, dur: .5, v: .15, ft: 'highpass' }); },
  fire() { noise({ f: 420, dur: .3, v: .16, q: .7 }); },
  flush() { noise({ f: 1400, to: 260, dur: 1.4, v: .34, q: .9, a: .1 }); tone({ f: 300, to: 90, dur: .5, v: .14, d: .95, vib: [12, 40] }); },
  rocket() { noise({ f: 160, to: 900, dur: 2.2, v: .6, q: .6, a: .4 }); tone({ f: 60, to: 190, dur: 2, v: .22, type: 'sawtooth', lp: 500, a: .3 }); },
  motor() { tone({ f: 90, dur: .3, v: .12, type: 'sawtooth', lp: 600, vib: [30, 14] }); },
  ratchet() { for (let i = 0; i < 4; i++) noise({ f: 2400, dur: .018, v: .22, d: i * .05 }); },
  blow() { noise({ f: 600, dur: .5, v: .18, q: .8, a: .1 }); },
  squeak() { tone({ f: 1500, to: 2100, dur: .1, v: .13 }); tone({ f: 1900, to: 1500, dur: .1, v: .12, d: .1 }); },
  giggle() { for (let i = 0; i < 5; i++) tone({ f: 620 + (i % 2) * 130 + i * 18, to: 760 + (i % 2) * 120, dur: .08, v: .14, d: i * .095, type: 'triangle' }); },
  yum() { tone({ f: 260, dur: .4, v: .2, type: 'triangle', path: [[330, .14], [250, .2]] }); },
  yuck() { tone({ f: 240, to: 130, dur: .45, v: .2, type: 'sawtooth', lp: 800, vib: [16, 24] }); },
  ouch() { tone({ f: 700, to: 420, dur: .22, v: .2, type: 'triangle' }); },
  snore() { noise({ f: 240, to: 420, dur: .9, v: .2, q: 2, a: .4 }); },
  oh() { tone({ f: 480, to: 300, dur: .4, v: .18, type: 'triangle' }); },
  ooh() { tone({ f: 300, to: 560, dur: .4, v: .16, type: 'triangle' }); },
  kiss() { noise({ f: 2800, to: 1400, dur: .07, v: .2, q: 5 }); tone({ f: 900, to: 1500, dur: .06, v: .1, d: .03 }); },
  engine() { tone({ f: 80, to: 170, dur: .5, v: .16, type: 'sawtooth', lp: 700, vib: [24, 10] }); },
  horn() { for (const f of [392, 494]) tone({ f, dur: .26, v: .13, type: 'square', lp: 1600, hold: .18 }); },
  firework() { noise({ f: 700, to: 160, dur: .4, v: .3, q: .7 }); for (let i = 0; i < 8; i++) noise({ f: 3800 + Math.random() * 3000, dur: .025, v: .12, d: .1 + i * .05 + Math.random() * .04, q: 3 }); },
  count(i) { tone({ f: i ? 523 : 1046, dur: i ? .16 : .6, v: .24, type: 'triangle' }); }
};
// ---------------------------------------------------------------- animal voices
const VOX = {
  cow() { tone({ f: 150, dur: .95, v: .28, type: 'sawtooth', lp: 420, lp2: 900, path: [[178, .3], [140, .6]], a: .08, hold: .6 }); },
  cat() { tone({ f: 520, dur: .55, v: .17, type: 'sawtooth', lp: 1500, q: 3, path: [[840, .16], [470, .36]], a: .04 }); },
  dog() { for (const d of [0, .22]) { tone({ f: 330, to: 170, dur: .14, v: .32, type: 'sawtooth', lp: 1100, d }); noise({ f: 900, dur: .06, v: .16, d }); } },
  duck() { for (const d of [0, .2, .38]) tone({ f: 330, to: 270, dur: .14, v: .22, type: 'sawtooth', lp: 1500, q: 6, ft: 'bandpass', d, vib: [60, 60] }); },
  frog() { for (const d of [0, .24]) tone({ f: 170, to: 260, dur: .2, v: .32, type: 'square', lp: 900, q: 4, vib: [42, 60], d }); },
  pig() { for (const d of [0, .2]) { noise({ f: 480, to: 760, dur: .16, v: .4, q: 5, d }); tone({ f: 160, to: 220, dur: .15, v: .16, type: 'sawtooth', lp: 700, d }); } },
  sheep() { tone({ f: 330, dur: .8, v: .2, type: 'sawtooth', lp: 1200, vib: [9, 34], a: .05, hold: .5 }); },
  lion() { tone({ f: 110, dur: 1, v: .3, type: 'sawtooth', lp: 500, lp2: 900, vib: [24, 22], a: .15, path: [[140, .4], [70, .6]] }); noise({ f: 340, dur: 1, v: .34, q: .8, a: .2 }); },
  tiger() { VOX.lion(); },
  bear() { tone({ f: 95, dur: .7, v: .3, type: 'sawtooth', lp: 420, vib: [20, 14], a: .1 }); noise({ f: 260, dur: .6, v: .2, a: .1 }); },
  owl() { for (const [d, dur] of [[0, .22], [.34, .5]]) tone({ f: 390, to: 350, dur, v: .3, d, a: .05 }); },
  bird() { for (let i = 0; i < 4; i++) tone({ f: 2300 + (i % 2) * 500, to: 3100, dur: .08, v: .12, d: i * .11 }); },
  chick() { for (let i = 0; i < 3; i++) tone({ f: 2100, to: 2900, dur: .08, v: .14, d: i * .14 }); },
  mouse() { for (let i = 0; i < 3; i++) tone({ f: 2700, to: 3300, dur: .06, v: .1, d: i * .1 }); },
  monkey() { for (let i = 0; i < 5; i++) tone({ f: i % 2 ? 720 : 430, to: i % 2 ? 860 : 500, dur: .11, v: .2, type: 'triangle', d: i * .12 }); },
  elephant() { tone({ f: 380, dur: .9, v: .2, type: 'sawtooth', lp: 2200, vib: [26, 40], path: [[720, .18], [660, .4], [420, .3]], a: .03 }); },
  penguin() { for (const d of [0, .2]) tone({ f: 520, to: 380, dur: .16, v: .2, type: 'square', lp: 1300, q: 3, d, vib: [38, 50] }); },
  bunny() { tone({ f: 1250, to: 1700, dur: .08, v: .12 }); tone({ f: 1400, to: 1900, dur: .08, v: .12, d: .11 }); },
  fox() { for (const d of [0, .2, .4]) tone({ f: 720, to: 420, dur: .13, v: .18, type: 'sawtooth', lp: 1800, d }); },
  panda() { tone({ f: 260, dur: .5, v: .2, type: 'sawtooth', lp: 900, vib: [14, 26] }); }, koala() { VOX.bear(); }, raccoon() { VOX.fox(); }, giraffe() { tone({ f: 200, to: 160, dur: .5, v: .2, type: 'triangle' }); },
  zebra() { for (let i = 0; i < 4; i++) tone({ f: 620 + i * 60, to: 480, dur: .1, v: .16, type: 'sawtooth', lp: 1500, d: i * .11 }); },
  alien() { tone({ f: 500, dur: .6, v: .2, path: [[1200, .15], [400, .15], [1500, .2]], vib: [18, 80] }); },
  bee() { tone({ f: 210, dur: .7, v: .16, type: 'sawtooth', lp: 1100, vib: [22, 24], a: .1 }); }
};
// How much louder each sound must be played so that they all sound equally strong on a small tablet speaker.
// Measured: the loudest 1/20 second of every sound, without the bass that such a speaker cannot play.
const LEVEL = {
  FX: { tap: 1.8, pop: 1.9, pick: 2.1, drop: 3.2, snap: 1.9, note: 1.3, midi: 1.8, good: 2.2, no: 3.4, swipe: 4.1, whoosh: 9, sparkle: 4.9, slice: 3.1, plop: 1.9, splash: 3.6, win: 1.3, drip: 3.1, bubble: 4.9, boing: 2.8, jump: 3.4, land: 3.8, crunch: 9, gulp: 1.7, slurp: 9, tick: 4.9, click: 3.7, crack: 6.3, flip: 3.1, chug: 9, toot: 1.9, bell: 0.9, ding: 1.2, clap: 6.7, shutter: 6.5, page: 4.5, drum: 2.1, trumpet: 2.3, beep: 3.3, zap: 3.7, guitar: 1.4, bonk: 2.2, robot: 3.7, tire: 2.3, fall: 2, rise: 4.4, grow: 3.9, fire: 7.9, fizz: 2.1, motor: 5.2, blow: 8.2, squeak: 2.2, flush: 2.7, ratchet: 9, rocket: 3.4, yum: 3, giggle: 4.8, ouch: 2.2, yuck: 2.9, oh: 2.1, ooh: 3.2, snore: 9, horn: 1.2, kiss: 6, engine: 3.4, count: 1.3, firework: 2.6 },
  VOX: { cat: 2.4, cow: 2, dog: 3, duck: 9, frog: 1.9, pig: 7.9, sheep: 1.8, bird: 5.3, mouse: 7.2, owl: 1.3, bear: 3.5, lion: 2.7, tiger: 2.6, chick: 4.6, monkey: 3.5, bunny: 5.3, elephant: 2, penguin: 2, fox: 4.2, panda: 3, raccoon: 4.2, giraffe: 5.2, koala: 3.4, zebra: 5.3, alien: 1.5, bee: 3.7 }
};
function sound(kind, name, a) { const set = kind === 'VOX' ? VOX : FX; boost = LEVEL[kind][name] || 1; try { set[name](a); } finally { boost = 1; } }
export const sfx = {};
for (const k in FX) sfx[k] = a => { if (settings.sfx && ac && ac.state === 'running') sound('FX', k, a); };
export function cry(kind) { if (settings.sfx && ac && ac.state === 'running') { if (VOX[kind]) sound('VOX', kind); else sound('FX', 'giggle'); } }

// ---------------------------------------------------------------- music: tiny step sequencer
// Melody: eight steps a bar. 1-7 = scale notes, a-g = the same an octave up, "-" hold, "." rest.
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const SONGS = {
  map: { key: 60, bpm: 112, inst: 'marimba', style: 'bounce', ch: '1 4 5 1 6 4 5 1', mel: '5-3.5-3. 6-4.6--- 7-5.2-5. 3-2.1--- a-7.6-3. 6-4.6-a. 7-5.6-7. a---5.1.' },
  town: { key: 65, bpm: 94, inst: 'pluck', style: 'bossa', ch: '1 6 2 5 1 6 4 5', mel: '3..5..3. 1..3..6. 2..4..6. 5..4..2. 3..5..a. 6..5..3. 4..6..a. 7..5..2.' },
  school: { key: 67, bpm: 116, inst: 'flute', style: 'bounce', ch: '1 1 4 1 5 1 5 1', mel: '1.3.5.3. 1.3.5--- 6.4.6.a. 5---3... 2.4.5.4. 3.5.a.5. 7.6.5.4. 3-2-1---' },
  bricks: { key: 62, bpm: 104, inst: 'pluck', style: 'arp', ch: '1 5 6 4 1 5 4 1', mel: '3-5-a--- 7-5-2--- a-6-3-6- 4--6a--- 5-3-5-a- 7-b-7-5- 6-4-6-a- a---....' },
  ice: { key: 70, bpm: 100, inst: 'bell', style: 'arp', ch: '1 6 4 5 1 6 4 5', mel: '5..3..5. a...6... 6..4..6. 5-----.. 3..5..a. c...a... b..a..6. 7-----..' },
  train: { key: 67, bpm: 122, inst: 'whistle', style: 'train', ch: '1 1 4 4 1 1 5 1', mel: '5.5.6.5. 3---1... 6.6.a.6. 4---6... 5.5.6.5. a---5... 7.6.5.2. 1---....' },
  robot: { key: 60, bpm: 118, inst: 'square', style: 'arp', ch: '1 4 1 5 1 4 5 1', mel: '1.1.3.5. 4.4.6--- 5.3.1.3. 2.2.5--- 1.1.3.5. 6.6.a--- 7.5.6.7. a---....' },
  monster: { key: 63, bpm: 108, inst: 'marimba', style: 'funk', ch: '1 4 1 5 1 4 5 1', mel: '1..3.5.3 4..6.4.. 5..3.1.3 2..5.2.. 1..3.5.a 6..4.6.. 7.5.6.7. a...1...' },
  roly: { key: 65, bpm: 106, inst: 'pluck', style: 'bounce', ch: '1 4 1 5 6 4 5 1', mel: '3.1.3.5. 6-4-6--- 5.3.1.3. 2-5-2--- 6.3.6.a. 6-4-6--- 7.6.5.4. 3-2-1---' },
  leaf: { key: 62, bpm: 92, inst: 'marimba', style: 'arp', ch: '1 5 4 5 1 6 4 5', mel: '5--3--2- 2---5--- 6--4--6- 5-----.. 3--5--a- 6---3--- 4--6--4- 2---5---' },
  workshop: { key: 67, bpm: 124, inst: 'square', style: 'funk', ch: '1 6 2 5 1 6 5 1', mel: '5.3.5.3. a.6.a... 6.4.2.4. 5---2... 3.5.a.5. 6.3.6... 7.5.2.5. 1---....' }
};
let song = null, timer = 0, stepAt = 0, stepN = 0, duckT = 0;
const INST = {
  marimba(f, t, d, v) { tone({ f, at: t, dur: .5, v: v * .9, bus: busMusic }); tone({ f: f * 4, at: t, dur: .09, v: v * .22, bus: busMusic }); },
  pluck(f, t, d, v) { tone({ f, at: t, dur: .55, v: v * .8, type: 'triangle', lp: 2600, lp2: 500, bus: busMusic }); },
  bell(f, t, d, v) { tone({ f, at: t, dur: 1.1, v: v * .55, bus: busMusic }); tone({ f: f * 2.76, at: t, dur: .4, v: v * .13, bus: busMusic }); },
  flute(f, t, d, v) { tone({ f, at: t, dur: d + .12, v: v * .6, a: .04, hold: d * .7, vib: [5, 3], bus: busMusic }); },
  whistle(f, t, d, v) { tone({ f: f * 2, at: t, dur: d + .1, v: v * .36, a: .03, hold: d * .7, vib: [6, 8], bus: busMusic }); },
  square(f, t, d, v) { tone({ f, at: t, dur: Math.min(d, .3) + .1, v: v * .34, type: 'square', lp: 1500, lp2: 700, bus: busMusic }); }
};
function degree(key, n) { return key + 12 * Math.floor((n - 1) / 7) + MAJOR[(n - 1) % 7]; }
function playStep(s, n, t, len) {
  const bars = s.ch.split(' '), mel = s.mel.split(' '), bar = Math.floor(n / 8) % bars.length, st = n % 8, ch = +bars[bar], round = Math.floor(n / 8 / bars.length) % 4;
  const root = degree(s.key - 24, ch), third = degree(s.key - 12, ch + 2), fifth = degree(s.key - 12, ch + 4), low = degree(s.key - 12, ch);
  // melody rests every fourth time round, so the tune breathes
  if (round !== 3) { const m = mel[bar % mel.length][st]; if (m && m !== '.' && m !== '-') { let k = 1; while (st + k < 8 && mel[bar % mel.length][st + k] === '-') k++; const n2 = m >= 'a' ? m.charCodeAt(0) - 96 + 7 : +m; INST[s.inst](hz(degree(s.key, n2)), t, k * len, .3); } }
  const bass = (f, v) => tone({ f: hz(f), at: t, dur: .34, v: v || .34, type: 'triangle', lp: 700, bus: busMusic });
  const pl = (f, v) => tone({ f: hz(f), at: t, dur: .26, v: v || .1, type: 'triangle', lp: 1800, bus: busMusic });
  const hat = v => noise({ f: 7500, at: t, dur: .035, v, ft: 'highpass', bus: busMusic });
  const kick = v => tone({ f: 120, to: 45, at: t, dur: .13, v, bus: busMusic });
  if (s.style === 'bounce') { if (st === 0) { bass(root); kick(.3); } if (st === 4) { bass(degree(s.key - 24, ch + 4)); kick(.22); } if (st % 4 === 2) { pl(low); pl(third); pl(fifth); } hat(st % 2 ? .05 : .025); }
  else if (s.style === 'bossa') { if (st === 0 || st === 3) bass(root); if (st === 4 || st === 7) bass(degree(s.key - 24, ch + 4), .26); if (st === 1 || st === 3 || st === 6) { pl(third, .09); pl(fifth, .09); } hat(st % 2 ? .04 : .02); }
  else if (s.style === 'train') { if (st % 4 === 0) bass(st ? degree(s.key - 24, ch + 4) : root); if (st % 4 === 2) { pl(low); pl(third); pl(fifth); } hat(st % 2 === 0 ? .07 : .035); if (st % 4 === 2) noise({ f: 1800, at: t, dur: .07, v: .08, bus: busMusic }); }
  else if (s.style === 'funk') { if (st === 0 || st === 3 || st === 6) bass(st === 6 ? degree(s.key - 24, ch + 4) : root); if (st === 0 || st === 4) kick(.3); if (st === 2 || st === 6) { noise({ f: 1700, at: t, dur: .06, v: .1, bus: busMusic }); pl(third, .08); pl(fifth, .08); } hat(st % 2 ? .045 : .02); }
  else { const a = [low, fifth, low + 12, fifth, third, fifth, low + 12, fifth][st]; pl(a, .1); if (st === 0) bass(root, .3); if (st === 4) bass(degree(s.key - 24, ch + 4), .2); if (st % 4 === 0) kick(.14); }
}
function pump() {
  if (!ac || !song || ac.state !== 'running' || !settings.music) return;
  const s = SONGS[song], len = 60 / s.bpm / 2;
  if (stepAt < ac.currentTime - .3) stepAt = ac.currentTime + .06;
  while (stepAt < ac.currentTime + .4) { playStep(s, stepN++, stepAt, len); stepAt += len; }
}
function startSong(id) { song = id; stepN = 0; stepAt = ac ? ac.currentTime + .15 : 0; if (!timer) timer = setInterval(pump, 110); }
export function music(id) { if (id === song) return; startSong(id); }
export function musicLevel(v) { if (busMusic) busMusic.gain.setTargetAtTime(v, ac.currentTime, .12); }

// ---------------------------------------------------------------- narrator
let index = {}, pack = null, voiceSrc = null, speakUntil = 0, speakSeed = 0, listeners = [];
const decoded = new Map();
export async function loadVoice() {
  try { index = await (await fetch('assets/voice/index.json')).json(); pack = await (await fetch('assets/voice/voice.bin')).arrayBuffer(); } catch (e) { index = {}; }
}
export const hasLine = t => !!index[t];
export const onSay = fn => listeners.push(fn);
export const speaking = () => clock.t < speakUntil;
// 0..1, for moving a talking character's mouth
export const mouth = () => (speaking() ? Math.max(0, Math.sin(clock.t * 19 + speakSeed) * .55 + Math.sin(clock.t * 31) * .3 + .25) : 0);
export function stopVoice() {
  if (voiceSrc) { try { voiceSrc.stop(); } catch (e) { /* already ended */ } voiceSrc = null; }
  if (window.speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel();
  speakUntil = 0;
}
function clip(key, then) {
  const m = index[key]; if (!m || !pack || !ac) return false;
  const b = decoded.get(key); if (b) { then(b); return true; }
  const ok = buf => { if (decoded.size > 48) decoded.delete(decoded.keys().next().value); decoded.set(key, buf); then(buf); };
  const p = ac.decodeAudioData(pack.slice(m[0], m[0] + m[1]), ok, () => {});
  if (p && p.catch) p.catch(() => {});
  return true;
}
let turn = 0;
function playClip(key) {
  const my = ++turn;
  return clip(key, buf => { if (my !== turn) return; const s = ac.createBufferSource(); s.buffer = buf; s.connect(busVoice); s.start(); voiceSrc = s; });
}
let tabletVoice;
function findTabletVoice() {
  if (!window.speechSynthesis) return null;
  const v = speechSynthesis.getVoices().filter(q => /^en/i.test(q.lang) && q.localService !== false);
  return v.find(q => /samantha|karen|female|google us/i.test(q.name)) || v.find(q => /en.US/i.test(q.lang)) || v[0] || null;
}
function speakTablet(text) {
  tabletVoice = tabletVoice || findTabletVoice(); if (!tabletVoice) return false;
  const u = new SpeechSynthesisUtterance(text); u.voice = tabletVoice; u.lang = tabletVoice.lang; u.rate = .95; u.pitch = 1.15;
  speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
}
// Speak a line. The promise resolves when it is finished (on the game clock, so it works muted too).
export function say(text, o) {
  o = o || {};
  if (!text) return wait(0);
  stopVoice();
  const m = index[text], dur = m ? m[2] / 1000 : .5 + text.length * .065;
  if (!o.quiet) for (const f of listeners) f(text, dur, o);
  if (!settings.voice) return wait(Math.min(dur, 2.2) * .7);
  if (!((settings.tablet && !o.clip && speakTablet(text)) || playClip(text)) && !o.clip) speakTablet(text);
  speakUntil = clock.t + dur; speakSeed = text.length;
  if (ac) { musicLevel(.13); clearTimeout(duckT); duckT = setTimeout(() => musicLevel(.3), dur * 1000 + 250); }
  return wait(dur + .12);
}
export async function sayAll(list) { for (const t of list) await say(t); }
export function saveAudioSettings() { store.saveSettings(); if (!settings.voice) stopVoice(); }

// Used by the automated checks: render any sound off-line and return its samples (it starts after a quarter of a second).
export async function renderOffline(sec, fn) {
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new OC(1, Math.round((sec + .25) * 44100), 44100), own = {};
  const as = f => { const keep = [ac, master, busMusic, busSfx, busVoice, noiseBuf]; ac = off; if (own.b) [master, busMusic, busSfx, busVoice, noiseBuf] = own.b; f(); own.b = [master, busMusic, busSfx, busVoice, noiseBuf]; [ac, master, busMusic, busSfx, busVoice, noiseBuf] = keep; };
  as(() => build(off, off.destination)); off.suspend(.25).then(() => { as(() => fn({ FX, VOX, sound, SONGS, playStep, step: s => 60 / SONGS[s].bpm / 2, voice: k => { const b = decoded.get(k); if (b) { const n = off.createBufferSource(); n.buffer = b; n.connect(busVoice); n.start(); } }, duck: () => { busMusic.gain.value = .13; } })); off.resume(); });
  return (await off.startRendering()).getChannelData(0).slice(Math.round(.25 * 44100));
}
