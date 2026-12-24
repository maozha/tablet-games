// Presents! At three points of every game (after the third level, half-way and at the end) the hero gets something special to wear.
// This file knows what everybody gets and paints it. The heroes themselves put it on: critter(), beep(), monster(), roly(), engine().
import { TAU, INK, pen, sprite, put, circ, oval, light, dark, alpha, vgrad, glow, clay, rrPath, starPath, svg } from './draw.js';
import { prop } from './props.js';
import { store } from './store.js';

const SAY = { wand: 'A magic star wand!', rainbow: 'A rainbow cape!', crown: 'A golden crown!', hammer: 'A golden hammer!', cape: 'A superhero cape!', scarf: 'A rainbow scarf!', jet: 'A jet pack!', flags: 'Party flags!', wheels: 'Golden wheels!', wings: 'Butterfly wings!', bowtie: 'A big bow tie!', garland: 'A flower crown!', bow: 'A pretty bow!', wrench: 'A golden wrench!' };
const LOOK = 'Look, a present! Tap it!', ALL = 'You finished them all! What a champion!';
// game: [number of levels, first, second, third present]
export const GIFTS = { school: [8, 'wand', 'rainbow', 'crown'], bricks: [12, 'hammer', 'cape', 'crown'], ice: [12, 'scarf', 'jet', 'crown'], train: [24, 'flags', 'wheels', 'crown'], robot: [30, 'cape', 'wings', 'crown'], monster: [24, 'bowtie', 'wings', 'crown'], roly: [24, 'garland', 'cape', 'crown'], leaf: [24, 'bow', 'wings', 'crown'], workshop: [20, 'wrench', 'jet', 'crown'] };
export const lines = () => Object.keys(SAY).map(k => SAY[k]).concat([LOOK, ALL]);
const NONE = [], wearing = {};
const opened = id => (store.get(id, null) || {}).gifts || 0;
// Everything the hero of this game owns by now.
export function gearOf(id) { const n = opened(id), k = id + n; return n ? wearing[k] || (wearing[k] = (GIFTS[id] || NONE).slice(1, n + 1)) : NONE; }
// Is there a new present after the level that was just finished?
export const stops = n => [3, Math.ceil(n / 2) + (n < 10 ? 1 : 0), n];
export function giftFor(id) { const p = store.get(id, null), G = GIFTS[id]; if (!p || !G) return null; const d = Object.keys(p.done || {}).length, o = p.gifts || 0; return o < 3 && d >= stops(G[0])[o] ? { id, key: G[o + 1], look: LOOK, say: SAY[G[o + 1]], last: o === 2, all: ALL } : null; }
export function unwrap(g) { const p = store.get(g.id, { done: {} }); p.gifts = (p.gifts || 0) + 1; store.set(g.id, p); }

