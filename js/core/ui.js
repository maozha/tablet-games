// Buttons, particles, the pointing hint hand, captions and the end-of-level party.
import { TAU, INK, clamp, lerp, rnd, pick, clay, ellPath, rrPath, rr, circ, oval, light, dark, alpha, svg, sprite, put, shade, glow, starPath, text, textW, title } from './draw.js';
import { W, H, view, clock, layers, stage, go, ease, after } from './engine.js';
import { sfx, say, onSay, speaking } from './audio.js';
import { settings } from './store.js';

// ---------------------------------------------------------------- particles
const COLS = ['#ff5d73', '#ff9b2f', '#ffd02e', '#4ecb71', '#35b4f0', '#9b6cf5', '#ff8fc7'];
let parts = [], shakeA = 0, hushed = false; // hushed: the game behind a party still runs, but its smoke must not drift across the stage
const STAR = starPath(0, 0, 1, 5, .52), HEART = new Path2D('M 0 .9 C -1.2 .1 -1 -.8 -.42 -.8 C -.15 -.8 0 -.6 0 -.45 C 0 -.6 .15 -.8 .42 -.8 C 1 -.8 1.2 .1 0 .9 Z');
export const fx = {
  add(p) { if (parts.length < 420 && !(hushed && p.kind === 'puff')) parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, t: 0, size: 8, end: 0, rot: 0, vr: 0, col: '#fff', kind: 'dot', a: 1 }, p)); },
  burst(x, y, o) { o = o || {}; const n = o.n || 14; for (let i = 0; i < n; i++) { const a = (o.dir === undefined ? rnd(0, TAU) : o.dir + rnd(-1, 1) * (o.spread || .6)), v = rnd(.35, 1) * (o.speed || 320); fx.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: o.g === undefined ? 500 : o.g, drag: o.drag || 1.2, life: rnd(.6, 1) * (o.life || .8), size: rnd(.6, 1) * (o.size || 11), kind: o.kind || 'dot', col: pick(o.cols || COLS), rot: rnd(0, TAU), vr: rnd(-6, 6), t: -(o.delay || 0) }); } },
  stars(x, y, n) { fx.burst(x, y, { n: n || 12, kind: 'star', size: 17, speed: 380, cols: ['#ffd02e', '#ffe68a', '#ffb52e'] }); },
  hearts(x, y, n) { for (let i = 0; i < (n || 4); i++) fx.add({ x: x + rnd(-26, 26), y: y + rnd(-10, 10), vx: rnd(-24, 24), vy: rnd(-120, -70), life: rnd(.9, 1.4), size: rnd(10, 18), kind: 'heart', col: pick(['#ff5d8a', '#ff8fb0']), t: -i * .08 }); },
  notes(x, y) { fx.add({ x: x + rnd(-14, 14), y, vx: rnd(-30, 30), vy: rnd(-110, -70), life: 1.2, size: 22, kind: 'note', col: pick(COLS) }); },
  puff(x, y, n, col, o) { o = o || {}; for (let i = 0; i < (n || 7); i++) fx.add({ x: x + rnd(-12, 12), y: y + rnd(-6, 6), vx: rnd(-90, 90), vy: rnd(-60, 15) + (o.up || 0), drag: 2.4, life: rnd(.4, .8), size: rnd(12, 24), end: 1.7, kind: 'puff', col: col || '#ffffff', a: .7 }); },
  splash(x, y, n, col) { for (let i = 0; i < (n || 14); i++) fx.add({ x: x + rnd(-18, 18), y, vx: rnd(-170, 170), vy: rnd(-420, -170), g: 1100, life: rnd(.5, .8), size: rnd(5, 11), kind: 'dot', col: pick(col ? [col, light(col, .4)] : ['#bfe9ff', '#7fd0ff', '#ffffff']) }); fx.ring(x, y, '#ffffff', 70, .35); },
  ring(x, y, col, r, flat) { fx.add({ x, y, size: r || 60, life: .55, kind: 'ring', col: col || '#fff', flat: flat || 1 }); },
  crumbs(x, y, col) { fx.burst(x, y, { n: 8, speed: 170, size: 6, cols: [col || '#e0a35e', light(col || '#e0a35e', .4)], g: 900, life: .5 }); },
  // a rocket climbs up and bursts into two rings of sparks
  firework(x, y) {
    const a = pick(COLS), b = pick(COLS), up = .42; fx.add({ x: x + rnd(-24, 24), y: y + 300, vy: -300 / up, life: up, size: 5, end: 1, kind: 'spark', col: '#fff3c0' });
    for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, v = i % 2 ? 350 : 225; fx.add({ x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, g: 170, drag: 1.5, life: rnd(.95, 1.3), size: i % 2 ? 6.5 : 5, end: .2, kind: 'spark', col: i % 2 ? a : light(b, .2), t: -up }); }
    fx.add({ x, y, size: 150, life: .35, kind: 'flash', col: light(a, .4), t: -up }); after(up, () => sfx.firework());
  },
  confetti(n) { for (let i = 0; i < (n || 90); i++) { const left = i % 2; fx.add({ x: left ? view.x - 10 : view.r + 10, y: rnd(view.y + view.h * .35, view.y + view.h * .75), vx: (left ? 1 : -1) * rnd(260, 1050), vy: rnd(-900, -300), g: 620, drag: 1.1, life: rnd(1.7, 3), size: rnd(9, 17), kind: 'rect', col: pick(COLS), rot: rnd(0, TAU), vr: rnd(-9, 9), t: -rnd(0, .35) }); } },
  word(x, y, s, col, size) { fx.add({ x, y, vy: -60, drag: .8, life: 1.3, size: size || 40, kind: 'word', col: col || '#ffffff', s }); },
  shake(a) { shakeA = Math.max(shakeA, a); },
  get shakeX() { return shakeA ? Math.sin(clock.t * 71) * shakeA : 0; }, get shakeY() { return shakeA ? Math.cos(clock.t * 57) * shakeA : 0; },
  reset() { parts = []; shakeA = 0; },
  update(dt) {
    shakeA = shakeA > .2 ? shakeA * Math.pow(.002, dt) : 0;
    for (const p of parts) { p.t += dt; if (p.t < 0) continue; p.vy += p.g * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
    parts = parts.filter(p => p.t < p.life);
  },
  // during a party the fireworks belong behind the hero and the confetti in front of everything, so the party paints them itself
  draw(c) { if (!party) fx.paint(c); },
  paint(c, sky) {
    for (const p of parts) {
      if (p.t < 0 || (sky !== undefined && sky !== (p.kind === 'spark' || p.kind === 'flash'))) continue;
      const u = p.t / p.life, k = lerp(1, p.end, u * u), s = p.size * (p.end ? k : Math.sqrt(Math.max(0, 1 - u)));
      c.globalAlpha = p.a * (u > .65 ? (1 - u) / .35 : 1);
      if (p.kind === 'dot') circ(c, p.x, p.y, Math.max(.1, s * .6), p.col);
      else if (p.kind === 'puff') circ(c, p.x, p.y, Math.max(.1, s), p.col);
      else if (p.kind === 'ring') { c.strokeStyle = p.col; c.lineWidth = 7 * (1 - u) + .5; c.beginPath(); c.ellipse(p.x, p.y, p.size * ease.outC(u), p.size * ease.outC(u) * p.flat, 0, 0, TAU); c.stroke(); }
      else if (p.kind === 'spark') { c.strokeStyle = p.col; c.lineWidth = Math.max(.5, s); c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .06, p.y - p.vy * .06); c.stroke(); }
      else if (p.kind === 'flash') glow(c, p.x, p.y, p.size * (.6 + u), p.col, (1 - u) * .9);
      else if (p.kind === 'word') text(c, p.s, p.x, p.y, p.size * clamp(p.t * 7, .2, 1), { col: p.col, out: INK, ow: 8 });
      else {
        c.save(); c.translate(p.x, p.y);
        if (p.kind === 'rect') { c.rotate(p.rot); c.scale(1, Math.cos(p.t * 8 + p.rot)); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size * .32, p.size, p.size * .64); }
        else if (p.kind === 'star') { c.rotate(p.rot); c.scale(s, s); c.fillStyle = p.col; c.fill(STAR); }
        else if (p.kind === 'heart') { c.rotate(Math.sin(p.t * 5) * .25); c.scale(p.size, p.size); c.fillStyle = p.col; c.fill(HEART); }
        else if (p.kind === 'note') { c.rotate(Math.sin(p.t * 6) * .2); c.scale(p.size / 30, p.size / 30); c.fillStyle = p.col; c.strokeStyle = p.col; c.lineWidth = 5; oval(c, -6, 12, 9, 7, p.col, -.3); c.beginPath(); c.moveTo(2, 11); c.lineTo(2, -16); c.quadraticCurveTo(14, -12, 13, 0); c.stroke(); }
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }
};

