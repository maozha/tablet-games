// Backgrounds: skies, clouds, hills, trees, water. Big static pictures are cached as one layer.
import { TAU, INK, pen, sprite, put, light, dark, alpha, circ, oval, vgrad, seeded, lerp, miniFace, glow, pxScale } from './draw.js';
import { view, W, H } from './engine.js';

let backs = new Map();
export function clearBackdrops() { backs = new Map(); }
// Draw a full-screen picture once, then re-use it.
export function backdrop(c, key, fn) {
  const k = key + '|' + Math.round(view.w) + 'x' + Math.round(view.h) + '|' + pxScale().toFixed(2);
  let s = backs.get(k);
  if (!s) {
    if (backs.size > 2) backs.clear();
    s = document.createElement('canvas'); s.width = Math.ceil(view.w * view.px); s.height = Math.ceil(view.h * view.px);
    const q = s.getContext('2d'); q.setTransform(view.px, 0, 0, view.px, -view.x * view.px, -view.y * view.px);
    fn(q); backs.set(k, s);
  }
  c.drawImage(s, view.x, view.y, view.w, view.h);
}
export function sky(c, ...cols) { c.fillStyle = vgrad(c, view.y, view.b, ...cols); c.fillRect(view.x - 2, view.y - 2, view.w + 4, view.h + 4); }
export function cloud(c, x, y, s, a, kind) {
  const p = sprite('cloud' + (kind || 0), 300, 170, q => {
    const L = kind === 1 ? [[-90, 26, 44], [-46, -2, 54], [14, -22, 62], [72, 4, 50], [104, 30, 36], [0, 34, 56]] : [[-70, 24, 46], [-20, -8, 60], [46, 4, 52], [88, 32, 34], [10, 36, 50]];
    q.fillStyle = '#ffffff'; q.beginPath(); for (const [cx, cy, r] of L) { q.moveTo(cx + r, cy); q.arc(cx, cy, r, 0, TAU); } q.fill();
    q.globalCompositeOperation = 'source-atop'; q.fillStyle = vgrad(q, -70, 85, 'rgba(255,255,255,0)', 'rgba(255,255,255,0)', 'rgba(150,185,235,.45)'); q.fillRect(-150, -85, 300, 170);
  }, s);
  const o = c.globalAlpha; c.globalAlpha = o * (a === undefined ? .95 : a); put(c, p, x, y, s); c.globalAlpha = o;
}
// Drifting clouds. `n` clouds between y0 and y1.
export function clouds(c, t, n, y0, y1, a, speed) {
  const span = view.w + 420;
  for (let i = 0; i < n; i++) { const s = .5 + ((i * 37) % 10) / 16, x = view.x - 200 + ((i * 397 + t * (speed || 9) * (.6 + s)) % span); cloud(c, x, lerp(y0, y1, ((i * 53) % 10) / 10), s, a, i % 2); }
}
export function hill(c, y, amp, len, col, phase, bottom, col2) {
  c.beginPath(); c.moveTo(view.x - 5, bottom || view.b + 5);
  for (let x = view.x - 5; x <= view.r + 12; x += 12) c.lineTo(x, y + Math.sin(x / len + (phase || 0)) * amp + Math.sin(x / (len * .43) + (phase || 0) * 2) * amp * .3);
  c.lineTo(view.r + 12, bottom || view.b + 5); c.closePath();
  c.fillStyle = vgrad(c, y - amp, Math.min(bottom || view.b, y + 340), light(col, .14), col2 || dark(col, .1)); c.fill();
}
export const hillY = (x, y, amp, len, phase) => y + Math.sin(x / len + (phase || 0)) * amp + Math.sin(x / (len * .43) + (phase || 0) * 2) * amp * .3;
export function tree(c, x, y, s, kind, col) {
  col = col || '#5cc262';
  const p = sprite('tree' + (kind || 0) + col, 240, 300, q => {
    const P = pen(q); q.translate(0, 140);
    if (kind === 1) { P.r(-10, -46, 20, 50, 6, '#9a6440'); P.p('M 0 -150 L 72 -36 C 40 -22 -40 -22 -72 -36 Z', dark(col, .16)); P.p('M 0 -200 L 60 -84 C 34 -70 -34 -70 -60 -84 Z', dark(col, .08)); P.p('M 0 -248 L 46 -136 C 26 -122 -26 -122 -46 -136 Z', col); }
    else if (kind === 2) { P.p('M -9 0 C -7 -60 -8 -90 -4 -120 L 6 -120 C 8 -90 8 -60 12 0 Z', '#c39a6b'); for (const [a, k] of [[-2.7, 1], [-2.1, .9], [-1.2, .9], [-.5, 1], [-1.6, .8]]) P.at(0, -120, a + 1.57, k, z => z.p('M -8 0 C -26 -40 -18 -84 0 -104 C 14 -84 22 -40 8 0 Z', col)); }
    else { P.p('M -13 2 C -9 -40 -10 -70 -8 -100 L 10 -100 C 11 -70 11 -40 16 2 Z', '#9a6440'); P.e(-52, -124, 50, 46, dark(col, .1)).e(52, -122, 50, 46, dark(col, .08)).e(0, -168, 62, 58, col).e(0, -112, 52, 42, light(col, .05)); q.globalAlpha = .4; for (const [a, b, r] of [[-30, -186, 9], [16, -196, 7], [-62, -134, 7], [40, -140, 8]]) circ(q, a, b, r, '#fff'); }
  }, s);
  put(c, p, x, y - 140 * s, s);
}
export function bush(c, x, y, s, col) { col = col || '#57bd5c'; put(c, sprite('bush' + col, 170, 90, q => { const P = pen(q); P.e(-42, 14, 36, 30, dark(col, .08)).e(42, 14, 36, 30, dark(col, .08)).e(0, 2, 44, 40, col); }, s), x, y - 36 * s, s); }
export function tuft(c, x, y, s, col) { c.strokeStyle = col || '#4dae52'; c.lineWidth = 4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 3 * s, y - 10 * s, x - 11 * s, y - 16 * s); c.moveTo(x, y); c.lineTo(x, y - 20 * s); c.moveTo(x, y); c.quadraticCurveTo(x + 3 * s, y - 10 * s, x + 11 * s, y - 16 * s); c.stroke(); }
export function bloom(c, x, y, s, col) { put(c, sprite('bloom' + col, 44, 60, q => { const P = pen(q); P.l('M 0 0 C 2 10 -1 20 0 29', 4, '#4dae52'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; P.e(Math.cos(a) * 9, -10 + Math.sin(a) * 9, 7.6, 7.6, col); } P.e(0, -10, 6, 6, '#ffd23b'); }, s), x, y - 28 * s, s); }
// Scatter of grass and flowers over a hill line; same every time for one seed.
export function meadow(c, seed, n, fy, cols) {
  const r = seeded(seed); const list = [];
  for (let i = 0; i < n; i++) list.push([view.x + r() * view.w, r(), r(), r()]);
  for (const q of list) { const y = fy(q[0]) + q[1] * q[1] * 200 + 8, s = .6 + (y - fy(q[0])) / 260; if (q[2] < .55) tuft(c, q[0], y, s, 'rgba(40,130,70,.45)'); else bloom(c, q[0], y, s * .8, cols[Math.floor(q[3] * cols.length)]); }
}
export function sunFace(c, x, y, r, t, mood) {
  glow(c, x, y, r * 3, '#fff0a0', .7);
  c.save(); c.translate(x, y); c.save(); c.rotate(t * .12);
  c.fillStyle = '#ffc52e'; for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); const k = 1 + Math.sin(t * 2 + i * 2) * .06; c.moveTo(r * 1.08, -r * .17); c.quadraticCurveTo(r * 1.5 * k, 0, r * 1.08, r * .17); c.closePath(); c.fill(); }
  c.restore();
  put(c, sprite('sunball', 200, 200, q => pen(q).e(0, 0, 96, 96, '#ffd43b'), r / 96), 0, 0, r / 96);
  miniFace(c, 0, -r * .04, r * .33, mood); c.restore();
}
export function moonFace(c, x, y, r) { glow(c, x, y, r * 2.8, '#cfe0ff', .5); put(c, sprite('moonball', 200, 200, q => { const P = pen(q); P.e(0, 0, 96, 96, '#fff2c4'); P.fe(-40, -34, 15, 13, '#ecd999').fe(44, 28, 18, 16, '#ecd999').fe(20, -52, 9, 8, '#ecd999').fe(-34, 46, 10, 9, '#ecd999'); }, r / 96), x, y, r / 96); miniFace(c, x, y, r * .3, 'sleep'); }
export function stars(c, t, n, y1, seed) {
  const r = seeded(seed || 7);
  for (let i = 0; i < n; i++) { const x = view.x + r() * view.w, y = view.y + r() * (y1 - view.y), z = 1.2 + r() * 2.6, k = r() * 9; c.globalAlpha = .45 + .55 * Math.abs(Math.sin(t * (.5 + r() * .8) + k)); circ(c, x, y, z, '#fff'); }
  c.globalAlpha = 1;
}
// Rolling water surface filling everything below y.
export function water(c, y, t, col, o) {
  o = o || {};
  const amp = o.amp || 7, n = o.rows || 3;
  for (let i = 0; i < n; i++) {
    const yy = y + i * (o.gap || 34), k = i / Math.max(1, n - 1);
    c.beginPath(); c.moveTo(view.x - 5, view.b + 5);
    for (let x = view.x - 5; x <= view.r + 14; x += 14) c.lineTo(x, yy + Math.sin(x / 58 + t * (1.1 + i * .22) * (i % 2 ? -1 : 1) + i * 2) * amp);
    c.lineTo(view.r + 14, view.b + 5); c.closePath();
    c.fillStyle = o.clear ? alpha(light(col, .25 - k * .25), .5) : vgrad(c, yy - amp, view.b, light(col, .34 - k * .22), dark(col, .1 + k * .06)); c.fill();
    c.strokeStyle = 'rgba(255,255,255,' + (.42 - k * .22) + ')'; c.lineWidth = 3; c.stroke();
  }
}
export function sparkles(c, t, n, x0, y0, w, h, seed) { const r = seeded(seed || 3); for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h, k = Math.max(0, Math.sin(t * 1.3 + r() * 20)); if (k > .6) { c.globalAlpha = (k - .6) * 2; circ(c, x, y, 2.6, '#fff'); } } c.globalAlpha = 1; }
// Wooden sign board / panel.
export function board(c, x, y, w, h, col, r) { put(c, sprite('board' + w + 'x' + h + (col || '') + (r || ''), w + 40, h + 44, q => { q.fillStyle = 'rgba(40,20,90,.2)'; const P = pen(q); P.fr(-w / 2, -h / 2 + 12, w, h, r || 34, 'rgba(40,20,90,.22)').r(-w / 2, -h / 2, w, h, r || 34, col || '#fff8ea', { d: 5, k: .8 }); }, 1), x, y); }
export { W, H, INK, oval };
