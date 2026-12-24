// Optional play-time limit, set by a grown-up. When time is up the islands go to sleep, but only between levels, never in the middle of one.
import { TAU, circ, oval, pen, sprite, put, glow, vgrad, clamp, lerp } from './core/draw.js';
import { W, view, clock, hooks, stage, layers, go } from './core/engine.js';
import { ui } from './core/ui.js';
import { critter, zzz } from './core/critters.js';
import { cloud, stars, moonFace, backdrop, bloom, tuft } from './core/scenery.js';
import { sfx, say, music } from './core/audio.js';
import { store, settings } from './core/store.js';

const SOON = 'Two more minutes. Then the islands go to sleep.', BYE = 'The islands are sleeping now. Time for a little rest. See you soon!';
export const lines = () => [SOON, BYE];
const BREAK = 40 * 60 * 1000; // a pause of 40 minutes gives a fresh start
let used = 0, saved = 0, told = false;
const now = () => Date.now();
{ const p = store.get('playtime', null); if (p && now() - p.at < BREAK && now() >= p.at) used = p.used; }
const keep = () => { saved = used; store.set('playtime', { used: Math.round(used), at: now() }); };
export const leftMinutes = () => Math.max(0, Math.ceil(settings.limit - used / 60));
export const restart = () => { used = 0; told = false; keep(); };
export const more = min => { used = Math.max(0, settings.limit * 60 - min * 60); told = true; keep(); };
const due = () => settings.limit > 0 && used >= settings.limit * 60;
let toHome = null;
export function watchTime(home) {
  toHome = home; hooks.scene = name => (due() && name !== 'rest' ? rest() : null);
  layers.push({ update(dt) {
    if (stage.name === 'rest' || stage.name === 'home') { if (stage.name === 'home' && due()) go(() => rest(), { col: '#2b2f7a', name: 'rest' }); if (stage.name === 'rest') return; }
    used += dt; if (used - saved > 15) { if (now() - (store.get('playtime', { at: now() }).at) > BREAK) { used = 0; told = false; } keep(); }
    if (settings.limit > 0 && !told && used > settings.limit * 60 - 120) { told = true; if (!ui.partying) say(SOON); }
    if (settings.limit > 0 && used > settings.limit * 60 + 240) go(() => rest(), { col: '#2b2f7a', name: 'rest' }); // free play has no levels, so give four extra minutes
  } });
}
function rest() {
  let hold = 0, held = false; const g = () => [view.r - 60, view.y + 60]; const pals = [['bear', 430, 1.05], ['bunny', 560, .8], ['frog', 668, .72], ['cat', 776, .85]];
  return {
    enter() { music('leaf'); ui.capY = () => view.y + 150; say(BYE); },
    update(dt) { hold = held ? hold + dt / 1.8 : Math.max(0, hold - dt * 3); if (hold >= 1) { held = false; hold = 0; sfx.good(); more(10); go(() => toHome(), { col: '#5bc4f5', name: 'home' }); } },
    draw(c) {
      const t = clock.t; backdrop(c, 'rest', q => { q.fillStyle = vgrad(q, view.y, view.b, '#1c1f5c', '#3b3f9c', '#7a6cc8'); q.fillRect(view.x - 2, view.y - 2, view.w + 4, view.h + 4); }); stars(c, t, 90, view.b - 200, 5); moonFace(c, 920, 190, 74);
      for (let i = 0; i < 7; i++) cloud(c, view.x + ((i * 260 + t * 5) % (view.w + 400)) - 200, view.b - 26 + (i % 2) * 22, 1.5, .28, i % 2);
      const y = 596 + Math.sin(t * .8) * 6; put(c, sprite('restisle', 760, 330, q => { const P = pen(q); q.translate(0, -60); P.p('M -330 0 C -300 80 -210 120 -150 160 C -90 200 -30 214 0 216 C 60 210 110 190 160 154 C 220 116 300 76 330 0 Z', '#6d5aa8'); P.e(0, 0, 344, 58, '#4f9a86'); }), W / 2, y + 60); for (const [x, s] of [[330, 1], [860, .9], [700, .8]]) tuft(c, x, y + 8, s, '#3b7d6c'); bloom(c, 384, y + 20, .8, '#c7b6ff'); bloom(c, 846, y + 24, .8, '#ffb9dc');
      pals.forEach(([k, x, s], i) => { critter(c, k, x, y + 8, s, { t: t * .4 + i, mood: 'sleepy', pose: 'sit', seed: i }); zzz(c, x + 44 * s, y - 118 * s, t + i * .8, .8); });
      const p = g(); circ(c, p[0], p[1], 34, 'rgba(255,255,255,.16)'); c.lineWidth = 8; c.strokeStyle = '#ffe45c'; c.beginPath(); c.arc(p[0], p[1], 38, -TAU / 4, -TAU / 4 + TAU * clamp(hold, 0, 1)); c.stroke(); gearIcon(c, p[0], p[1], .5, 'rgba(255,255,255,.85)');
    },
    down(p) { const q = g(); held = Math.hypot(p.x - q[0], p.y - q[1]) < 54; }, up() { held = false; }
  };
}
export function gearIcon(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = (i % 4 < 2 ? 34 : 25); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.moveTo(11, 0); c.arc(0, 0, 11, 0, TAU, true); c.fill(); c.restore(); }
export { glow, oval, lerp };