// ---------------------------------------------------------------- icons (100 x 100, white on buttons)
const A = Math.PI;
export const ICONS = {
  home(c) { c.beginPath(); c.moveTo(-34, 2); c.lineTo(0, -32); c.lineTo(34, 2); c.stroke(); c.beginPath(); c.moveTo(-23, 0); c.lineTo(-23, 30); c.lineTo(23, 30); c.lineTo(23, 0); c.lineTo(0, -21); c.closePath(); c.fill(); },
  back(c) { c.beginPath(); c.moveTo(12, -28); c.lineTo(-18, 0); c.lineTo(12, 28); c.stroke(); },
  next(c) { c.beginPath(); c.moveTo(-28, 0); c.lineTo(24, 0); c.moveTo(4, -24); c.lineTo(28, 0); c.lineTo(4, 24); c.stroke(); },
  play(c) { c.beginPath(); c.moveTo(-16, -27); c.lineTo(28, 0); c.lineTo(-16, 27); c.closePath(); c.fill(); c.stroke(); },
  stop(c) { c.beginPath(); c.rect(-20, -20, 40, 40); c.fill(); c.stroke(); },
  again(c) { c.beginPath(); c.arc(0, 2, 26, -A * .28, A * 1.35); c.stroke(); c.beginPath(); c.moveTo(-2, -38); c.lineTo(20, -20); c.lineTo(-6, -8); c.closePath(); c.fill(); },
  speaker(c) { c.beginPath(); c.moveTo(-34, -12); c.lineTo(-20, -12); c.lineTo(0, -28); c.lineTo(0, 28); c.lineTo(-20, 12); c.lineTo(-34, 12); c.closePath(); c.fill(); c.lineWidth = 8; c.beginPath(); c.arc(4, 0, 15, -.9, .9); c.stroke(); c.beginPath(); c.arc(4, 0, 29, -.85, .85); c.stroke(); },
  check(c) { c.beginPath(); c.moveTo(-26, 2); c.lineTo(-7, 22); c.lineTo(28, -22); c.stroke(); },
  cross(c) { c.beginPath(); c.moveTo(-20, -20); c.lineTo(20, 20); c.moveTo(20, -20); c.lineTo(-20, 20); c.stroke(); },
  lock(c) { c.beginPath(); c.arc(0, -10, 15, A, 0); c.stroke(); rr(c, -25, -9, 50, 38, 9, '#fff'); },
  star(c) { c.save(); c.scale(36, 36); c.fill(STAR); c.restore(); },
  hint(c) { c.beginPath(); c.arc(0, -8, 22, A * .8, A * 2.2); c.lineTo(9, 20); c.lineTo(-9, 20); c.closePath(); c.fill(); c.lineWidth = 7; c.beginPath(); c.moveTo(-8, 31); c.lineTo(8, 31); c.stroke(); },
  camera(c) { rr(c, -34, -18, 68, 46, 11, '#fff'); rr(c, -14, -29, 28, 16, 5, '#fff'); c.globalCompositeOperation = 'destination-out'; circ(c, 0, 5, 14, '#000'); c.globalCompositeOperation = 'source-over'; circ(c, 0, 5, 7, '#fff'); },
  book(c) { c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(-18, -30, -34, -24); c.lineTo(-34, 22); c.quadraticCurveTo(-18, 16, -4, 27); c.lineTo(-4, -16); c.closePath(); c.fill(); c.beginPath(); c.moveTo(4, -16); c.quadraticCurveTo(18, -30, 34, -24); c.lineTo(34, 22); c.quadraticCurveTo(18, 16, 4, 27); c.closePath(); c.fill(); },
  bin(c) { rr(c, -20, -12, 40, 42, 8, '#fff'); rr(c, -28, -26, 56, 10, 5, '#fff'); rr(c, -9, -34, 18, 9, 4, '#fff'); },
  undo(c) { c.beginPath(); c.moveTo(-24, 24); c.quadraticCurveTo(28, 30, 26, 0); c.quadraticCurveTo(24, -20, -14, -14); c.stroke(); c.beginPath(); c.moveTo(-4, -34); c.lineTo(-30, -13); c.lineTo(-2, 6); c.closePath(); c.fill(); },
  map(c) { for (const [x, y] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) rr(c, x - 13, y - 13, 26, 26, 7, '#fff'); },
  gear(c) { for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * A / 4); rr(c, -7, -34, 14, 18, 4, '#fff'); c.restore(); } c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill(); c.globalCompositeOperation = 'destination-out'; circ(c, 0, 0, 10, '#000'); c.globalCompositeOperation = 'source-over'; },
  dice(c) { rr(c, -27, -27, 54, 54, 13, '#fff'); c.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]]) circ(c, x, y, 5, '#000'); c.globalCompositeOperation = 'source-over'; },
  one(c) { circ(c, 0, -15, 14, '#fff'); c.beginPath(); c.moveTo(-24, 30); c.quadraticCurveTo(-22, 4, 0, 4); c.quadraticCurveTo(22, 4, 24, 30); c.closePath(); c.fill(); },
  two(c) { for (const k of [-1, 1]) { circ(c, k * 17, -14, 11, '#fff'); c.beginPath(); c.moveTo(k * 17 - 15, 26); c.quadraticCurveTo(k * 17 - 14, 3, k * 17, 3); c.quadraticCurveTo(k * 17 + 14, 3, k * 17 + 15, 26); c.closePath(); c.fill(); } },
  up(c) { arrow(c, -A / 2); }, down(c) { arrow(c, A / 2); }, left(c) { arrow(c, A); }, right(c) { arrow(c, 0); },
  spin(c) { c.beginPath(); c.arc(0, 0, 24, -A * .1, A * 1.3); c.stroke(); c.beginPath(); c.moveTo(4, -38); c.lineTo(24, -20); c.lineTo(-2, -10); c.closePath(); c.fill(); },
  plus(c) { c.beginPath(); c.moveTo(0, -24); c.lineTo(0, 24); c.moveTo(-24, 0); c.lineTo(24, 0); c.stroke(); },
  music(c) { oval(c, -13, 20, 12, 9, '#fff', -.3); c.lineWidth = 8; c.beginPath(); c.moveTo(-3, 18); c.lineTo(-3, -26); c.lineTo(24, -18); c.stroke(); },
  tablet(c) { c.lineWidth = 7; c.strokeRect(-22, -30, 44, 60); c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 10); c.moveTo(-10, 1); c.lineTo(0, 12); c.lineTo(10, 1); c.stroke(); },
  heart(c) { c.save(); c.scale(33, 33); c.fill(HEART); c.restore(); },
  blocks(c) { rr(c, -33, 2, 31, 28, 6, '#fff'); rr(c, 2, 2, 31, 28, 6, '#fff'); rr(c, -16, -30, 32, 28, 6, '#fff'); for (const x of [-10, 4]) rr(c, x, -36, 7, 9, 2, '#fff'); }
};
function arrow(c, a) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-28, 0); c.lineTo(22, 0); c.moveTo(4, -22); c.lineTo(27, 0); c.lineTo(4, 22); c.stroke(); c.restore(); }
export function icon(c, name, x, y, size, col) {
  put(c, sprite('ic/' + name + (col || ''), 110, 110, q => {
    q.fillStyle = '#fff'; q.strokeStyle = '#fff'; q.lineWidth = 13; q.lineCap = 'round'; q.lineJoin = 'round';
    ICONS[name](q);
    if (col) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, 999, 999); }
  }, size / 100), x, y, size / 100);
}