// ---------------------------------------------------------------- painters
const RB = ['#ff5d73', '#ff9b38', '#ffd43b', '#5fce62', '#46a6f5', '#a06cf5'];
const rainbowAcross = (c, w) => { const g = c.createLinearGradient(-w, 0, w, 0); RB.forEach((k, i) => g.addColorStop(i / 5, k)); return g; };
// A cape that flutters behind the back; (0, 0) = the feet of a hero whose shoulders are at y = -86.
export function cape(c, k, t, seed, edge) {
  const a = Math.sin(t * 3.1 + seed) * 5, b = Math.cos(t * 2.4 + seed) * 4;
  c.beginPath(); c.moveTo(-26, -86); c.lineTo(26, -86); c.bezierCurveTo(42, -62, 54 + a, -36, 63 + a * 1.5, -9); c.quadraticCurveTo(41 + b, 0 - a * .5, 21, -10 + b); c.quadraticCurveTo(0, 2 + a * .6, -21, -10 - b); c.quadraticCurveTo(-41 + b, 0 + a * .5, -63 + a * 1.5, -9); c.bezierCurveTo(-54 + a, -36, -42, -62, -26, -86); c.closePath();
  c.fillStyle = k === 'rainbow' ? rainbowAcross(c, 62) : vgrad(c, -86, 0, light(k, .12), dark(k, .28)); c.fill(); c.lineWidth = 3; c.strokeStyle = edge || (k === 'rainbow' ? '#fff6d0' : light(k, .4)); c.lineJoin = 'round'; c.stroke();
}
// Big butterfly wings that open and close slowly.
export function wings(c, x, y, s, t, fast) {
  const f = .84 + Math.sin(t * (fast ? 11 : 3.2)) * .16;
  for (const k of [-1, 1]) { c.save(); c.translate(x, y); c.scale(k * f * s, s); put(c, sprite('g-wing', 130, 170, q => {
    q.translate(-58, 0); const P = pen(q), A = 'M 0 6 C 8 -58 74 -92 104 -64 C 122 -36 74 4 0 14 Z', B = 'M 0 10 C 44 10 92 26 86 60 C 76 92 18 66 0 22 Z';
    P.p(A, '#7d5af0', { d: 4 }).p(B, '#7d5af0', { d: 4 }); P.at(7, -1, 0, .84, z => z.p(A, '#ff8fd0', { d: 3 })).at(7, 5, 0, .82, z => z.p(B, '#ffc26b', { d: 3 }));
    P.e(74, -50, 14, 12, '#fff3b0', { d: 2 }).fe(74, -50, 6.5, 5.6, '#7d5af0').e(48, -24, 8, 7, '#a8ecff', { d: 1.6 }).e(58, 48, 11, 10, '#a8ecff', { d: 2 }).fe(58, 48, 5, 4.6, '#7d5af0').fe(34, 32, 5, 4.4, '#fff'); for (const [a, b, r] of [[92, -34, 3], [58, -66, 3], [26, -18, 3], [76, 34, 3]]) P.fe(a, b, r, r, 'rgba(255,255,255,.9)');
  }, s * 1.2), 58, 0); c.restore(); }
}
// Two little rockets on the back. `go` = 0..1 how strong the flames are.
export function jet(c, x, y, s, t, go) {
  c.save(); c.translate(x, y); c.scale(s, s);
  for (const k of [-1, 1]) {
    const f = (go === undefined ? .45 : go) * (.85 + Math.sin(t * 43 + k * 2) * .2); if (f > .05) { glow(c, k * 38, 40, 34 * f + 8, '#ffb52e', .7); oval(c, k * 38, 34 + 14 * f, 8, 18 * f + 3, '#ff7a2e'); oval(c, k * 38, 32 + 9 * f, 4.6, 11 * f + 2, '#fff3b0'); }
    c.save(); c.translate(k * 38, 0); c.rotate(k * .08); put(c, sprite('g-jet', 60, 110, q => { const P = pen(q); P.p('M -9 26 L 9 26 L 13 38 L -13 38 Z', '#7a86a8', { d: 2 }).p('M -16 28 L -16 -18 C -16 -34 -8 -44 0 -50 C 8 -44 16 -34 16 -18 L 16 28 Z', '#ff5d73', { d: 4 }).p('M -14 -24 C -12 -36 -6 -44 0 -50 C 6 -44 12 -36 14 -24 Z', '#ffd43b', { d: 3 }).fr(-16, -4, 32, 9, 0, '#ffffff').fr(-16, 12, 32, 4, 0, 'rgba(255,255,255,.75)').e(0, -14, 6, 6, '#8fe0ff', { d: 1.4 }).fe(-9, -6, 3, 12, 'rgba(255,255,255,.45)'); }, s * 1.2), 0, 0); c.restore();
  }
  c.restore();
}
// A twinkle that jumps from place to place.
export function twinkle(c, x, y, r, t, col) { const u = Math.abs(Math.sin(t)); if (u < .25) return; c.save(); c.translate(x, y); c.rotate(t * .4); const k = r * (u - .25) / .75; c.fillStyle = col || '#fff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, q = i % 2 ? k * .24 : k; if (i) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(q, 0); } c.closePath(); c.fill(); c.restore(); }
export function crown(c, x, y, size, t, rot) {
  put(c, sprite('g-crown', 120, 110, q => { const P = pen(q); P.p('M -44 30 L -50 -20 C -42 -13 -33 -5 -25 -1 C -20 -14 -8 -32 0 -42 C 8 -32 20 -14 25 -1 C 33 -5 42 -13 50 -20 L 44 30 C 20 39 -20 39 -44 30 Z', '#ffc61e', { d: 4 }).p('M -45 22 C -20 32 20 32 45 22 L 44 34 C 20 43 -20 43 -44 34 Z', '#ffe07a', { d: 2.4 }); P.e(0, 10, 8, 10, '#ff4d6d', { d: 2 }).e(-25, 11, 6, 7.5, '#46a6f5', { d: 1.8 }).e(25, 11, 6, 7.5, '#4ecb71', { d: 1.8 }); for (const [a, b] of [[0, -44], [-51, -22], [51, -22]]) P.e(a, b, 7, 7, '#fff0a8', { d: 1.8 }); P.fe(-2.5, 6, 2.4, 3, 'rgba(255,255,255,.85)'); }, size / 90), x, y, size / 100, rot || 0);
  const n = Math.floor(t / 1.1) % 4, p = [[-50, -22], [0, -44], [50, -22], [12, 6]][n]; twinkle(c, x + p[0] * size / 100, y + p[1] * size / 100, size * .2, (t / 1.1 % 1) * Math.PI);
}
// Tools for the hand; the grip is at (0, 0) and the tool points up.
export function tool(c, key, t, s) {
  if (key === 'wand') { put(c, sprite('g-wandstick', 20, 80, q => pen(q).l('M 0 34 L 0 -30', 6.5, '#8f6cf5').l('M 0 20 L 0 -6', 6.5, '#ffffff').l('M -1.6 34 L -1.6 -30', 1.8, 'rgba(255,255,255,.5)'), s), 0, -24); const k = 1 + Math.sin(t * 5) * .08; glow(c, 0, -66, 36, '#ffe45c', .75); put(c, sprite('g-wandstar', 60, 60, q => pen(q).s(0, 0, 24, '#ffd43b', { inner: .54, d: 3 }).fe(-6, -7, 4.5, 3, 'rgba(255,255,255,.9)', -.5), s), 0, -66, k, Math.sin(t * 1.7) * .2); for (let i = 0; i < 3; i++) { const u = (t * .7 + i / 3) % 1; twinkle(c, Math.sin(i * 2.4 + t) * 22, -66 + 30 * u, 7, u * Math.PI, '#fff3b0'); } }
  if (key === 'hammer') put(c, sprite('g-hammer', 80, 100, q => pen(q).r(-4.5, -40, 9, 74, 4.5, '#b06a3c', { d: 2 }).r(-28, -48, 46, 24, 8, '#ffc61e', { d: 3 }).p('M 16 -46 C 26 -46 34 -40 36 -30 C 28 -34 22 -32 16 -28 Z', '#ffd84a', { d: 2 }).fe(-14, -43, 9, 3, 'rgba(255,255,255,.8)'), s), 0, -22);
  if (key === 'wrench') put(c, sprite('g-wrench', 70, 110, q => pen(q).p('M -7 38 L -7 -20 C -20 -26 -23 -44 -12 -54 L -9 -36 L 0 -32 L 9 -36 L 12 -54 C 23 -44 20 -26 7 -20 L 7 38 C 6 46 -6 46 -7 38 Z', '#ffc61e', { d: 3 }).fe(-3, 6, 2, 18, 'rgba(255,255,255,.7)').fe(0, 37, 3, 3, '#a8741a'), s), 0, -22);
}
export const isTool = k => k === 'wand' || k === 'hammer' || k === 'wrench';
// A string of flags between two points.
export function flags(c, x0, y0, x1, y1, n, t, h) { const Y = u => y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * 12; c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 10; i++) { const u = i / 10; if (i) c.lineTo(x0 + (x1 - x0) * u, Y(u)); else c.moveTo(x0, y0); } c.stroke(); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = x0 + (x1 - x0) * u, y = Y(u), w = Math.abs(x1 - x0) / n * .4, d = Math.sin(t * 5 + i) * 2.4; c.fillStyle = RB[i % 6]; c.beginPath(); c.moveTo(x - w, y); c.lineTo(x + w, y); c.lineTo(x + d, y + h); c.closePath(); c.fill(); } }
// The present by itself, as it comes out of the box. About `size` tall, centred.
export function giftArt(c, key, x, y, size, t) {
  const k = size / 100; c.save(); c.translate(x, y); c.scale(k, k);
  if (key === 'crown') crown(c, 0, 0, 96, t);
  else if (key === 'cape' || key === 'rainbow') { c.translate(0, 46); cape(c, key === 'cape' ? '#ff4d5e' : 'rainbow', t, 1); circ(c, -24, -86, 6, '#ffcf33'); circ(c, 24, -86, 6, '#ffcf33'); }
  else if (key === 'wings') wings(c, 0, 0, .52, t);
  else if (key === 'jet') jet(c, 0, -4, .92, t, .7);
  else if (isTool(key)) { c.translate(0, 34); tool(c, key, t, 1); }
  else if (key === 'scarf') { c.rotate(-.1); rainbowScarf(c, 1.1, t); }
  else if (key === 'flags') flags(c, -50, -12, 50, -12, 6, t, 28);
  else if (key === 'wheels') { c.rotate(t * 1.4); goldWheel(c, 0, 0, 44); }
  else prop(c, key === 'bowtie' ? 'bow' : key, 0, 0, 100);
  c.restore();
}
export function goldWheel(c, x, y, r) { put(c, sprite('g-wheel' + r, r * 2 + 12, r * 2 + 12, q => { const P = pen(q); P.e(0, 0, r, r, '#e89b1c').e(0, 0, r * .78, r * .78, '#fff0b0', { k: .5 }); for (let i = 0; i < 6; i++) { q.save(); q.rotate(i * TAU / 6); clay(q, starPath(0, -r * .44, r * .2, 5, .5), RB[i], [-r * .2, -r * .64, r * .4, r * .4], { d: 1.4 }); q.restore(); } P.e(0, 0, r * .24, r * .24, '#ffc61e'); }, 1), x, y); }
export function rainbowScarf(c, s, t) {
  c.save(); c.translate(16, 4); c.rotate(-.24 + Math.sin(t * 2.7) * .13); put(c, sprite('g-scarfend', 46, 74, q => { q.translate(0, -24); q.save(); q.clip(svg('M -10 -4 L 10 -4 C 14 14 15 30 13 44 L -11 44 C -8 28 -8 12 -10 -4 Z')); RB.forEach((k, i) => { q.fillStyle = k; q.fillRect(-16, -4 + i * 8, 34, 8.4); }); q.restore(); for (let i = 0; i < 5; i++) pen(q).l('M ' + (-9 + i * 5.2) + ' 44 L ' + (-9.5 + i * 5.4) + ' 51', 3, RB[i]); }, s), 0, 24); c.restore();
  put(c, sprite('g-scarf', 100, 50, q => { const p = rrPath(-40, -12, 80, 23, 11); q.save(); q.clip(p); RB.concat(RB).forEach((k, i) => { q.fillStyle = k; q.fillRect(-42 + i * 7, -14, 7.4, 30); }); q.fillStyle = 'rgba(255,255,255,.28)'; q.fillRect(-42, -12, 84, 6); q.restore(); clay(q, rrPath(8, -11, 17, 21, 7), '#ff83bd', [8, -11, 17, 21], { d: 2.6 }); }, s), 0, 0);
}
export { INK, alpha };
