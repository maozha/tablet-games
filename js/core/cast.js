// The stars of single games, shared so they can also appear on the home screen.
import { TAU, INK, clamp, lerp, pen, sprite, put, shade, circ, oval, light, dark, clay, svg, ellPath, rrPath, rr, glow, starPath, alpha, vgrad, rgb } from './draw.js';
import { gaze, blinking, eyeBall, blush } from './critters.js';
import { cape, wings, crown } from './gear.js';
import { prop } from './props.js';

const NONE = [], HEART = new Path2D('M 0 .9 C -1.2 .1 -1 -.8 -.42 -.8 C -.15 -.8 0 -.6 0 -.45 C 0 -.6 .15 -.8 .42 -.8 C 1 -.8 1.2 .1 0 .9 Z'), STAR = starPath(0, 0, 1, 5, .5);
const shape = (c, p, x, y, s, col, rot) => { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s, s); c.fillStyle = col; c.fill(p); c.restore(); };
const spot = (c, x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };

// ---------------------------------------------------------------- Beep the garden robot. Feet at (x, y), about 150 tall with the flower on top.
// o: t, mood ('happy' 'joy' 'star' 'sad' 'think' 'sleep' 'dizzy'), dir ('down' 'up' 'left' 'right'), h (height above the ground), sq, spin, arms, talk
export function beep(c, x, y, s, o) {
  o = o || {};
  const t = o.t || 0, mood = o.mood || 'happy', d = o.dir || 'down', sq = o.sq || 0, col = o.col || '#27c3b8', h = o.h || 0, sad = mood === 'sad' || mood === 'dizzy', glad = mood === 'joy' || mood === 'star';
  if (!o.noShadow) shade(c, x, y, 42 * s, 12 * s, .32);
  c.save(); c.translate(x, y - h); if (o.rot) c.rotate(o.rot); c.scale(s * (1 + sq * .5) * (o.spin === undefined ? 1 : Math.cos(o.spin)), s * (1 - sq));
  const lift = Math.sin(t * 2.6) * 1.6, side = d === 'left' ? -1 : d === 'right' ? 1 : 0, back = d === 'up';
  const gear = o.gear || NONE, has = k => gear.indexOf(k) >= 0;
  if (has('wings') && !back) wings(c, side * -6, -52, o.wing || .86, t, h > 2); if (has('cape') && !back) { c.save(); c.translate(0, 8); c.scale(.96, .88); cape(c, '#ff4d5e', t * (h > 2 ? 2 : 1), 2); c.restore(); }
  // boots, with little rocket flames while he is in the air
  for (const k of [-1, 1]) {
    const fx = k * 18 + side * 3; if (h > 2) { const f = Math.min(1, h / 20) * (.85 + Math.sin(t * 47 + k) * .2); glow(c, fx, 8, 24 * f, '#ffb52e', .7); oval(c, fx, 4 + 8 * f, 7, 12 * f, '#ff8a2e'); oval(c, fx, 3 + 5 * f, 4, 7.5 * f, '#fff3b0'); }
    put(c, sprite('bp-foot', 46, 32, q => pen(q).r(-17, -11, 34, 21, 10, '#ffb52e', { d: 3 }).fr(-17, 5, 34, 5.5, 2.7, '#d9801e').fe(-6, -6, 5, 2.6, 'rgba(255,255,255,.7)', -.2), s), fx, -9);
  }
  c.translate(0, lift);
  const arm = o.arms === undefined ? .25 + Math.sin(t * 2.6) * .06 : o.arms;
  for (const k of [-1, 1]) { c.save(); c.translate(k * 34, -47); c.scale(k, 1); c.rotate(-arm); put(c, sprite('bp-arm', 40, 100, q => { const P = pen(q); for (let i = 0; i < 4; i++) P.r(-5.5, 4 + i * 5.6, 11, 5.4, 2.6, i % 2 ? '#c4cfe6' : '#9fb0d0', { d: 1.4 }); P.e(0, 0, 8.5, 8.5, '#ffb52e', { d: 2 }); P.e(8.5, 27, 5, 6.4, '#f6f9ff', { rot: -.5, d: 1.6 }).e(0, 32, 11.8, 11.4, '#f6f9ff', { d: 2.8 }).r(-7.5, 20.5, 15, 6, 3, '#ffb52e', { d: 1.4 }); }, s), 0, 0); c.restore(); }
  put(c, sprite('bp-body' + col + (back ? 'b' : ''), 100, 84, q => {
    const P = pen(q), B = rrPath(-36, -31, 72, 60, 24); clay(q, B, col, [-36, -31, 72, 60], { d: 5 }); q.save(); q.clip(B); spot(q, -14, -30, 34, '#ffffff', .4); q.fillStyle = alpha(dark(col, .5), .3); q.fillRect(-40, 14, 80, 4); q.restore();
    if (back) { for (const k of [-1, 1]) P.r(k * 14 - 11, -22, 22, 38, 10, '#ff7a59', { d: 3 }).fr(k * 14 - 7, 14, 14, 6, 2, '#7a86a8').fe(k * 14 - 4, -14, 3, 5, 'rgba(255,255,255,.6)'); }
    else { P.r(-23, -19, 46, 34, 13, light(col, .72), { d: 2.6, k: .7 }); for (const k of [-1, 1]) P.e(k * 29.5, -13, 2.6, 2.6, '#ffe07a', { d: .8 }).e(k * 29.5, 6, 2.6, 2.6, '#ffe07a', { d: .8 }); }
  }, s), side * 2, -39);
  if (!back) { const p = 1 + Math.max(0, Math.sin(t * (glad ? 9 : 4))) * .16, hx = side * 9; glow(c, hx, -41, 25 * p, sad ? '#8fb2ff' : '#ff6f9f', .55); shape(c, HEART, hx, -41, 11 * p, sad ? '#7f9dff' : '#ff4f86'); oval(c, hx - 4.5 * p, -45.5, 2.6, 2, 'rgba(255,255,255,.85)', -.5); }
  if (back && has('cape')) { c.save(); c.translate(0, 18); c.scale(.8, .84); cape(c, '#ff4d5e', t * (h > 2 ? 2 : 1), 2); c.restore(); } if (back && has('wings')) wings(c, 0, -50, o.wing || .86, t, h > 2);
  // head
  c.save(); c.translate(side * 3, -92); c.rotate(Math.sin(t * 1.7) * .03 + side * .03);
  // the flower that grows on his head: it blooms when he is happy and droops when he is sad
  const sway = Math.sin(t * 3.1) * 3 - side * 5, tx = sad ? 17 + sway * .4 : sway, ty = sad ? -47 : -62; c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = '#4fae5f'; c.beginPath(); c.moveTo(0, -31); c.quadraticCurveTo(sad ? -2 : sway * .2, sad ? -62 : -47, tx, ty); c.stroke();
  for (const k of [-1, 1]) { c.save(); c.translate(sway * .1, -38); c.rotate(k * (.95 + (sad ? .4 : 0) + Math.sin(t * 3.1 + k) * .08)); oval(c, 0, -9, 4.4, 9.5, k < 0 ? '#5fce62' : '#7ed957'); c.restore(); }
  const bloom = sad ? .66 : glad ? 1.2 + Math.sin(t * 9) * .07 : 1; glow(c, tx, ty, 30 * bloom, sad ? '#8fb2ff' : '#ff8fc0', .5 + Math.sin(t * 5) * .2);
  put(c, sprite('bp-flower' + (sad ? 's' : ''), 44, 44, q => { const P = pen(q); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; P.e(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 7.8, 7.8, sad ? '#9db4ff' : '#ff83bd', { d: 1.8 }); } P.e(0, 0, 6.6, 6.6, '#ffe45c', { d: 1.6 }); }, s * 1.2), tx, ty, bloom, Math.sin(t * 1.6) * .3);
  put(c, sprite('bp-head' + col + (back ? 'b' : ''), 128, 90, q => {
    const P = pen(q), top = light(col, .1), Hd = rrPath(-46, -35, 92, 70, 31); for (const k of [-1, 1]) P.e(k * 48, 0, 9, 16, '#ffb52e', { d: 2.6 }).e(k * 51, 0, 5, 9, '#ffd77a', { d: 1.4 });
    clay(q, Hd, top, [-46, -35, 92, 70], { d: 6 }); q.save(); q.clip(Hd); spot(q, -20, -34, 46, '#ffffff', .5); q.restore(); oval(q, -20, -28.5, 13, 3.6, 'rgba(255,255,255,.65)', -.14);
    if (back) for (const yy of [-14, -3, 8]) P.fr(-19, yy, 38, 5, 2.5, 'rgba(20,40,60,.18)');
    else { const V = rrPath(-37, -24, 74, 50, 22); q.save(); q.clip(V); q.fillStyle = vgrad(q, -24, 26, '#152248', '#23407c'); q.fillRect(-40, -26, 80, 54); spot(q, 0, 26, 38, '#3fd6e8', .4); q.fillStyle = 'rgba(255,255,255,.09)'; q.beginPath(); q.moveTo(-24, -26); q.lineTo(-6, -26); q.lineTo(-26, 28); q.lineTo(-44, 28); q.closePath(); q.fill(); q.restore(); q.lineWidth = 2.6; q.strokeStyle = alpha(dark(col, .5), .55); q.stroke(V); }
  }, s), 0, 0);
  if (!back) {
    const e = '#8ff7ff', L = side ? [0, 0] : o.look || gaze(c, t, 3.1), ox = side * 8 + L[0] * 4, oy = L[1] * 2.6, op = blinking(t, 1.2); c.strokeStyle = e; c.lineWidth = 5.4; c.lineCap = 'round';
    for (const k of [-1, 1]) {
      const ex = k * 15 + ox, ey = -4 + oy;
      if (mood === 'joy') { c.beginPath(); c.arc(ex, ey + 4, 8.5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (mood === 'star') { glow(c, ex, ey, 17, '#ffe45c', .5); shape(c, STAR, ex, ey, 12 + Math.sin(t * 9 + k) * 1.2, '#ffe96b', Math.sin(t * 3) * .25); }
      else if (mood === 'sad') { c.beginPath(); c.moveTo(ex - 7, ey - 5 + (k < 0 ? 3.4 : -3.4)); c.lineTo(ex + 7, ey - 5 + (k < 0 ? -3.4 : 3.4)); c.stroke(); circ(c, ex, ey + 3, 5, e); }
      else if (mood === 'dizzy') { c.lineWidth = 4.4; c.beginPath(); c.moveTo(ex - 6, ey - 6); c.lineTo(ex + 6, ey + 6); c.moveTo(ex + 6, ey - 6); c.lineTo(ex - 6, ey + 6); c.stroke(); c.lineWidth = 5.4; }
      else if (mood === 'sleep') { c.beginPath(); c.arc(ex, ey - 2, 7, Math.PI * .15, Math.PI * .85); c.stroke(); }
      else put(c, sprite('bp-eye', 40, 46, q => { spot(q, 0, 0, 20, '#5fe8ff', .55); clay(q, rrPath(-7.4, -10.6, 14.8, 21.2, 7.4), '#a4f9ff', [-7.4, -10.6, 14.8, 21.2], { k: .5, d: 1.6 }); oval(q, 2.4, -4.6, 2.9, 3.5, '#fff'); circ(q, -2.6, 5, 1.6, 'rgba(255,255,255,.95)'); }, s), ex, ey, 1, 0, Math.max(.14, op));
    }
    for (const k of [-1, 1]) oval(c, k * 28 + ox * .7, 9 + oy, 5.4, 3.5, 'rgba(255,120,175,.85)');
    c.lineWidth = 4; c.strokeStyle = e; c.beginPath(); const my = 11 + oy;
    if (o.talk > .15) { c.ellipse(ox, my + 2, 6.4, 2 + o.talk * 5.4, 0, 0, TAU); c.fillStyle = e; c.fill(); }
    else if (glad) { c.moveTo(ox - 9, my - 2); c.quadraticCurveTo(ox, my + 13, ox + 9, my - 2); c.closePath(); c.fillStyle = e; c.fill(); }
    else if (sad) { c.arc(ox, my + 7, 7, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
    else if (mood === 'think') { c.moveTo(ox - 5, my + 2); c.lineTo(ox + 5, my + 1); c.stroke(); }
    else { c.arc(ox, my - 4, 7.4, Math.PI * .14, Math.PI * .86); c.stroke(); }
  }
  if (has('crown')) crown(c, 0, -45, 50, t);
  c.restore(); c.restore();
}

// ---------------------------------------------------------------- Roly the hedgehog. Curled up: a ball of radius r at (x, y).
export function rolyBall(c, x, y, r, rot, o) {
  o = o || {}; const t = o.t || 0, mood = o.mood || 'happy', k = r / 82;
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  put(c, sprite('roly', 260, 260, q => {
    const P = pen(q);
    // three coats of shiny prickles, each with a light tip
    for (const [n, R, len, w, a0, b0, off] of [[19, 78, 36, 17, '#5a352f', '#a56a4c', 0], [17, 70, 33, 17, '#7d4c3b', '#d79a6c', .17], [15, 62, 27, 16, '#9c6549', '#f0c08c', .05]]) for (let i = 0; i < n; i++) {
      q.save(); q.rotate(i / n * TAU + off); const g = q.createLinearGradient(R - 10, 0, R + len, 0); g.addColorStop(0, a0); g.addColorStop(.6, a0); g.addColorStop(1, b0); q.fillStyle = g; q.beginPath(); q.moveTo(R - 12, -w); q.quadraticCurveTo(R + len * .55, -w * .55, R + len, 3); q.quadraticCurveTo(R + len * .35, w * .8, R - 12, w); q.closePath(); q.fill();
      q.strokeStyle = 'rgba(255,240,220,.28)'; q.lineWidth = 2.4; q.lineCap = 'round'; q.beginPath(); q.moveTo(R + 2, -w * .5); q.quadraticCurveTo(R + len * .5, -w * .32, R + len * .82, 0); q.stroke(); q.restore();
    }
    for (const z of [-1, 1]) P.e(z * 45, -50, 17, 17, '#9c6549', { d: 3 }).fe(z * 45, -48, 9, 9, '#ffc9b0');
    P.e(0, 2, 66, 63, '#ffe2c2', { k: .7, d: 6 }); q.save(); q.clip(ellPath(0, 2, 66, 63)); spot(q, -16, -40, 60, '#ffffff', .6); spot(q, 0, 74, 52, '#ffb98a', .5); q.restore();
    // a fringe of prickles over the forehead
    for (const [a, b, w, l] of [[-40, -50, 13, 22], [40, -50, 13, 22], [-22, -59, 13, 25], [22, -59, 13, 25], [0, -63, 14, 29]]) { q.fillStyle = vgrad(q, b, b + l, '#8a5742', '#b67a58'); q.beginPath(); q.moveTo(a - w, b - 5); q.quadraticCurveTo(a - w * .3, b + l * .4, a * .9, b + l); q.quadraticCurveTo(a + w * .7, b + l * .4, a + w, b - 5); q.closePath(); q.fill(); }
    // a leaf and two berries that stuck to him on the way
    P.at(-60, -66, -.5, .5, z => z.p('M -40 36 C -46 -10 -10 -44 42 -40 C 46 10 12 46 -40 36 Z', '#6fd05c').l('M -36 33 C -20 14 4 -8 30 -30', 5, '#3f9a4c')); P.e(-44, -78, 9, 9, '#ff4d5e', { d: 2 }).e(-60, -52, 8, 8, '#ff4d5e', { d: 2 }).fe(-47, -81, 2.6, 2, '#fff').fe(-62, -54, 2.2, 1.8, '#fff');
  }, k), 0, 0, k);
  // the face counter-rotates a little so it is always readable
  if (o.upright) c.rotate(-(rot || 0) + (o.tilt || 0));
  c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
  const op = blinking(t, .8), glad = mood === 'joy' || mood === 'wee' || mood === 'star', L = o.look === undefined ? (o.upright ? gaze(c, t, .8) : [0, 0]) : [o.look, 0], b = blush(k * 1.5), a = c.globalAlpha;
  c.globalAlpha = a * .8; for (const q of [-1, 1]) put(c, b, q * 43, 17, 1.35); c.globalAlpha = a;
  for (const q of [-1, 1]) {
    c.lineWidth = 7.4; c.strokeStyle = INK;
    if (mood === 'joy' || mood === 'wee') { c.beginPath(); c.arc(q * 24, -3, 12.5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (mood === 'sleep' || (mood !== 'wow' && mood !== 'ouch' && op < .22)) { c.beginPath(); c.arc(q * 24, -12, 11, Math.PI * .15, Math.PI * .85); c.stroke(); }
    else if (mood === 'ouch') { c.beginPath(); c.moveTo(q * 24 - 9, -19); c.lineTo(q * 24 + (q < 0 ? 8 : -8), -10); c.moveTo(q * 24 - 9, -1); c.lineTo(q * 24 + 8, -10); c.stroke(); }
    else { if (mood === 'wow') { circ(c, q * 25, -9, 21, '#fff'); c.lineWidth = 2.6; c.strokeStyle = 'rgba(43,37,80,.25)'; c.stroke(); } const z = mood === 'wow' ? 1 : mood === 'star' ? 1.5 : 1.36; put(c, eyeBall('#c9702c', k * 1.5, mood === 'star'), q * 24 + L[0] * 5, -8 + L[1] * 3.4, z, 0, z * (mood === 'wow' ? 1 : op)); }
    if (mood !== 'ouch') { c.lineWidth = 4.6; c.strokeStyle = 'rgba(110,66,48,.85)'; const w = mood === 'wow' ? -6 : glad ? -2 : 0; c.beginPath(); c.moveTo(q * 24 - 9, -33 + w); c.quadraticCurveTo(q * 24, -40 + w, q * 24 + 9, -33 + w); c.stroke(); }
  }
  oval(c, 0, 13, 12, 8.6, '#4b2d3f'); oval(c, -3.6, 9.8, 4.2, 2.6, 'rgba(255,255,255,.75)', -.3);
  c.beginPath(); c.lineWidth = 5.4; c.strokeStyle = INK;
  if (glad) { c.moveTo(-16, 25); c.quadraticCurveTo(0, 30, 16, 25); c.quadraticCurveTo(14, 48, 0, 48); c.quadraticCurveTo(-14, 48, -16, 25); c.closePath(); c.fillStyle = '#8a2c4b'; c.fill(); c.save(); c.clip(); oval(c, 0, 48, 11, 9, '#ff7f9f'); rr(c, -8, 24, 16, 7, 3, '#fff'); c.restore(); }
  else if (mood === 'wow') { c.ellipse(0, 35, 8, 10, 0, 0, TAU); c.fillStyle = '#8a2c4b'; c.fill(); }
  else if (mood === 'ouch') { c.moveTo(-14, 34); c.quadraticCurveTo(-7, 26, 0, 34); c.quadraticCurveTo(7, 41, 14, 34); c.stroke(); }
  else { c.moveTo(-13, 27); c.quadraticCurveTo(-6.5, 35, 0, 27); c.quadraticCurveTo(6.5, 35, 13, 27); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- The letter monster, designed by the child.
export const MON = { cols: ['#8f6cf5', '#ff6f91', '#35c48d', '#ff9b38', '#46a6f5', '#ffcf33'], tops: ['horns', 'antenna', 'ears', 'hair', 'spikes'], eyes: [1, 2, 3], pats: ['spots', 'stripes', 'belly', 'hearts'] };
const EYES = ['#ffb52e', '#35c48d', '#ff6fa8', '#4f8ff0', '#ffcf33', '#a24ff0'];
// A furry outline: tufts along both sides, waves at the bottom.
const furry = (() => {
  let p = null;
  const cub = (a, b, d, e, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * d[i] + t * t * t * e[i]); };
  return () => {
    if (p) return p; const side = []; for (let i = 0; i <= 7; i++) side.push(cub([0, -290], [78, -290], [118, -226], [122, -150], i / 7)); for (let i = 1; i <= 7; i++) side.push(cub([122, -150], [126, -60], [118, -8], [92, -4], i / 7));
    p = new Path2D(); p.moveTo(side[0][0], side[0][1]); const tuft = (a, b, k) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [k * dy / l, -k * dx / l]; p.quadraticCurveTo(mx + n[0] * 13, my + n[1] * 13, b[0] + n[0] * 12, b[1] + n[1] * 12 + 3); p.lineTo(b[0], b[1]); };
    for (let i = 1; i < side.length; i++) tuft(side[i - 1], side[i], 1); p.bezierCurveTo(74, -2, 66, -18, 48, -16); p.bezierCurveTo(30, -14, 22, -2, 0, -2); p.bezierCurveTo(-22, -2, -30, -14, -48, -16); p.bezierCurveTo(-66, -18, -74, -2, -92, -4);
    for (let i = side.length - 1; i > 0; i--) { const a = [-side[i][0], side[i][1]], b = [-side[i - 1][0], side[i - 1][1]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l]; p.lineTo(a[0] + n[0] * 12, a[1] + n[1] * 12 + 3); p.quadraticCurveTo((a[0] + b[0]) / 2 + n[0] * 13, (a[1] + b[1]) / 2 + n[1] * 13, b[0], b[1]); }
    p.closePath(); return p;
  };
})();
// spec: { col, top, eyes, pat } indexes. o: t, open 0..1 (mouth), mood, look [x, y], chew, sq. Feet at (x, y), about 300 tall.
export function monster(c, spec, x, y, s, o) {
  o = o || {}; const t = o.t || 0, ci = spec.col % MON.cols.length, col = MON.cols[ci], top = MON.tops[spec.top % MON.tops.length], pat = MON.pats[spec.pat % MON.pats.length], n = MON.eyes[spec.eyes % MON.eyes.length], sq = (o.sq || 0) + Math.sin(t * 2.3) * .014, glad = o.mood === 'joy' || o.mood === 'yum';
  shade(c, x, y, 138 * s, 28 * s, .32);
  c.save(); c.translate(x, y - (o.h || 0)); if (o.rot) c.rotate(o.rot); c.scale(s * (1 + sq * .6), s * (1 - sq));
  const id = 'mon' + spec.col + top + pat;
  const gear = o.gear || NONE, has = k => gear.indexOf(k) >= 0; if (has('wings')) wings(c, 0, -160, 2.1, t, glad);
  // whatever grows on the head wobbles a little on its own
  c.save(); c.translate(0, -250); c.rotate(Math.sin(t * (glad ? 7 : 2.3) - .6) * (glad ? .05 : .022)); c.translate(0, 250);
  put(c, sprite(id + 't', 270, 190, q => {
    q.translate(0, 290); const P = pen(q), dk = dark(col, .25), acc = light(col, .55);
    if (top === 'horns') for (const k of [-1, 1]) { q.save(); q.scale(k, 1); P.p('M 34 -262 C 48 -300 78 -334 104 -334 C 112 -330 102 -308 94 -286 C 88 -266 80 -254 76 -240 Z', '#fff0cc'); P.l('M 60 -300 C 72 -296 84 -290 92 -284', 6, '#e8c890').l('M 47 -282 C 60 -276 74 -268 84 -262', 6, '#e8c890'); q.restore(); }
    if (top === 'antenna') for (const k of [-1, 1]) { P.l('M ' + k * 34 + ' -270 C ' + k * 40 + ' -312 ' + k * 62 + ' -322 ' + k * 70 + ' -340', 10, dk); spot(q, k * 72, -346, 30, '#ffe45c', .7); P.e(k * 72, -346, 17, 17, '#ffe45c').fe(k * 72 - 5, -352, 5, 4, '#fff'); }
    if (top === 'ears') for (const k of [-1, 1]) P.e(k * 92, -262, 40, 45, col, { rot: k * .5 }).fe(k * 94, -260, 24, 29, acc, k * .5).p('M ' + k * 70 + ' -286 C ' + k * 76 + ' -300 ' + k * 88 + ' -300 ' + k * 92 + ' -290 C ' + k * 98 + ' -298 ' + k * 108 + ' -290 ' + k * 104 + ' -280 C ' + k * 92 + ' -274 ' + k * 78 + ' -276 ' + k * 70 + ' -286 Z', light(col, .75), { d: 2 });
    if (top === 'hair') for (const [a, b, w] of [[-52, -286, -.75], [52, -286, .75], [-34, -304, -.42], [36, -304, .42], [-16, -318, -.18], [16, -318, .2], [0, -306, 0]]) P.at(a, b, w, 0, z => z.p('M -16 42 C -18 2 -8 -30 2 -40 C 10 -28 18 4 16 42 Z', b < -300 ? dk : dark(col, .14)));
    if (top === 'spikes') for (const [a, b, r] of [[-82, -262, -.75], [-44, -290, -.36], [0, -303, 0], [44, -290, .36], [82, -262, .75]]) P.at(a, b, r, 0, z => z.p('M -21 28 C -14 6 -6 -18 0 -34 C 6 -18 14 6 21 28 Z', '#ffe45c'));
  }, s), 0, -290);
  c.restore();
  put(c, sprite(id, 300, 340, q => {
    q.translate(0, 150); const P = pen(q), B = furry(), dk = dark(col, .25), acc = light(col, .55);
    for (const k of [-1, 1]) { P.e(k * 47, -7, 40, 18, dark(col, .1), { d: 4 }); for (const z of [-20, 0, 20]) P.e(k * 47 + z, 3, 7.5, 6.5, '#fff3d6', { d: 1.6 }); }
    clay(q, B, col, [-130, -300, 260, 300], { d: 10 }); q.save(); q.clip(B); spot(q, -40, -270, 150, '#ffffff', .42); spot(q, 0, 10, 130, dark(col, .55), .3);
    if (pat === 'spots') for (const [a, b, r] of [[-84, -90, 20], [-96, -160, 13], [88, -70, 18], [98, -130, 12], [-50, -44, 13], [62, -36, 11], [-66, -250, 12], [70, -240, 15]]) P.fe(a, b, r, r, alpha(dk, .5));
    if (pat === 'stripes') for (const k of [-1, 1]) for (const b of [-190, -140, -92, -48]) P.l('M ' + k * 134 + ' ' + b + ' L ' + k * 82 + ' ' + (b + 8), 17, alpha(dk, .5));
    if (pat === 'belly') { P.fe(0, -56, 78, 62, acc); for (const [a, b] of [[-20, -52], [0, -46], [20, -52], [-10, -30], [10, -30]]) P.l('M ' + (a - 7) + ' ' + b + ' Q ' + a + ' ' + (b + 9) + ' ' + (a + 7) + ' ' + b, 3.4, alpha(dk, .28)); }
    if (pat === 'hearts') for (const [a, b, r] of [[-84, -80, .22], [88, -96, .26], [-58, -36, .18], [64, -42, .2], [-94, -150, .18], [70, -246, .18]]) P.at(a, b, 0, r, z => z.fp('M 0 42 C -58 4 -46 -38 -20 -38 C -8 -38 0 -28 0 -22 C 0 -28 8 -38 20 -38 C 46 -38 58 4 0 42 Z', '#ff8fb8'));
    // short strokes that look like fur
    for (const [a, b] of [[-104, -112], [-72, -124], [106, -108], [76, -58], [-40, -272], [30, -276], [-106, -196], [104, -196], [-30, -62], [34, -70], [-76, -20], [4, -26]]) P.l('M ' + (a - 9) + ' ' + b + ' Q ' + (a - 5) + ' ' + (b + 9) + ' ' + a + ' ' + b + ' Q ' + (a + 5) + ' ' + (b + 9) + ' ' + (a + 9) + ' ' + b, 3.4, 'rgba(255,255,255,.26)');
    q.restore();
  }, s), 0, -150);
  // arms with soft paws
  const wv = o.arms || 0; for (const k of [-1, 1]) { c.save(); c.translate(k * 112, -130); c.scale(k, 1); c.rotate(-(.35 + wv + Math.sin(t * 2.3 + k) * .07)); put(c, sprite('mona' + spec.col, 84, 124, q => { q.translate(0, -48); const P = pen(q); P.p('M -17 -4 C -10 -14 12 -14 17 -2 C 20 20 22 44 20 62 C 20 84 -20 84 -20 62 C -22 44 -20 20 -17 -4 Z', col, { d: 5 }); P.p('M -23 46 C -14 54 -8 48 -2 54 C 4 48 12 54 22 46 C 28 60 24 90 0 90 C -24 90 -28 60 -23 46 Z', light(col, .22), { d: 4 }); for (const z of [-12, 0, 12]) P.e(z, 85, 5.4, 6.4, '#fff3d6', { d: 1.4 }); }, s), 0, 44); c.restore(); }
  // eyes
  const L = o.look || gaze(c, t, 2.2), op = blinking(t, 2.2), es = n === 1 ? [[0, 52]] : n === 2 ? [[-43, 40], [43, 40]] : [[-64, 30], [0, 37], [64, 30]], ey = -204;
  for (const [ex, r] of es) {
    if (glad || op < .22) { c.lineWidth = 10; c.lineCap = 'round'; c.strokeStyle = INK; c.beginPath(); if (glad) c.arc(ex, ey + 10, r * .58, Math.PI * 1.1, Math.PI * 1.9); else c.arc(ex, ey - 8, r * .58, Math.PI * .1, Math.PI * .9); c.stroke(); continue; }
    c.save(); c.translate(ex, ey); if (op < 1) c.scale(1, op); put(c, sprite('eyeball', 116, 116, q => { shade(q, 0, 8, 56, 52, .3); pen(q).e(0, 0, 50, 50, '#ffffff', { k: .5 }); }, s), 0, 0, r / 50);
    put(c, sprite('moniris' + ci, 70, 70, q => { const p = ellPath(0, 0, 31, 31), k = EYES[ci]; q.fillStyle = vgrad(q, -31, 31, dark(k, .55), k, light(k, .35)); q.fill(p); q.lineWidth = 4; q.strokeStyle = dark(k, .6); q.stroke(p); circ(q, 0, 0, 17.5, '#1b1538'); oval(q, 10, -13, 9.6, 11, '#fff', .4); circ(q, -11, 12, 5, 'rgba(255,255,255,.92)'); }, s), L[0] * r * .3, L[1] * r * .28, r / 50);
    c.restore();
    if (o.mood === 'yuck') { c.fillStyle = col; c.beginPath(); c.arc(ex, ey, r + 1.5, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill(); }
    c.lineWidth = 6.5; c.lineCap = 'round'; c.strokeStyle = dark(col, .45); c.beginPath(); c.arc(ex, ey, r + 1, Math.PI * 1.14, Math.PI * 1.86); if (n < 3 || ex) { const k = ex < 0 ? -1 : 1; for (const a of ex ? [.3, .12] : [.3, .12, .88, .7]) { const z = (ex ? (k > 0 ? -a : a - 1) : -a) * Math.PI; c.moveTo(ex + Math.cos(z) * (r + 1), ey + Math.sin(z) * (r + 1)); c.lineTo(ex + Math.cos(z) * (r + 11), ey + Math.sin(z) * (r + 11)); } } c.stroke();
  }
  // mouth
  const om = clamp(o.open || 0, 0, 1), chew = o.chew ? Math.abs(Math.sin(t * 13)) : 0, w = 58 + om * 16, h = 8 + om * 64 + chew * 15, my = -138;
  c.beginPath(); c.moveTo(-w, my); c.quadraticCurveTo(0, my + (om > .1 ? -4 : 13), w, my); c.quadraticCurveTo(w * .95, my + h * 1.25, 0, my + h * 1.3 + 5); c.quadraticCurveTo(-w * .95, my + h * 1.25, -w, my); c.closePath();
  c.fillStyle = om > .1 ? vgrad(c, my, my + h * 1.3, '#4d1434', '#8a2c4b') : '#6d1f3f'; c.fill();
  if (om > .1 || chew > .3) { c.save(); c.clip(); oval(c, 0, my + h * 1.3 + 6, w * .64, h * .52, '#ff7f9f'); oval(c, 0, my + h * 1.3 + 12, w * .1, h * .34, '#f0607f'); for (const q of [-36, -12, 12, 36]) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(q - 11, my - 6); c.lineTo(q + 11, my - 6); c.quadraticCurveTo(q + 7, my + 12, q, my + 17); c.quadraticCurveTo(q - 7, my + 12, q - 11, my - 6); c.closePath(); c.fill(); } c.restore(); }
  else if (o.mood === 'yuck') { oval(c, 14, my + 18, 15, 19, '#ff7f9f'); }
  else for (const q of [-23, 23]) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(q - 10, my + 4); c.lineTo(q + 10, my + 4); c.quadraticCurveTo(q + 6, my + 16, q, my + 21); c.quadraticCurveTo(q - 6, my + 16, q - 10, my + 4); c.closePath(); c.fill(); }
  const b = blush(s * 2.6), a = c.globalAlpha; c.globalAlpha = a * .75; put(c, b, -88, my - 18, 2.1); put(c, b, 88, my - 18, 2.1); c.globalAlpha = a;
  if (has('bowtie')) prop(c, 'bow', 0, Math.max(-62, my + h * 1.3 + 32), 104, Math.sin(t * 2.3) * .04, s); if (has('crown')) crown(c, 0, -308, 112, t, Math.sin(t * 2.3 - .6) * .03);
  c.restore();
}

// ---------------------------------------------------------------- Number caterpillars: one round body part per 1.
export const NCOL = ['#ffffff', '#ff5d73', '#ff9b38', '#ffcf33', '#5fce62', '#26c1b5', '#46a6f5', '#7d7cf5', '#c077f0', '#ff83bd', '#b98a5e', '#8f98b8', '#ff7a59'];
export function ballSprite(col, s) {
  return sprite('nb' + col, 116, 116, q => {
    shade(q, 0, 47, 41, 8, .25); const p = ellPath(0, 0, 48, 48); clay(q, p, col, [-48, -48, 96, 96], { d: 5 }); q.save(); q.clip(p); spot(q, -14, -40, 62, '#ffffff', .55); spot(q, 6, 50, 46, light(col, .7), .75);
    q.restore(); oval(q, -17, -25, 13, 7.5, 'rgba(255,255,255,.85)', -.5); circ(q, -31, -8, 3.6, 'rgba(255,255,255,.7)');
  }, s);
}
export { lerp, starPath, rgb };