// ---------------------------------------------------------------- buttons
const val = v => (typeof v === 'function' ? v() : v);
function drawBtn(c, b) {
  const x = val(b.x), y = val(b.y), r = b.r;
  if (b.w) {
    const s = sprite('btnw' + b.w + 'x' + b.h + b.col, b.w + 24, b.h + 30, q => { shade(q, 0, b.h / 2 + 3, b.w * .54, 13, .4); rr(q, -b.w / 2, -b.h / 2 + 7, b.w, b.h, b.h / 2, dark(b.col, .38)); }, 1);
    const f = sprite('btnf' + b.w + 'x' + b.h + b.col, b.w + 8, b.h + 8, q => clay(q, rrPath(-b.w / 2, -b.h / 2, b.w, b.h, b.h / 2), b.col, [-b.w / 2, -b.h / 2, b.w, b.h], { d: 4 }), 1);
    c.save(); c.translate(x, y); c.scale(b.sc, b.sc); put(c, s, 0, 0); put(c, f, 0, b.press * 6 - 2);
    if (b.label) text(c, b.label, b.icon ? 22 : 0, b.press * 6 - 1, b.h * .36, { col: '#fff', out: dark(b.col, .42), ow: 6, max: b.w - (b.icon ? 92 : 40) });
    if (b.icon) icon(c, b.icon, b.label ? -b.w / 2 + 38 : 0, b.press * 6 - 2, b.h * .56);
    c.restore(); return;
  }
  const s = sprite('btn' + r + b.col, r * 2 + 20, r * 2 + 28, q => { shade(q, 0, r + 1, r * .95, 11, .42); circ(q, 0, 6, r, dark(b.col, .38)); }, 1);
  const f = sprite('btc' + r + b.col, r * 2 + 6, r * 2 + 6, q => { clay(q, ellPath(0, 0, r, r), b.col, [-r, -r, r * 2, r * 2], { d: r * .1 }); oval(q, -r * .32, -r * .56, r * .3, r * .15, 'rgba(255,255,255,.5)', -.5); }, 1);
  c.save(); c.translate(x, y); c.scale(b.sc, b.sc); put(c, s, 0, 0); put(c, f, 0, b.press * 5 - 2);
  if (b.pulse) { c.globalAlpha = .5 - (clock.t * 1.2 % 1) * .5; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, r * (1 + (clock.t * 1.2 % 1) * .4), 0, TAU); c.stroke(); c.globalAlpha = 1; }
  if (b.icon) icon(c, b.icon, 0, b.press * 5 - 2, r * 1.32); else if (b.label) text(c, b.label, 0, b.press * 5 - 2, r * .8, { col: '#fff', out: dark(b.col, .42), ow: 8, max: r * 1.5 });
  if (b.art) { c.translate(0, b.press * 5 - 2); b.art(c, b); }
  c.restore();
}
const hits = (b, p, k) => { const x = val(b.x), y = val(b.y); return b.w ? Math.abs(p.x - x) < b.w / 2 + k && Math.abs(p.y - y) < b.h / 2 + k : Math.hypot(p.x - x, p.y - y) < b.r + k; };

