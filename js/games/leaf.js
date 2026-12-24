// Caterpillar Bridges - number sense. Every caterpillar IS its number. Join them, slice them and fill the gap exactly,
// so that the ladybird family can walk across (and count every step).
import { TAU, INK, svg, clamp, lerp, rnd, pick, dist, pen, sprite, put, shade, glow, circ, oval, light, dark, mix, alpha, text, rr, vgrad, starPath } from '../core/draw.js';
import { W, H, view, clock, tween, wait, after, go } from '../core/engine.js';
import { ui, fx, pips } from '../core/ui.js';
import { sfx, say, music } from '../core/audio.js';
import { sky, clouds, backdrop, hill, tree, bush, meadow, sunFace, water, bloom, tuft } from '../core/scenery.js';
import { levelMap, markDone } from '../core/levels.js';
import { NCOL, ballSprite } from '../core/cast.js';
import { gaze, blinking, eyeBall, blush } from '../core/critters.js';
import { store } from '../core/store.js';
import { gearOf, wings, crown } from '../core/gear.js';
import { prop } from '../core/props.js';

export const ID = 'leaf';
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], Cap = s => s[0].toUpperCase() + s.slice(1);
const joinLine = (a, b) => Cap(WORDS[a]) + ' and ' + WORDS[b] + ' make ' + WORDS[a + b] + '!', cutLine = (a, b) => Cap(WORDS[a]) + ' and ' + WORDS[b] + '!';
// gap sizes (# = only the number is shown, (k) = k are asleep in the gap already) : caterpillars in the garden
export const LEVELS = [
  ['2:2,1', '3:1,3', '3:2,3,4'], ['4:3,4,5', '5:5,3,4', '4:6,4,2'], ['3:1,2', '4:2,2', '5:3,2'], ['4:3,1,1', '5:4,2,1', '6:3,2,3'],
  ['2:5', '3:5', '1:4'], ['4:6', '3:7', '5:8'], ['2+3:5', '1+4:5', '3+3:6'], ['5(2):3,2,4', '6(4):3,2,1', '7(5):4,1'],
  ['7:4,5,3', '8:5,2,3', '6:1,2,3'], ['4+4:8', '2+5:7', '3+6:9'], ['#3:2,3,5', '#5:4,5,6', '#6:4,3,2'], ['#7:5,1,2', '#8:4,3,4', '#9:6,2,3'],
  ['9:5,5', '7:4,4', '8:6,3'], ['1+2+3:6', '2+2+2:6', '3+1+4:8'], ['8(3):4,5,2', '9(6):4,1', '10(5):3,3'], ['10:5,5', '10:7,2,3', '10:6,1,4'],
  ['10:8,1,1', '10:9,4', '10:3,3,5'], ['4+6:10', '3+7:5,5', '5+5:6,4'], ['#10:7,4', '#10:8,5', '#9:5,6'], ['10(7):5,4', '10(4):9', '10(2):6,3'],
  ['2+4+4:10', '3+3+4:6,4', '5+2+3:4,4,2'], ['#6+#4:10', '#7+#3:5,5', '#8+#2:4,4,2'], ['10(3):2,2,2,2', '10(6):1,1,1,1', '9(5):3,3'], ['6+4:3,3,2,2', '5+5:9,1', '10:1,2,3,4']
];
const INTRO = { 0: 'The ladybirds want to cross. Fill the gap with a caterpillar!', 2: 'Drag one caterpillar onto another, and they join!', 4: 'Too long! Swipe your finger across to slice it.', 6: 'Two gaps! Can you fill them both?', 7: 'Somebody is asleep in the gap. How many more do we need?', 10: 'Read the number. How many do we need?', 13: 'Three gaps! Share the caterpillar.', 15: 'Let us make ten!' };
const ASK = ['How many do we need?', 'Fill the gap exactly!', 'Which caterpillar fits?'], YAY = ['You did it! The ladybirds say thank you!', 'What a clever bridge!', 'Hooray for the caterpillars!'];
const MISC = ['Too long! It does not fit.', 'Ten is long enough!', 'Join two caterpillars!', 'Slice it here!', 'This is the caterpillar garden. Make a ten!', 'Ten! It is turning into a butterfly!', 'Look, a butterfly!', 'Caterpillar Bridges! Help the ladybirds cross.', 'And now they are butterflies!'];
export function lines() { const L = Object.keys(INTRO).map(k => INTRO[k]).concat(ASK, YAY, MISC); for (let a = 1; a < 10; a++) for (let b = 1; a + b <= 10; b++) L.push(joinLine(a, b), cutLine(a, b)); for (let i = 1; i <= 10; i++) L.push(Cap(WORDS[i]) + '!'); return L; }