// How the end-of-level party looks and what happens in it: party.js fills this in.
export const show = { start() {}, update() {}, draw() {}, down() {} };
let btns = [], cap = null, party = null, lastSaid = '', lastTouch = 0;
const hand = { on: false, pts: null, mode: '', t: 0, delay: 0 };
export const ui = {
  capY: null,
  reset() { ui.capY = null; btns = []; cap = null; party = null; hand.on = false; lastSaid = ''; lastTouch = clock.t; },
  btn(o) { const b = Object.assign({ x: 0, y: 0, r: 38, col: '#ff9b2f', icon: '', label: '', on: true, show: true, sc: 1, press: 0, tgt: 1 }, o); btns.push(b); if (o.pop) { b.sc = 0; } return b; },
  remove(b) { btns = btns.filter(q => q !== b); },
  // Standard corner buttons: house (leave) and, when there is something to repeat, a speaker.
  corner(leave, o) {
    o = o || {};
    ui.btn({ x: () => view.x + 54, y: () => view.y + 54, icon: o.icon || 'home', col: o.col || '#ff7a59', fn: () => { sfx.tap(); leave(); } });
    if (!o.noSpeak) ui.btn({ x: () => view.r - 54, y: () => view.y + 54, icon: 'speaker', col: '#35b4f0', fn: () => { if (o.repeat) o.repeat(); else if (lastSaid) say(lastSaid); } });
  },
  get lastSaid() { return lastSaid; }, set lastSaid(v) { lastSaid = v; },
  idle: () => clock.t - lastTouch,
  // The hint hand. ui.point([[x, y], [x2, y2]], 'drag' | 'tap' | 'swipe', delaySeconds)
  point(pts, mode, delay) { hand.on = true; hand.pts = pts; hand.mode = mode || 'tap'; hand.t = 0; hand.delay = delay || 0; },
  unpoint() { hand.on = false; },
  get pointing() { return hand.on; },
  // End-of-level party.
  party(o) {
    party = Object.assign({ t: 0, title: 'Hooray!', who: 'bear', btn: [] }, o);
    hand.on = false; cap = null;
    sfx.win(); fx.confetti(110);
    const col = ['#4ecb71', '#35b4f0', '#ff9b2f'];
    const list = [];
    if (o.next) list.push({ icon: 'next', r: 66, col: col[0], fn: o.next, pulse: true });
    if (o.again) list.push({ icon: 'again', r: 46, col: col[1], fn: o.again });
    if (o.map) list.push({ icon: 'map', r: 46, col: col[2], fn: o.map });
    if (list.length === 3) { const [n, a, m] = list; n.x = W / 2; a.x = W / 2 - 150; m.x = W / 2 + 150; } else if (list.length === 2) { list[0].x = W / 2 + 60; list[1].x = W / 2 - 80; } else if (list.length) list[0].x = W / 2;
    party.btn = list.map((b, i) => Object.assign({ y: H - 118, sc: 0, press: 0, tgt: 1, on: true, show: true, wait: .7 + i * .12 }, b));
    show.start(party);
    if (o.say) say(o.say);
  },
  get partying() { return !!party; },
  endParty() { party = null; },
  update(dt) {
    const go1 = b => { if (b.wait > 0) { b.wait -= dt; return; } b.sc += (b.tgt * (b.show ? 1 : 0) - b.sc) * Math.min(1, dt * 13); b.press += ((b.held ? 1 : 0) - b.press) * Math.min(1, dt * 26); };
    btns.forEach(go1);
    if (cap) { cap.t += dt; if (cap.t > cap.life) cap = null; }
    if (party) { party.t += dt; party.btn.forEach(go1); show.update(dt, party); }
    if (hand.on) { if (hand.delay > 0) hand.delay -= dt; else hand.t += dt; }
  },
  draw(c) {
    if (cap && settings.words && !party) drawCaption(c);
    if (!still) for (const b of btns) if (b.sc > .01) drawBtn(c, b);
    if (hand.on && hand.delay <= 0 && !party) drawHand(c);
    if (party) { if (!still) show.dim(c, clamp(party.t * 3, 0, 1)); show.draw(c, party); if (hand.on && hand.delay <= 0) drawHand(c); }
  },
  down(p) {
    lastTouch = clock.t;
    if (party) { for (const b of party.btn) if (b.sc > .5 && hits(b, p, 14)) { b.held = p.id; return true; } show.down(p, party); return true; }
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (b.show && b.on && b.sc > .4 && hits(b, p, 8)) { b.held = p.id; return true; } }
    return false;
  },
  move() { lastTouch = clock.t; },
  up(p) {
    for (const b of (party ? party.btn : btns).slice()) if (b.held === p.id) { b.held = 0; if (hits(b, p, 26)) { b.press = 1; sfx.pop(2); b.fn(b); } }
  }
};
onSay((t, dur, o) => { if (!o.once) lastSaid = t; cap = { s: t, t: 0, life: dur + 1.1 }; });

function drawCaption(c) {
  const size = 21, max = Math.min(view.w - 250, 860), w = Math.min(textW(cap.s, size) + 52, max), a = clamp(Math.min(cap.t * 6, (cap.life - cap.t) * 4), 0, 1);
  c.globalAlpha = a;
  const y = ui.capY ? ui.capY() : view.y + 44;
  rr(c, W / 2 - w / 2, y - 22, w, 46, 23, 'rgba(255,255,255,.9)');
  text(c, cap.s, W / 2, y + 1, size, { col: INK, max: w - 44, wt: 13 });
  c.globalAlpha = 1;
}
function handSprite() {
  return sprite('hand', 130, 150, c => {
    c.translate(-4, -58);
    const p = svg('M -11 10 C -11 -6 11 -6 11 10 L 12 46 C 15 38 30 39 31 49 C 35 43 48 46 48 56 C 52 52 63 57 62 66 L 60 92 C 58 110 46 120 28 120 L 12 120 C -4 120 -14 112 -22 100 L -41 74 C -48 62 -34 53 -26 62 L -11 77 Z');
    c.save(); c.translate(3, 6); c.fillStyle = 'rgba(40,20,90,.28)'; c.fill(p); c.restore();
    c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = INK; c.stroke(p); clay(c, p, '#ffffff', [-45, -4, 108, 124], { d: 5 });
    c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = '#c9c3e6'; c.beginPath(); c.moveTo(12, 48); c.lineTo(12, 66); c.moveTo(31, 52); c.lineTo(31, 68); c.moveTo(48, 60); c.lineTo(47, 74); c.stroke();
  }, 1);
}
function drawHand(c) {
  const h = hand, P = h.pts.map(q => (typeof q === 'function' ? q() : q)); if (!P[0]) return;
  const cyc = h.mode === 'tap' ? 1.25 : 2.1, u = (h.t % cyc) / cyc;
  let x = P[0][0], y = P[0][1], press = 0, a = 1;
  if (h.mode === 'tap') { press = u > .35 && u < .65 ? 1 : 0; const k = Math.abs(u - .5); y += ease.io(clamp((k - .12) * 3, 0, 1)) * 26; x += ease.io(clamp((k - .12) * 3, 0, 1)) * 14; }
  else { const v = clamp((u - .16) / .56, 0, 1), k = ease.io(v) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(k)); x = lerp(P[i][0], P[i + 1][0], k - i); y = lerp(P[i][1], P[i + 1][1], k - i); press = u > .1 && u < .78 ? 1 : 0; a = clamp(Math.min(u * 9, (1 - u) * 7), 0, 1); }
  c.globalAlpha = a;
  if (press) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.globalAlpha = a * .8; c.beginPath(); c.arc(x, y, 26 + Math.sin(h.t * 12) * 3, 0, TAU); c.stroke(); c.globalAlpha = a; }
  put(c, handSprite(), x + 6, y + 58, press ? .92 : 1, -.2);
  c.globalAlpha = 1;
}
// ---------------------------------------------------------------- the scene itself is the bottom layer
const paint = (c, s) => { c.save(); if (shakeA) c.translate(fx.shakeX, fx.shakeY); s.draw(c); c.restore(); if (s.top) s.top(c); };
// Behind a party the game stands still. One dimmed picture of it is enough, and a weak tablet has its hands free for the party.
let still = null, noRoom = false; // noRoom: the tablet has no memory for one more picture
const thaw = () => { if (still) { still.width = still.height = 0; still = null; } };
function freeze(c, s) {
  const cv = document.createElement('canvas'); cv.width = c.canvas.width; cv.height = c.canvas.height; cv.px = view.px; const q = cv.getContext('2d'); if (!q) { noRoom = true; return null; }
  q.setTransform(view.px, 0, 0, view.px, -view.x * view.px, -view.y * view.px); paint(q, s); for (const b of btns) if (b.sc > .01) drawBtn(q, b); show.dim(q); return cv;
}
export const sceneLayer = {
  update(dt) { const s = stage.scene; hushed = !!party; if (s && s.update) s.update(dt); hushed = false; },
  draw(c) {
    const s = stage.scene; if (!s) return; if (!party || party.t < 1 || noRoom) { thaw(); paint(c, s); return; }
    if (!still || still.width !== c.canvas.width || still.height !== c.canvas.height || still.px !== view.px) { thaw(); still = freeze(c, s); if (!still) { paint(c, s); return; } }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, still.width, still.height); c.drawImage(still, 0, 0); c.restore();
  },
  down(p) { const s = stage.scene; if (s && s.down) { s.down(p); return true; } return false; },
  move(p) { const s = stage.scene; if (s && s.move) s.move(p); },
  up(p) { const s = stage.scene; if (s && s.up) s.up(p); }
};
layers.push(sceneLayer, fx, ui);

// A round progress row: small dots that fill in as rounds are finished.
export function pips(c, n, done, x, y, col) {
  const g = Math.min(34, 460 / n), x0 = x - (n - 1) * g / 2;
  rr(c, x0 - 22, y - 16, (n - 1) * g + 44, 32, 16, 'rgba(255,255,255,.55)');
  for (let i = 0; i < n; i++) { circ(c, x0 + i * g, y, 9, i < done ? (col || '#ffb52e') : 'rgba(60,40,120,.18)'); if (i < done) circ(c, x0 + i * g - 2.5, y - 3, 2.6, 'rgba(255,255,255,.8)'); }
}
export { go, speaking, drawBtn, alpha };