const G = 330;                                   // height of the ground the ladybirds walk on
function parse(spec) {
  const [L, R] = spec.split(':'), gaps = L.split('+').map(s => { const m = /(#?)(\d+)(?:\((\d+)\))?/.exec(s); return { n: +m[2], hid: !!m[1], k: +(m[3] || 0), items: [], x: 0 }; }), tray = R.split(',').map(Number);
  const total = gaps.reduce((a, g) => a + g.n, 0), isl = gaps.length - 1, U = Math.min(86, (850 - isl * 126) / total, 1010 / Math.max(...tray)), w = total * U + isl * 126; let x = W / 2 - w / 2; const x0 = x;
  for (const g of gaps) { g.x = x; g.w = g.n * U; x += g.w + 126; } return { spec, gaps, tray, U, R: U * .56, x0, x1: x - 126 };
}
const colOf = (n, i) => (n === 10 ? NCOL[i % 8 + 1] : NCOL[n]);
let uid = 1;
function make(n, x, y, U) { return { id: uid++, n, pts: Array.from({ length: n }, (q, i) => ({ x: x + i * U, y, p: 0, dip: 0 })), tx: x, ty: y, U, mood: 'happy', born: clock.t, state: 'tray', count: 0, off: 0 }; }
const midX = a => a.pts.reduce((s, p) => s + p.x, 0) / a.n, midY = a => a.pts.reduce((s, p) => s + p.y, 0) / a.n;

// ---------------------------------------------------------------- drawing
export function caterpillar(c, a, t, o) {
  o = o || {}; const R = a.U * .56, k = R / 48;
  for (let i = a.n - 1; i >= 0; i--) {
    const p = a.pts[i], y = p.y + Math.sin(t * 3 - i * .9 + a.id) * (a.mood === 'sleep' ? 1 : 2.4) * k + p.dip, z = 1 + p.p * .22, st = Math.sin(t * (o.walk ? 16 : 3) + i * 2) * 4 * k;
    if (!o.noShadow) shade(c, p.x, p.y + R * .98, R * .8, R * .2, .22);
    for (const q of [-1, 1]) put(c, sprite('shoe' + colOf(a.n, i), 36, 26, z => pen(z).p('M -13 7 C -15 -7 -4 -10 3 -8 C 12 -7 16 2 14 7 Z', dark(colOf(a.n, i), .42), { d: 2 }).fr(-14, 5, 29, 4.6, 2.2, '#fff').fe(-3, -4, 3.6, 1.8, 'rgba(255,255,255,.55)'), k), p.x + q * R * .44 + st * q, y + R * .95, k * .92 * q, 0, k * .92);
    put(c, ballSprite(colOf(a.n, i), k * z), p.x, y, k * z);
    if (p.p > .05 && a.count) text(c, i + 1, p.x, y - R - 22 * k - p.p * 12, 40 * k + 8, { col: '#fff', out: dark(colOf(a.n, i), .4), ow: 9 });
    if (i === 0) face(c, p.x, y, R * z, a.mood, t + a.id * 1.7, colOf(a.n, 0));
  }
  if (!a.count && !o.noNum && a.state !== 'gap') { const x = a.pts[a.n - 1].x * .5 + a.pts[0].x * .5, q = a.pts[Math.floor(a.n / 2)], y = q.y - R - 25 * Math.max(.8, k) - (a.n === 1 ? 30 * k : a.n === 2 ? 12 * k : 0); circ(c, x, y + 3, 22, 'rgba(40,20,90,.18)'); circ(c, x, y, 22, '#fff'); text(c, a.n, x, y + 1, a.n > 9 ? 26 : 30, { col: dark(a.n === 10 ? '#c077f0' : NCOL[a.n], .35) }); }
}
const IRIS = ['#5f8df5', '#a24ff0', '#3f9af0', '#c9702c', '#ff9b38', '#ffb52e', '#ffcf33', '#35c48d', '#ffb52e', '#a24ff0', '#35c48d'];
function face(c, x, y, r, mood, t, col) {
  const k = r / 48, glad = mood === 'joy', seed = x * 0 + 1.3, op = blinking(t, seed), L = gaze(c, t, seed), iris = IRIS[Math.max(0, NCOL.indexOf(col))] || '#5f8df5'; c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = 'round';
  // feelers with glowing tips
  for (const q of [-1, 1]) { const w = Math.sin(t * (glad ? 8 : 3) + q) * 5, tx = q * 27 + w, ty = -70 + (mood === 'sleep' ? 14 : 0); c.strokeStyle = dark(col, .4); c.lineWidth = 5.4; c.beginPath(); c.moveTo(q * 13, -41); c.quadraticCurveTo(q * 13, -62, tx, ty); c.stroke(); if (mood !== 'sleep') glow(c, tx, ty, 17, '#ffe45c', .55 + Math.sin(t * 4 + q) * .2); put(c, sprite('feeler', 24, 24, z => pen(z).e(0, 0, 8.6, 8.6, '#ffe45c', { d: 1.8 }).fe(-2.6, -3, 2.6, 2, '#fff'), k), tx, ty); }
  const b = blush(k * 1.2), a = c.globalAlpha; c.globalAlpha = a * (glad ? .95 : .75); put(c, b, -31, 12, 1); put(c, b, 31, 12, 1); c.globalAlpha = a;
  for (const q of [-1, 1]) {
    c.strokeStyle = INK; c.lineWidth = 5;
    if (mood === 'sleep' || (mood !== 'wow' && !glad && op < .22)) { c.beginPath(); c.arc(q * 17, -7, 9, Math.PI * .15, Math.PI * .85); c.stroke(); }
    else if (glad) { c.beginPath(); c.arc(q * 17, -1, 10, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else { const w = mood === 'wow' ? 1.12 : 1; oval(c, q * 17, -5, 14 * w, 16 * w * Math.max(.25, op), '#fff'); put(c, eyeBall(iris, k * 1.1), q * 17 + L[0] * 3, -5 + L[1] * 2.6, .92, 0, .92 * op); }
  }
  c.strokeStyle = INK; c.lineWidth = 4.4; c.beginPath();
  if (mood === 'wow') { c.ellipse(0, 21, 6, 8, 0, 0, TAU); c.fillStyle = '#8a2c4b'; c.fill(); }
  else if (glad) { c.moveTo(-13, 13); c.quadraticCurveTo(0, 17, 13, 13); c.quadraticCurveTo(11, 32, 0, 32); c.quadraticCurveTo(-11, 32, -13, 13); c.closePath(); c.fillStyle = '#8a2c4b'; c.fill(); c.save(); c.clip(); oval(c, 0, 32, 9, 7, '#ff7f9f'); c.restore(); }
  else { c.arc(0, 10, 10, Math.PI * .13, Math.PI * .87); c.stroke(); }
  c.restore();
}
export function ladybird(c, x, y, s, o) {
  o = o || {}; const t = o.t || 0, w = o.walk ? Math.sin(t * 18) : 0, col = o.col || '#ff4d5e', DK = '#3a3154', G = o.gear || [], has = k => G.indexOf(k) >= 0, sq = o.sq || 0; if (!o.noShadow) shade(c, x, y, 46 * s, 9 * s, .3); c.save(); c.translate(x, y - (o.h || 0)); c.scale(s * (o.flip ? -1 : 1) * (1 + sq * .4), s * (1 - sq)); c.lineCap = 'round'; if (has('wings')) wings(c, -8, -62, .62, t, o.walk || o.joy);
  [-22, 0, 20].forEach((q, i) => { const d = w * (i % 2 ? 7 : -7); c.lineWidth = 6; c.strokeStyle = DK; c.beginPath(); c.moveTo(q, -12); c.lineTo(q + d, -2); c.stroke(); oval(c, q + d + 2, -1, 6, 3.6, '#ffb52e'); });
  // feelers with little hearts of light
  for (const q of [0, 1]) { const a = Math.sin(t * (o.joy ? 9 : 5) + q) * 3, tx = 45 + q * 14 + a; c.lineWidth = 3.6; c.strokeStyle = DK; c.beginPath(); c.moveTo(37 + q * 9, -46); c.quadraticCurveTo(41 + q * 11, -62, tx, -66); c.stroke(); glow(c, tx, -67, 10, '#ffe45c', .6); circ(c, tx, -67, 4.6, '#ffe45c'); }
  put(c, sprite('ldh', 70, 70, q => pen(q).e(0, 0, 25, 25, DK, { d: 3 }).fe(-6, -15, 9, 4, 'rgba(255,255,255,.3)', -.3), s), 40, -29);
  put(c, sprite('ldb' + col, 120, 90, q => { const P = pen(q), D = 'M -48 34 C -54 -8 -30 -34 0 -34 C 26 -34 38 -10 36 34 C 14 38 -28 38 -48 34 Z'; P.p(D, col, { d: 5 }); q.save(); q.clip(svg(D)); for (const [a, b, r] of [[-26, -2, 9.5], [2, -18, 8.5], [-6, 16, 9], [21, 6, 8], [-38, 20, 7], [16, 28, 6]]) P.fe(a, b, r, r, DK); P.l('M -20 -36 C -2 -20 2 10 -4 40', 2.6, alpha(dark(col, .5), .5)); q.restore(); oval(q, -18, -20, 13, 6, 'rgba(255,255,255,.6)', -.55); circ(q, -34, -5, 3.2, 'rgba(255,255,255,.5)'); }, s), -6, -38);
  const op = blinking(t, x * .01 % 3), L = gaze(c, t, x * .01); for (const [q, z] of [[34, 9.6], [50, 9]]) { if (op < .22 || o.joy) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(q, -28, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { oval(c, q, -32, z, z * 1.14 * op, '#fff'); put(c, eyeBall('#4f8ff0', s, o.star), q + L[0] * 2 + .6, -31.5 + L[1] * 1.8, .56, 0, .56 * op); } }
  put(c, blush(s), 29, -17, .62); put(c, blush(s), 55, -18, .52); c.beginPath(); if (o.joy) { c.moveTo(35, -20); c.quadraticCurveTo(43, -18, 50, -20); c.quadraticCurveTo(49, -9, 43, -9); c.quadraticCurveTo(36, -9, 35, -20); c.closePath(); c.fillStyle = '#ff7f9f'; c.fill(); } else { c.strokeStyle = '#ffb3c4'; c.lineWidth = 3.4; c.arc(43, -21, 5.6, .3, Math.PI - .3); c.stroke(); } if (has('crown')) crown(c, 42, -62, 34, t); if (has('bow')) prop(c, 'bow', has('crown') ? 24 : 40, has('crown') ? -48 : -56, 30); c.restore();
}
export function butterfly(c, x, y, s, col, t, rot) {
  const f = Math.abs(Math.cos(t * 9)) * .75 + .25; c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s); for (const k of [-1, 1]) { c.save(); c.scale(k * f, 1); put(c, sprite('bfw' + col, 110, 130, q => {
    q.translate(-46, 0); const P = pen(q), A = 'M 2 0 C 8 -52 58 -66 78 -44 C 92 -20 44 4 2 6 Z', B = 'M 2 2 C 32 2 64 12 60 36 C 54 60 14 48 2 10 Z', dk = dark(col, .42); P.p(A, dk, { d: 3 }).p(B, dk, { d: 3 });
    P.at(5, -2, 0, .84, z => z.p(A, light(col, .06), { d: 2.6 })).at(5, 3, 0, .82, z => z.p(B, light(col, .26), { d: 2.6 })); P.e(54, -32, 11, 9.5, '#fff6c8', { d: 1.6 }).fe(54, -32, 5, 4.4, dk).fe(33, -17, 5, 4, 'rgba(255,255,255,.75)').e(40, 28, 8, 8, '#fff6c8', { d: 1.4 }).fe(40, 28, 3.6, 3.6, dk).fe(24, 16, 3.4, 3.4, 'rgba(255,255,255,.75)');
  }, s), 46, 0); c.restore(); }
  put(c, sprite('bfb', 50, 90, q => { const P = pen(q); P.l('M -3 -34 C -7 -44 -12 -45 -16 -42', 3, '#5a4a7a').l('M 3 -34 C 7 -44 12 -45 16 -42', 3, '#5a4a7a').fe(-16, -42, 3.2, 3.2, '#ffe45c').fe(16, -42, 3.2, 3.2, '#ffe45c').e(0, 6, 7, 25, '#6a5a94').e(0, -24, 12, 12, '#6a5a94', { d: 2 }); for (const k of [-1, 1]) P.fe(k * 4.6, -25, 3.8, 4.8, '#fff').fe(k * 4.6 + .6, -24.4, 2.4, 3.2, INK).fe(k * 4.6 + 1.3, -25.8, .9, 1.1, '#fff').fe(k * 8, -19, 2.4, 1.6, 'rgba(255,110,150,.8)'); P.l('M -2.6 -18.6 Q 0 -16 2.6 -18.6', 1.6, INK); }, s), 0, 0); c.restore();
}
function block(c, x0, x1) {
  const w = x1 - x0, y = G; c.save(); c.beginPath(); c.moveTo(x0 + 6, y + 14); c.bezierCurveTo(x0 + 20, y + 100, x0 + 2, y + 170, x0 + 16, 590); c.lineTo(x1 - 16, 590); c.bezierCurveTo(x1 - 2, y + 170, x1 - 20, y + 100, x1 - 6, y + 14); c.closePath(); c.fillStyle = vgrad(c, y, 590, '#c98f5e', '#8a5a44'); c.fill(); c.clip(); for (let i = 0; i < w / 34 + 4; i++) { const a = x0 + ((i * 83.7) % w), b = y + 50 + ((i * 47.3) % 190); oval(c, a, b, 9 + (i % 3) * 4, 7 + (i % 2) * 3, i % 2 ? 'rgba(255,230,200,.25)' : 'rgba(80,40,40,.16)'); } c.fillStyle = 'rgba(60,20,50,.12)'; c.fillRect(x1 - 30, y, 30, 270); c.restore();
  rr(c, x0 - 8, y + 2, w + 16, 34, 16, '#4aa850'); rr(c, x0 - 8, y - 4, w + 16, 30, 15, '#79d468'); rr(c, x0 + 2, y - 2, w - 4, 9, 5, 'rgba(255,255,255,.32)'); for (let x = x0 + 10; x < x1 - 10; x += 30) { c.beginPath(); c.arc(x + 4, y + 26, 13, 0, Math.PI); c.fillStyle = '#4aa850'; c.fill(); }
}
const garden0 = q => { sky(q, '#7fd6ff', '#cdf3ff', '#fbffe2'); hill(q, 330, 34, 260, '#c9efb4', .4); hill(q, 390, 26, 190, '#a5e09a', 2.1); for (const [x, y, s, k] of [[view.x + 90, 330, .5, 0], [view.r - 100, 336, .56, 0], [330, 352, .34, 1], [860, 350, .36, 1]]) tree(q, x, y, s, k, '#7ed07a'); };
function lawn(c) { backdropFront(c); }
function backdropFront(c) { put(c, sprite('lawn' + Math.round(view.w) + 'x' + Math.round(view.h), view.w + 10, 330, q => { q.translate(-view.x - view.w / 2, -700); hill(q, 578, 8, 230, '#8fe07a', .6, 866, '#5cc262'); for (const [x, y, k] of [[view.x + 34, 612, '#ff8fbe'], [view.r - 40, 606, '#fff'], [view.r - 90, 790, '#ffd23b'], [view.x + 70, 792, '#b79bff'], [view.x + 22, 720, '#fff'], [view.r - 24, 706, '#ff8fbe']]) bloom(q, x, y, 1.1, k); for (let i = 0; i < 22; i++) tuft(q, view.x + (i * 163) % view.w, 606 + (i * 67) % 190, .8, '#5cb75c'); }, 1), view.x + view.w / 2, 700);
  if (view.b > 864) { const h = view.b - 860; put(c, sprite('lawnlow' + Math.round(view.w) + 'x' + Math.round(view.h), view.w + 10, h + 8, q => { q.fillStyle = vgrad(q, -h / 2, h / 2, '#5cc262', '#48ab55'); q.fillRect(-view.w / 2 - 5, -h / 2 - 4, view.w + 10, h + 8); for (let i = 0; i < 26; i++) tuft(q, -view.w / 2 + (i * 163) % view.w, -h / 2 + 30 + (i * 67) % Math.max(20, h - 40), .9, '#46a552'); }, .6), view.x + view.w / 2, 860 + h / 2 + 2); }
}

// ---------------------------------------------------------------- shared handling of caterpillars: hold, join, slice
function handler(S) {
  // S: list() of movable ones, all array holder, U(), drop(a), changed()
  let held = null, blade = null;
  // Two hands at once: only one caterpillar is carried at a time, nothing slices the one being carried, and one that
  // was sliced, joined or cleared away in the meantime is let go.
  const gone = () => { if (held && S.all().indexOf(held.a) < 0) { held = null; H0.target = null; } };
  const near = (a, p) => { let b = 1e9, g = 0; a.pts.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < b) { b = d; g = i; } }); return [b, g]; };
  const H0 = {
    get held() { gone(); return held && held.live ? held.a : null; }, get blade() { return blade; }, target: null,
    down(p) { gone(); if (held && held.live) return true; let best = null; for (const a of S.list()) { const [d, g] = near(a, p); if (d < a.U * .68 && (!best || d < best.d)) best = { a, g, d }; } if (best) { held = { a: best.a, g: best.g, id: p.id, x: p.x, y: p.y, live: 0 }; return true; } blade = { id: p.id, pts: [[p.x, p.y, clock.t]] }; return false; },
    move(p) {
      gone(); if (held && held.id === p.id) { held.x = p.x; held.y = p.y; if (!held.live && p.moved > 10) { held.live = 1; const a = held.a; a.count = 0; a.mood = 'wow'; sfx.pick(); S.lift(a); ui.unpoint(); } if (held.live) { aim(); H0.target = partner(held.a); } return; }
      if (blade && blade.id === p.id) { const a = blade.pts[blade.pts.length - 1], b = [p.x, p.y, clock.t]; blade.pts.push(b); if (blade.pts.length > 14) blade.pts.shift(); for (const k of S.list().slice()) { if (k.n < 2 || clock.t - k.born < .35 || (held && held.live && held.a === k)) continue; for (let i = 0; i < k.n - 1; i++) if (cross(a, b, k.pts[i], k.pts[i + 1])) { slice(k, i + 1); break; } } }
    },
    up(p) {
      gone(); if (blade && blade.id === p.id) { blade = null; return; } if (!held || held.id !== p.id) return; held.x = p.x; held.y = p.y; if (held.live) { aim(); H0.target = partner(held.a); } const h = held; held = null; const a = h.a, tg = H0.target; H0.target = null;
      if (!h.live) { tapCount(a); return; } a.mood = 'happy'; const ok = S.drop(a); a.aim = null; if (ok) return; if (tg) { join(a, tg); return; } S.settle(a);
    },
    update(dt) {
      if (blade) blade.pts = blade.pts.filter(q => clock.t - q[2] < .22 || q === blade.pts[blade.pts.length - 1]);
      for (const a of S.all()) { const hl = held && held.live && held.a === a; for (const p of a.pts) p.p = Math.max(0, p.p - dt * 1.7); if (hl) { const g = held.g, q = a.pts[g], k = Math.min(1, dt * 26); q.x += (held.x - q.x) * k; q.y += (held.y - 6 - q.y) * k; for (let i = g - 1; i >= 0; i--) follow(a.pts[i], a.pts[i + 1], -1, a.U, dt); for (let i = g + 1; i < a.n; i++) follow(a.pts[i], a.pts[i - 1], 1, a.U, dt); } else { const k = Math.min(1, dt * 11); a.pts.forEach((q, i) => { q.x += (a.tx + i * a.U - q.x) * k; q.y += (a.ty - q.y) * k; }); } }
    },
    join, slice,
    drawBlade(c) { if (!blade || blade.pts.length < 2) return; c.lineCap = 'round'; for (let i = 1; i < blade.pts.length; i++) { const a = blade.pts[i - 1], b = blade.pts[i]; c.lineWidth = 3 + i * 1.3; c.strokeStyle = 'rgba(255,255,255,' + (i / blade.pts.length) + ')'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } }
  };
  // Where the caterpillar will be once its tail has caught up with the finger.
  function aim() { const h = held, a = h.a; a.aim = { x: h.x + ((a.n - 1) / 2 - h.g) * a.U, y: h.y - 6, x0: h.x - h.g * a.U }; }
  function follow(p, q, dir, U, dt) { const k = Math.min(1, dt * 9); p.x += (q.x + dir * U - p.x) * k; p.y += (q.y - p.y) * k; const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1; if (d > U * 1.04 || d < U * .85) { p.x = q.x + dx / d * U; p.y = q.y + dy / d * U; } }
  const side = (a, b, p) => (b.x - a.x) * (p[1] - a.y) - (b.y - a.y) * (p[0] - a.x);
  function cross(p, q, a, b) { const s1 = side(a, b, p), s2 = side(a, b, q); if (s1 * s2 > 0 || (s1 === 0 && s2 === 0)) return false; const u = s1 / (s1 - s2), x = lerp(p[0], q[0], u), y = lerp(p[1], q[1], u), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, k = ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / L / L; return k >= 0 && k <= 1; }
  function partner(a) { let best = null, bd = a.U * .98; for (const b of S.list()) { if (b === a) continue; for (let i = 0; i < a.n; i++) for (const q of b.pts) { const p = a.pts[i], d = Math.min(Math.hypot(p.x - q.x, p.y - q.y), a.aim ? Math.hypot(a.aim.x0 + i * a.U - q.x, a.aim.y - q.y) : 1e9); if (d < bd) { bd = d; best = b; } } } return best; }
  function join(a, b) {
    if (a.n + b.n > 10) { sfx.boing(); say('Ten is long enough!'); a.mood = 'wow'; after(.8, () => { a.mood = 'happy'; }); S.settle(a); return; }
    const l = midX(a) <= midX(b) ? a : b, r = l === a ? b : a, n = a.n + b.n, m = make(n, 0, b.ty, a.U); m.pts = l.pts.concat(r.pts); m.tx = l === a ? b.tx - a.U * a.n * .5 : b.tx; S.swap([a, b], [m], b); m.mood = 'joy'; sfx.pop(4); fx.puff(midX(m), midY(m), 5, '#ffffff'); count(m, .12); after(n * .16 + .15, () => { m.mood = 'happy'; }); say(joinLine(l.n, r.n)); S.changed(m, 'join');
  }
  function slice(a, k) { const l = make(k, a.pts[0].x, a.ty, a.U), r = make(a.n - k, a.pts[k].x, a.ty, a.U); l.pts = a.pts.slice(0, k); r.pts = a.pts.slice(k); l.tx = a.tx - 20; r.tx = a.tx + k * a.U + 34; S.swap([a], [l, r], a); sfx.slice(); const x = (a.pts[k - 1].x + a.pts[k].x) / 2; fx.burst(x, a.ty, { n: 10, cols: [colOf(a.n, 0), '#fff'], speed: 240 }); for (const q of [l, r]) { q.mood = 'wow'; after(.7, () => { q.mood = 'happy'; }); } say(cutLine(k, a.n - k)); S.changed(l, 'slice'); }
  function tapCount(a) { if (a.count) return; a.mood = 'joy'; count(a, .2); after(a.n * .2 + .1, () => { a.mood = 'happy'; say(Cap(WORDS[a.n]) + '!'); }); }
  function count(a, step) { a.count = 1; a.pts.forEach((p, i) => after(i * step, () => { p.p = 1; sfx.note(i); })); after(a.n * step + .55, () => { a.count = 0; }); }
  H0.count = count; return H0;
}

// ================================================================ a level: three bridges in a row
export function level(i, home) {
  const specs = LEVELS[i], P = 1320; let cur = null, nxt = null, pan = { u: 0 }, round = 0, busy = false, stuck = 0, tries = 0; const birds = [0, 1, 2].map(k => ({ x: 0, s: [1, .72, .62][k], walk: false, h: 0, joy: false, d: 0 }));
  const world = spec => { const w = parse(spec); w.cats = w.tray.map(n => make(n, 0, 690, w.U)); w.gaps.forEach(g => { if (g.k) { const f = make(g.k, g.x + w.U / 2, G + w.R - 4, w.U); f.state = 'gap'; f.fixed = true; f.mood = 'sleep'; g.items.push(f); w.cats.push(f); } }); layout(w, true); return w; };
  function layout(w, snap) {
    const L = w.cats.filter(a => a.state === 'tray'), rows = [[]], gap = Math.min(64, w.U * .8); let x = 0; const maxW = Math.min(1090, view.w - 90);
    for (const a of L) { const need = a.n * w.U; if (x && x + need > maxW) { rows.push([]); x = 0; } rows[rows.length - 1].push(a); x += need + gap; }
    const n = rows.length, y0 = n === 1 ? 700 : 655, dy = Math.min(108, w.U * 1.5); rows.forEach((r, j) => { const tw = r.reduce((s, a) => s + a.n * w.U + gap, -gap); let q = W / 2 - tw / 2 + w.U / 2; for (const a of r) { a.tx = q; a.ty = y0 + j * dy; q += a.n * w.U + gap; if (snap) a.pts.forEach((p, k) => { p.x = a.tx + k * w.U; p.y = a.ty; }); } });
  }
  const used = g => g.items.reduce((s, a) => s + a.n, 0);
  function pack(w, g) { let o = 0; for (const a of g.items) { a.tx = g.x + (o + .5) * w.U; a.ty = G + w.R - 4; a.off = o; o += a.n; } }
  function gapFor(a) { const x = a.aim ? a.aim.x : midX(a), y = a.aim ? a.aim.y : midY(a); return cur.gaps.find(g => x > g.x - 60 && x < g.x + g.w + 60 && y > G - 130 && y < G + 215); }
  const hnd = handler({
    all: () => cur.cats, list: () => (busy ? [] : cur.cats.filter(a => !a.fixed)), lift(a) { for (const g of cur.gaps) { const k = g.items.indexOf(a); if (k >= 0) { g.items.splice(k, 1); pack(cur, g); } } a.state = 'held'; },
    settle(a) { a.state = 'tray'; const L = cur.cats.filter(b => b !== a), x = midX(a), y = midY(a); let at = L.findIndex(b => b.state === 'tray' && (b.ty > y + 50 || (Math.abs(b.ty - y) < 60 && b.tx + (b.n - 1) * b.U / 2 > x))); if (at < 0) at = L.length; L.splice(at, 0, a); cur.cats = L; layout(cur); },
    swap(out, add) { const at = Math.min(...out.map(o => cur.cats.indexOf(o))); cur.cats = cur.cats.filter(b => out.indexOf(b) < 0); cur.cats.splice(at, 0, ...add); layout(cur); },
    changed() { stuck = 0; ui.unpoint(); },
    drop(a) {
      const g = gapFor(a); if (!g) return false; const free = g.n - used(g); stuck = 0;
      if (a.n > free) { a.state = 'gap'; a.tx = g.x + (g.n - free + .5) * cur.U; a.ty = G - cur.R * .9; a.mood = 'wow'; tries++; sfx.boing(); say('Too long! It does not fit.'); after(1.1, () => { if (a.state === 'gap' && g.items.indexOf(a) < 0) { a.state = 'tray'; a.mood = 'happy'; layout(cur); } }); return true; }
      a.state = 'gap'; g.items.push(a); pack(cur, g); sfx.snap(); after(.16, () => fx.puff(a.tx + (a.n - 1) * cur.U / 2, G + cur.R, 4)); a.mood = 'joy'; after(.8, () => { if (a.mood === 'joy') a.mood = 'happy'; }); if (cur.gaps.every(q => used(q) === q.n)) done(); else say(Cap(WORDS[a.n]) + '!'); return true;
    }
  });
  async function done() {
    busy = true; ui.unpoint(); await wait(.45); const g0 = cur.gaps.length === 1 ? cur.gaps[0].items : null; sfx.good(); if (g0 && g0.length === 2) await say(joinLine(g0[0].n, g0[1].n)); else if (g0) await say(Cap(WORDS[cur.gaps[0].n]) + '!'); else sfx.win();
    cur.cats.forEach(a => { if (a.state === 'gap') a.mood = a.fixed ? 'wow' : 'joy'; }); await Promise.all(birds.map((b, k) => cross(b, k))); birds.forEach(b => { b.joy = true; }); sfx.giggle(); fx.hearts(cur.x1 + 90, G - 80, 8);
    round++; if (round < specs.length) { await wait(.55); nxt = world(specs[round]); sfx.whoosh(); birds.forEach((b, k) => { b.walk = true; tween(b, { x: P + nxt.x0 - 74 - k * 72 }, 1.5, 'io').then(() => { b.walk = false; b.joy = false; }); }); await tween(pan, { u: 1 }, 1.5, 'io'); birds.forEach(b => { b.x -= P; }); cur = nxt; nxt = null; pan.u = 0; busy = false; stuck = 0; ask(); return; }
    await wait(.3); const flies = []; cur.cats.filter(a => a.state === 'gap').forEach(a => { flies.push(a.n === 10 ? '#c077f0' : NCOL[a.n]); fx.stars(midX(a), midY(a), 14); a.gone = 1; for (let k = 0; k < Math.min(5, a.n); k++) fly.push({ x: a.pts[k].x, y: a.pts[k].y, c: colOf(a.n, k), t: rnd(0, 6), vx: rnd(-60, 60), s: rnd(.55, .8) }); }); sfx.sparkle(); say('And now they are butterflies!'); await wait(2.2);
    markDone(ID, i); const next = i + 1 < LEVELS.length ? () => go(() => level(i + 1, home), { col: '#4ec28a', name: ID }) : null;
    ui.party({ title: pick(['Brilliant!', 'Hooray!', 'Super!']), say: pick(YAY), draw(c, t, mood) { for (let k = 0; k < 6; k++) butterfly(c, Math.sin(t * .7 + k * 1.05) * 330, -110 + Math.cos(t * 1.1 + k * 2) * 80, .8, NCOL[k % 8 + 1], t + k, Math.sin(t + k) * .3); ladybird(c, -20, 145, 2.5, { t, joy: mood !== 'star', star: mood === 'star', h: Math.abs(Math.sin(t * 5)) * 26, gear: gearOf(ID) }); ladybird(c, -200, 145, 1.6, { t: t + 1, joy: true, h: Math.abs(Math.sin(t * 5 + 1)) * 22 }); ladybird(c, 170, 145, 1.4, { t: t + 2, joy: true, h: Math.abs(Math.sin(t * 5 + 2)) * 22 }); }, next, again: () => go(() => level(i, home), { col: '#4ec28a', name: ID }), map: () => openMap(home) });
  }
  const fly = [];
  function cross(b, k) { return new Promise(res => after(k * .42, async () => { b.walk = true; b.joy = true; const to = cur.x1 + 74 + (2 - k) * 72, d = (to - b.x) / 235; let last = -1; b.step = () => { if (k) return; for (const g of cur.gaps) { const n = Math.floor((b.x + 26 - g.x) / cur.U); if (n >= 0 && n < g.n && g.x * 100 + n !== last) { last = g.x * 100 + n; let a = g.items.find(q => n >= q.off && n < q.off + q.n); if (a) { const p = a.pts[n - a.off]; p.p = 1; p.nn = n + 1; sfx.note(n); fx.word(p.x, G - 92, String(n + 1), '#fff', 52); } } } }; await tween(b, { x: to }, d, 'lin'); b.step = null; b.walk = false; res(); })); }
  const ask = () => { say(round === 0 && INTRO[i] ? INTRO[i] : pick(ASK)); if (round === 0 && (i === 0 || i === 2 || i === 4)) after(1.6, () => { if (!busy) help(); }); };
  function help() {
    const T = cur.cats.filter(a => a.state === 'tray').sort((a, b) => b.n - a.n), g = cur.gaps.find(q => used(q) < q.n); if (!T.length || !g) return; const free = g.n - used(g), at = [g.x + (g.n - free / 2) * cur.U, G + 40], head = a => [midX(a), a.ty];
    const fit = T.find(a => a.n === free); if (fit) { ui.point([head(fit), at], 'drag'); return; } if (i === 2 && T.length > 1 && T[0].n + T[1].n === free) { ui.point([head(T[1]), head(T[0])], 'drag'); return; } const sm = T.find(a => a.n < free); if (sm) { ui.point([head(sm), at], 'drag'); return; }
    const big = T[T.length - 1], x = big.tx + (free - .5) * cur.U; ui.point([[x, big.ty - cur.R - 40], [x, big.ty + cur.R + 30]], 'swipe'); if (stuck > 1) say('Slice it here!');
  }
  const S = {
    enter() { music(ID); ui.corner(() => openMap(home), { icon: 'back' }); ui.btn({ x: () => view.r - 58, y: () => view.y + 140, r: 34, icon: 'again', col: '#ffb52e', fn: () => { if (busy) return; sfx.whoosh(); cur = world(specs[round]); ui.unpoint(); } }); cur = world(specs[0]); birds.forEach((b, k) => { b.x = cur.x0 - 74 - k * 72; }); after(.7, ask); },
    update(dt) {
      hnd.update(dt); for (const b of birds) { if (b.step) b.step(); b.h = b.walk ? Math.abs(Math.sin(b.x / 24)) * 9 : b.joy ? Math.abs(Math.sin(clock.t * 9 + b.s * 5)) * 18 : Math.max(0, Math.sin(clock.t * 2.2 + b.s * 9) - .8) * 60; }
      for (const a of cur.cats) for (const p of a.pts) { let d = 0; if (a.state === 'gap') for (const b of birds) d = Math.max(d, (1 - Math.abs(p.x - b.x) / (cur.U * .8)) * 11 * b.s); p.dip = lerp(p.dip, Math.max(0, d), .4); }
      for (const f of fly) { f.x += (f.vx + Math.sin(clock.t * 2 + f.t) * 90) * dt; f.y -= (120 + Math.sin(clock.t * 5 + f.t) * 60) * dt; }
      if (!busy && !ui.partying) { if (ui.idle() > 9) { stuck += dt; if (stuck > 0 && !ui.pointing) { stuck = 2; help(); } } else stuck = 0; }
    },
    draw(c) {
      const t = clock.t; backdrop(c, 'leafbg', garden0); clouds(c, t, 4, 40, 190, .85, 8); sunFace(c, view.x + 250, 110, 42, t); water(c, 512, t, '#4cb8f5', { rows: 2, gap: 30, amp: 5 });
      const show = (w, ox, isNext) => {
        c.save(); c.translate(ox, 0); if (!isNext) { block(c, view.x - 60 - (pan.u ? 0 : 0), w.x0); w.gaps.forEach((g, k) => { if (k) block(c, g.x - 126, g.x); }); block(c, w.x1, nxt ? P + nxt.x0 : view.r + 60); } else w.gaps.forEach((g, k) => { if (k) block(c, g.x - 126, g.x); }); if (isNext) block(c, w.x1, w.x1 + 900);
        for (const g of w.gaps) {
          const hot = hnd.held && gapFor(hnd.held) === g, full = used(g); if (!g.hid) for (let k = full; k < g.n; k++) { const x = g.x + (k + .5) * w.U; circ(c, x, G + w.R - 4, w.R * .92, hot ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.28)'); c.setLineDash([9, 8]); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(x, G + w.R - 4, w.R * .86, 0, TAU); c.stroke(); c.setLineDash([]); }
          else if (hot) { rr(c, g.x + full * w.U, G - 2, (g.n - full) * w.U, w.R * 2, 24, 'rgba(255,255,255,.4)'); }
          const lx = g.x + g.w / 2, z = g.hid ? 1.3 : 1; oval(c, lx, 548, 58 * z, 14 * z, '#3f9a58'); oval(c, lx, 543, 56 * z, 13 * z, '#66cf6a'); rr(c, lx - 4, 500, 8, 42, 3, '#a5632f'); rr(c, lx - 32 * z, 456 - 8 * (z - 1) * 6 + 4, 64 * z, 56 * z, 14, '#8a5a34'); rr(c, lx - 32 * z, 456 - 8 * (z - 1) * 6, 64 * z, 54 * z, 14, full === g.n ? '#8ee67a' : '#ffd98a'); text(c, g.n, lx, 484 - (z - 1) * 18, 42 * z, { col: full === g.n ? '#2a7a3a' : '#7a4a1e' });
        }
        for (const a of w.cats) if (a.state === 'gap' && !a.gone) { caterpillar(c, a, t, { noShadow: true }); if (a.fixed && a.mood === 'sleep') { for (let k = 0; k < 2; k++) { const u = (t * .5 + k * .5) % 1; c.globalAlpha = Math.sin(u * Math.PI); text(c, 'z', a.pts[0].x + 20 + u * 26, G - 16 - u * 44, 24 + u * 10, { col: '#fff', out: '#7a6bb0', ow: 5 }); } c.globalAlpha = 1; } } c.restore();
      };
      show(cur, -pan.u * P, false); if (nxt) show(nxt, (1 - pan.u) * P, true); birds.slice().reverse().forEach(b => { let d = 0; for (const a of cur.cats) if (a.state === 'gap') for (const p of a.pts) if (Math.abs(p.x - b.x) < cur.U * .5) d = p.dip; ladybird(c, b.x - pan.u * P, G + d, b.s, { t: t + b.s * 7, walk: b.walk, h: b.h, joy: b.joy, gear: b === birds[0] ? gearOf(ID) : null }); }); lawn(c);
      const tray = (w, ox) => { c.save(); c.translate(ox, 0); for (const a of w.cats) if (a.state === 'tray') { if (hnd.target === a) for (const p of a.pts) glow(c, p.x, p.y, w.U * .95, '#fff6b0', .9); caterpillar(c, hnd.target === a ? Object.assign({}, a, { mood: 'wow' }) : a, t); } c.restore(); }; tray(cur, -pan.u * P); if (nxt) tray(nxt, (1 - pan.u) * P);
      for (const f of fly) butterfly(c, f.x, f.y, f.s, f.c, t + f.t, Math.sin(t * 2 + f.t) * .3); pips(c, specs.length, round, W / 2, view.y + (ui.capY ? 0 : 104));
    },
    top(c) { const a = hnd.held; if (a) caterpillar(c, a, clock.t, { walk: true }); hnd.drawBlade(c); },
    down(p) { if (!busy) hnd.down(p); }, move(p) { if (!busy) hnd.move(p); }, up(p) { hnd.up(p); },
    test: { get cur() { return cur; }, get busy() { return busy; }, get round() { return round; }, hnd, used, G }
  };
  return S;
}

// ================================================================ the caterpillar garden: free play, make tens
export function gardenScene(home) {
  const U = 62; let cats = [], coc = [], fl = store.get('leafgarden', { b: 0 }).b, flies = []; const spot = () => [rnd(160, 1000), rnd(400, 700)];
  for (let k = 0; k < Math.min(12, fl); k++) flies.push({ x: rnd(100, 1100), y: rnd(120, 420), c: NCOL[k % 9 + 1], t: rnd(0, 9), a: rnd(0, 6), loop: 0 });
  const add = (n, x, y) => { const a = make(n, x, y, U); cats.push(a); a.pts.forEach(p => { p.p = 1; }); sfx.pop(n); clampIn(a); return a; }; function clampIn(a) { a.tx = clamp(a.tx, view.x + 60, view.r - 60 - (a.n - 1) * U); a.ty = clamp(a.ty, 390, view.b - 70); }
  const hnd = handler({ all: () => cats, list: () => cats.filter(a => !a.cocoon), lift(a) { a.state = 'held'; }, settle(a) { a.state = 'tray'; a.tx = a.pts[0].x; a.ty = midY(a); clampIn(a); }, swap(out, nw) { cats = cats.filter(b => out.indexOf(b) < 0).concat(nw); nw.forEach(clampIn); }, drop: () => false, changed(a, how) { ui.unpoint(); if (how === 'join' && a.n === 10) after(2.6, () => hatch(a)); } });
  async function hatch(a) { if (cats.indexOf(a) < 0 || a.n !== 10) return; a.cocoon = 1; say('Ten! It is turning into a butterfly!'); const x = midX(a), y = a.ty; a.pts.forEach((p, k) => fx.stars(p.x, p.y, 2)); cats = cats.filter(b => b !== a); const o = { x, y: y - 30, u: 0, s: 0 }; coc.push(o); sfx.grow(); await tween(o, { s: 1 }, .6, 'back'); for (let k = 0; k < 6; k++) { await wait(.32); o.u = 1; sfx.tick(); } coc = coc.filter(q => q !== o); fx.burst(o.x, o.y, { n: 26 }); sfx.win(); say('Look, a butterfly!'); fl++; store.set('leafgarden', { b: fl }); flies.push({ x: o.x, y: o.y, c: NCOL[fl % 9 + 1], t: rnd(0, 9), a: -1.57, loop: 0, big: 1 }); if (flies.length > 14) flies.shift(); }
  return {
    enter() { music(ID); ui.corner(() => openMap(home), { icon: 'back' }); add(1, 300, 560); add(2, 480, 640); add(3, 700, 520); say('This is the caterpillar garden. Make a ten!'); ui.btn({ x: () => view.r - 70, y: () => view.b - 74, r: 54, col: '#5fce62', art: c => { oval(c, 0, 4, 17, 22, '#fffaf0'); circ(c, -5, 0, 4, '#ffd98a'); circ(c, 5, 10, 3.4, '#ffd98a'); text(c, '+', 27, -20, 34, { col: '#fff' }); }, fn: () => { if (cats.reduce((s, a) => s + a.n, 0) >= 26) { sfx.no(); return; } const [x, y] = spot(); add(1, x, y); } }); ui.point([[300, 560], [450, 630]], 'drag', 3); },
    update(dt) { hnd.update(dt); for (const q of coc) q.u = Math.max(0, q.u - dt * 4); for (const f of flies) { f.t += dt; if (f.loop > 0) f.loop -= dt; const sp = f.loop > 0 ? 260 : 80; f.a += (Math.sin(f.t * .9 + f.x * .01) * 1.3 + (f.loop > 0 ? 7 : 0)) * dt; f.x += Math.cos(f.a) * sp * dt; f.y += Math.sin(f.a) * sp * .7 * dt; if (f.x < view.x + 60) f.a = 0; if (f.x > view.r - 60) f.a = Math.PI; if (f.y < 90) f.a = 1.2; if (f.y > 440) f.a = -1.2; } },
    draw(c) {
      const t = clock.t; backdrop(c, 'leafgd', q => { garden0(q); hill(q, 372, 10, 230, '#8fe07a', 1, view.b, '#5cc262'); meadow(q, 12, 60, x => 392 + Math.sin(x / 230 + 1) * 10, ['#ff8fbe', '#ffffff', '#ffd23b', '#b79bff']); for (const [x, y] of [[view.x + 70, 400], [view.r - 110, 396]]) bush(q, x, y, .8); }); clouds(c, t, 4, 40, 180, .85, 8); sunFace(c, view.x + 250, 110, 42, t);
      for (const q of coc) { c.save(); c.translate(q.x, q.y); c.rotate(Math.sin(t * 40) * .12 * q.u); c.scale(q.s, q.s); put(c, sprite('cocoon', 130, 170, z => { const P = pen(z); P.e(0, 0, 44, 66, '#e9f7c9'); for (let k = 0; k < 5; k++) P.l('M -40 ' + (-34 + k * 18) + ' C -16 ' + (-24 + k * 18) + ' 16 ' + (-24 + k * 18) + ' 40 ' + (-34 + k * 18), 5, '#b9dc8a'); }), 0, 0); c.restore(); }
      for (const a of cats.slice().sort((p, q) => p.ty - q.ty)) if (a !== hnd.held) { if (hnd.target === a) for (const p of a.pts) glow(c, p.x, p.y, U, '#fff6b0', .9); caterpillar(c, hnd.target === a ? Object.assign({}, a, { mood: 'wow' }) : a, t); } for (const f of flies) butterfly(c, f.x, f.y, f.big ? .95 : .75, f.c, t + f.t, Math.cos(f.a) * .35);
      if (fl) { const x = view.r - 150, y = view.y + 54; rr(c, x - 54, y - 30, 108, 60, 30, 'rgba(255,255,255,.85)'); butterfly(c, x - 22, y, .4, '#ff83bd', t); text(c, fl, x + 22, y + 1, 32, { col: INK }); }
    },
    top(c) { const a = hnd.held; if (a) caterpillar(c, a, clock.t, { walk: true }); hnd.drawBlade(c); },
    down(p) { const f = flies.find(q => Math.hypot(q.x - p.x, q.y - p.y) < 50); if (f && !cats.some(a => a.pts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < U * .6))) { f.loop = 1.1; sfx.sparkle(); fx.stars(f.x, f.y, 6); return; } hnd.down(p); }, move(p) { hnd.move(p); }, up(p) { hnd.up(p); }, test: { get cats() { return cats; }, hnd, add, get fl() { return fl; } }
  };
}

export function map(home) {
  const roam = make(5, 200, 0, 44); return levelMap({
    id: ID, title: 'Caterpillar Bridges', n: LEVELS.length, per: 8, col: '#35b96f', song: ID, home, hello: 'Caterpillar Bridges! Help the ladybirds cross.', play: i => level(i, home), hero: (c, x, y, k, o) => ladybird(c, x - 4 * k, y + 4, .8 * k, { t: o.t, sq: o.sq, star: o.mood === 'star', joy: o.talk > .2, walk: o.air, flip: o.flip < 0, gear: gearOf(ID), noShadow: o.noShadow }), extra: [{ x: () => view.r - 86, y: () => view.b - 78, r: 56, col: '#c077f0', pulse: true, art: c => butterfly(c, 0, 0, .62, '#ffcf33', clock.t), fn: () => go(() => gardenScene(home), { col: '#c077f0', name: ID }) }],
    back(c, t) { backdrop(c, 'leafmap', q => { garden0(q); hill(q, 300, 20, 250, '#8fe07a', 1.4, view.b, '#54b85e'); meadow(q, 3, 90, x => 320 + Math.sin(x / 250 + 1.4) * 20, ['#ff8fbe', '#ffffff', '#ffd23b', '#b79bff']); }); clouds(c, t, 4, 30, 160, .85, 8); const x = view.x + 80 + ((t * 26) % (view.w + 300)) - 260; roam.pts.forEach((p, i) => { p.x = x + (4 - i) * 0 + i * 44; p.y = view.b - 58; }); caterpillar(c, roam, t, { walk: true, noNum: true }); for (let k = 0; k < 3; k++) butterfly(c, 600 + Math.sin(t * .4 + k * 2) * 520, 250 + Math.sin(t * .9 + k) * 60, .6, NCOL[k * 2 + 1], t + k, Math.sin(t + k) * .3); }
  });
}
const openMap = home => go(() => map(home), { col: '#4ec28a', name: ID });
export const start = home => map(home);
const bCat = make(4, 0, 0, 38);
export function badge(c, t) { bCat.pts.forEach((p, i) => { p.x = -62 + i * 38; p.y = 16 - Math.sin(t * 2.4 - i * .8) * 6; }); bCat.mood = 'joy'; bCat.pts.forEach((p, i) => { p.c = i; }); const R = 22; for (let i = 3; i >= 0; i--) { const p = bCat.pts[i]; put(c, ballSprite(NCOL[[1, 3, 4, 6][i]], .48), p.x, p.y, .48); } face(c, bCat.pts[0].x, bCat.pts[0].y, R, 'joy', t, NCOL[1]); butterfly(c, 46, -44 + Math.sin(t * 2) * 8, .62, '#c077f0', t, .2); }
export { alpha, mix, clamp, starPath, H, dist, parse };
