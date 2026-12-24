// The stars of single games, shared so they can also appear on the home screen.
import { TAU, INK, clamp, lerp, pen, sprite, put, shade, circ, oval, light, dark, clay, svg, ellPath, rr, glow, starPath, alpha } from './draw.js';

// ---------------------------------------------------------------- Beep the robot. Feet at (x, y), about 130 tall at scale 1.
// o: t, mood ('happy' 'joy' 'sad' 'think' 'sleep'), dir ('down' 'up' 'left' 'right'), hop 0..1, sq, spin, water, arms
export function beep(c, x, y, s, o) {
  o = o || {};
  const t = o.t || 0, mood = o.mood || 'happy', d = o.dir || 'down', sq = o.sq || 0, col = o.col || '#27c3b8';
  if (!o.noShadow) shade(c, x, y, 40 * s, 12 * s, .32);
  c.save(); c.translate(x, y - (o.h || 0)); if (o.rot) c.rotate(o.rot); c.scale(s * (1 + sq * .5) * (o.spin === undefined ? 1 : Math.cos(o.spin)), s * (1 - sq));
  const lift = Math.sin(t * 2.6) * 1.6, side = d === 'left' ? -1 : d === 'right' ? 1 : 0, back = d === 'up';
  // feet
  for (const k of [-1, 1]) put(c, sprite('bp-foot', 40, 26, q => pen(q).r(-15, -9, 30, 18, 9, '#ffb52e'), s), k * 17 + side * 3, -8);
  c.translate(0, lift);
  // arms
  const arm = o.arms === undefined ? .25 + Math.sin(t * 2.6) * .06 : o.arms;
  for (const k of [-1, 1]) { c.save(); c.translate(k * 33, -46); c.rotate(-k * arm); c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#8fa3c4'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 17); c.stroke(); put(c, sprite('bp-hand', 30, 30, q => pen(q).e(0, 0, 11, 11, '#ffb52e'), s), 0, 21); c.restore(); }
  put(c, sprite('bp-body' + col, 90, 76, q => { const P = pen(q); P.r(-34, -28, 68, 54, 20, col).fr(-22, -14, 44, 28, 10, 'rgba(255,255,255,.28)'); }, s), side * 2, -38);
  if (!back) { circ(c, side * 9 - 9, -37, 5, Math.sin(t * 5) > 0 ? '#ff6f91' : '#c9486a'); circ(c, side * 9 + 9, -37, 5, Math.sin(t * 5 + 2) > 0 ? '#ffe45c' : '#d1a92a'); }
  // head
  c.save(); c.translate(side * 3, -90); c.rotate(Math.sin(t * 1.7) * .03 + side * .03);
  c.lineWidth = 5; c.strokeStyle = '#8fa3c4'; c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(side * -5, -40, Math.sin(t * 4) * 3, -47); c.stroke();
  glow(c, Math.sin(t * 4) * 3, -50, 20, mood === 'sad' ? '#8fb2ff' : '#ff6f91', .5 + Math.sin(t * 5) * .25); circ(c, Math.sin(t * 4) * 3, -50, 7, mood === 'sad' ? '#7f9dff' : '#ff6f91');
  put(c, sprite('bp-head' + col + (back ? 'b' : ''), 120, 84, q => { const P = pen(q); P.r(-52, -12, 14, 26, 7, '#ffb52e').r(38, -12, 14, 26, 7, '#ffb52e').r(-44, -32, 88, 64, 26, light(col, .1)); if (!back) P.r(-34, -23, 68, 46, 18, '#17324d', { k: .5 }); else P.fr(-20, -14, 40, 5, 2, 'rgba(0,0,0,.14)').fr(-20, -2, 40, 5, 2, 'rgba(0,0,0,.14)').fr(-20, 10, 40, 5, 2, 'rgba(0,0,0,.14)'); }, s), 0, 0);
  if (!back) {
    const e = '#8ff7ff', ox = side * 8, bl = (t % 3.4) < .12; c.strokeStyle = e; c.lineWidth = 5; c.lineCap = 'round';
    for (const k of [-1, 1]) {
      const ex = k * 14 + ox;
      if (mood === 'joy') { c.beginPath(); c.arc(ex, -2, 7, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
      else if (mood === 'sad') { c.beginPath(); c.moveTo(ex - 6, -4 + (k < 0 ? 3 : -3)); c.lineTo(ex + 6, -4 + (k < 0 ? -3 : 3)); c.stroke(); circ(c, ex, 1, 4, e); }
      else if (mood === 'dizzy') { c.lineWidth = 4; c.beginPath(); c.moveTo(ex - 5, -8); c.lineTo(ex + 5, 2); c.moveTo(ex + 5, -8); c.lineTo(ex - 5, 2); c.stroke(); c.lineWidth = 5; }
      else if (bl || mood === 'sleep') { c.beginPath(); c.moveTo(ex - 6, -3); c.lineTo(ex + 6, -3); c.stroke(); }
      else { rr(c, ex - 5.5, -11, 11, 16, 5.5, e); circ(c, ex + 1.8, -7, 2, '#fff'); }
    }
    c.lineWidth = 4; c.beginPath();
    if (o.talk > .15) { c.ellipse(ox, 12, 6, 2 + o.talk * 5, 0, 0, TAU); c.fillStyle = e; c.fill(); }
    else if (mood === 'joy') { c.moveTo(ox - 8, 8); c.quadraticCurveTo(ox, 19, ox + 8, 8); c.closePath(); c.fillStyle = e; c.fill(); }
    else if (mood === 'sad' || mood === 'dizzy') { c.arc(ox, 17, 7, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
    else if (mood === 'think') { c.moveTo(ox - 5, 12); c.lineTo(ox + 5, 12); c.stroke(); }
    else { c.arc(ox, 6, 7, Math.PI * .15, Math.PI * .85); c.stroke(); }
  }
  c.restore(); c.restore();
}

// ---------------------------------------------------------------- Roly the hedgehog. Curled up: a ball of radius r at (x, y).
export function rolyBall(c, x, y, r, rot, o) {
  o = o || {}; const t = o.t || 0, mood = o.mood || 'happy';
  c.save(); c.translate(x, y); c.rotate(rot || 0);
  put(c, sprite('roly', 250, 250, q => {
    const P = pen(q);
    for (const [n, R, len, col] of [[22, 80, 26, '#6b4436'], [18, 70, 24, '#8a5a44']]) for (let i = 0; i < n; i++) { const a = i / n * TAU; q.save(); q.rotate(a); q.fillStyle = col; q.beginPath(); q.moveTo(R - 8, -13); q.quadraticCurveTo(R + len * .6, -4, R + len, 2); q.quadraticCurveTo(R + len * .4, 10, R - 8, 13); q.closePath(); q.fill(); q.restore(); }
    P.e(0, 0, 82, 82, '#9a6750'); P.e(0, 0, 60, 60, '#ffe0bd', { k: .6 });
    q.lineCap = 'round'; q.lineWidth = 5; q.strokeStyle = 'rgba(90,50,40,.35)'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2; q.beginPath(); q.moveTo(Math.cos(a) * 66, Math.sin(a) * 66); q.lineTo(Math.cos(a) * 75, Math.sin(a) * 75); q.stroke(); }
  }, r / 82), 0, 0, r / 82);
  // the face counter-rotates a little so it is always readable
  if (o.upright) c.rotate(-(rot || 0) + (o.tilt || 0));
  const k = r / 82; c.scale(k, k); c.lineCap = 'round';
  const bl = (t % 3.1) < .13;
  for (const q of [-1, 1]) {
    if (mood === 'joy' || mood === 'wee') { c.lineWidth = 8; c.strokeStyle = INK; c.beginPath(); c.arc(q * 23, -6, 11, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (bl || mood === 'sleep') { c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.arc(q * 23, -13, 10, Math.PI * .15, Math.PI * .85); c.stroke(); }
    else if (mood === 'ouch') { c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.moveTo(q * 23 - 9, -19); c.lineTo(q * 23 + (q < 0 ? 8 : -8) * 1, -10); c.moveTo(q * 23 - 9, -1); c.lineTo(q * 23 + 8, -10); c.stroke(); }
    else { const w = mood === 'wow' ? 15 : 11; if (mood === 'wow') circ(c, q * 23, -10, 18, '#fff'); oval(c, q * 23 + (o.look || 0) * 4, -10, w * .85, w, INK); circ(c, q * 23 + 4 + (o.look || 0) * 4, -15, 4, '#fff'); }
    oval(c, q * 42, 10, 11, 8, 'rgba(255,110,130,.5)');
  }
  oval(c, 0, 8, 11, 8, '#4b2d3f'); oval(c, -3, 5, 3.5, 2.5, 'rgba(255,255,255,.6)');
  c.beginPath(); c.lineWidth = 6; c.strokeStyle = INK;
  if (mood === 'joy' || mood === 'wee') { c.moveTo(-15, 21); c.quadraticCurveTo(0, 48, 15, 21); c.closePath(); c.fillStyle = '#8a2c4b'; c.fill(); }
  else if (mood === 'wow') { c.ellipse(0, 31, 8, 10, 0, 0, TAU); c.fillStyle = '#8a2c4b'; c.fill(); }
  else if (mood === 'ouch') { c.moveTo(-14, 30); c.quadraticCurveTo(-7, 22, 0, 30); c.quadraticCurveTo(7, 37, 14, 30); c.stroke(); }
  else { c.arc(0, 17, 13, Math.PI * .15, Math.PI * .85); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- The letter monster, designed by the child.
export const MON = { cols: ['#8f6cf5', '#ff6f91', '#35c48d', '#ff9b38', '#46a6f5', '#ffcf33'], tops: ['horns', 'antenna', 'ears', 'hair', 'spikes'], eyes: [1, 2, 3], pats: ['spots', 'stripes', 'belly', 'hearts'] };
// spec: { col, top, eyes, pat } indexes. o: t, open 0..1 (mouth), mood, look [x, y], chew, sq. Feet at (x, y), about 300 tall.
export function monster(c, spec, x, y, s, o) {
  o = o || {}; const t = o.t || 0, col = MON.cols[spec.col % MON.cols.length], top = MON.tops[spec.top % MON.tops.length], pat = MON.pats[spec.pat % MON.pats.length], n = MON.eyes[spec.eyes % MON.eyes.length], sq = (o.sq || 0) + Math.sin(t * 2.3) * .012;
  shade(c, x, y, 130 * s, 26 * s, .3);
  c.save(); c.translate(x, y - (o.h || 0)); if (o.rot) c.rotate(o.rot); c.scale(s * (1 + sq * .6), s * (1 - sq));
  const id = 'mon' + spec.col + top + pat;
  put(c, sprite(id, 340, 420, q => {
    q.translate(0, 190); const P = pen(q), B = 'M 0 -290 C 78 -290 118 -226 122 -150 C 126 -60 118 -8 92 -4 C 74 -2 66 -18 48 -16 C 30 -14 22 -2 0 -2 C -22 -2 -30 -14 -48 -16 C -66 -18 -74 -2 -92 -4 C -118 -8 -126 -60 -122 -150 C -118 -226 -78 -290 0 -290 Z';
    const dk = dark(col, .25), acc = light(col, .55);
    if (top === 'horns') for (const k of [-1, 1]) { q.save(); q.scale(k, 1); P.p('M 40 -272 C 52 -300 78 -330 100 -328 C 106 -326 98 -306 90 -286 C 84 -268 78 -258 74 -250 Z', '#fff2d0'); q.restore(); }
    if (top === 'antenna') for (const k of [-1, 1]) P.l('M ' + k * 34 + ' -278 C ' + k * 40 + ' -312 ' + k * 62 + ' -322 ' + k * 70 + ' -340', 9, dk).e(k * 72, -346, 16, 16, '#ffe45c');
    if (top === 'ears') for (const k of [-1, 1]) P.e(k * 92, -262, 36, 40, col, { rot: k * .5 }).fe(k * 94, -260, 20, 24, acc, k * .5);
    if (top === 'hair') for (const [a, b, w] of [[-34, -300, -.5], [-12, -318, -.2], [14, -318, .2], [36, -298, .55], [0, -300, 0]]) P.at(a, b, w, 0, z => z.p('M -15 34 C -16 0 -8 -28 0 -34 C 8 -28 16 0 15 34 Z', dk));
    if (top === 'spikes') for (const [a, b, r] of [[-78, -262, -.7], [-42, -290, -.35], [0, -302, 0], [42, -290, .35], [78, -262, .7]]) P.at(a, b, r, 0, z => z.p('M -19 24 L 0 -30 L 19 24 Z', '#ffe45c'));
    P.p(B, col); q.save(); q.clip(svg(B));
    if (pat === 'spots') for (const [a, b, r] of [[-84, -90, 20], [-96, -160, 13], [88, -70, 18], [98, -130, 12], [-50, -44, 13], [62, -36, 11], [-66, -250, 12], [70, -240, 15]]) P.fe(a, b, r, r, alpha(dk, .5));
    if (pat === 'stripes') for (const k of [-1, 1]) for (const b of [-190, -140, -92, -48]) P.l('M ' + k * 134 + ' ' + b + ' L ' + k * 82 + ' ' + (b + 8), 17, alpha(dk, .5));
    if (pat === 'belly') P.fe(0, -62, 74, 62, acc);
    if (pat === 'hearts') for (const [a, b, r] of [[-84, -80, .22], [88, -96, .26], [-58, -36, .18], [64, -42, .2], [-94, -150, .18], [70, -246, .18]]) P.at(a, b, 0, r, z => z.fp('M 0 42 C -58 4 -46 -38 -20 -38 C -8 -38 0 -28 0 -22 C 0 -28 8 -38 20 -38 C 46 -38 58 4 0 42 Z', '#ff8fb8'));
    q.restore();
  }, s), 0, -190);
  // arms
  const wv = o.arms || 0; for (const k of [-1, 1]) { c.save(); c.translate(k * 116, -128); c.rotate(-k * (.35 + wv + Math.sin(t * 2.3 + k) * .07)); put(c, sprite('mona' + spec.col, 60, 110, q => { q.translate(0, -46); pen(q).r(-17, 0, 34, 84, 17, col); }, s), 0, 40); c.restore(); }
  // eyes
  const L = o.look || [0, 0], bl = (t % 3.7) < .13, es = n === 1 ? [[0, 46]] : n === 2 ? [[-42, 36], [42, 36]] : [[-60, 28], [0, 34], [60, 28]], ey = -206;
  for (const [ex, r] of es) {
    if (o.mood === 'joy' || bl || o.mood === 'yum') { c.lineWidth = 9; c.lineCap = 'round'; c.strokeStyle = INK; c.beginPath(); if (o.mood === 'joy' || o.mood === 'yum') c.arc(ex, ey + 8, r * .55, Math.PI * 1.1, Math.PI * 1.9); else c.arc(ex, ey - 8, r * .55, Math.PI * .1, Math.PI * .9); c.stroke(); continue; }
    put(c, sprite('eyeball', 110, 110, q => pen(q).e(0, 0, 50, 50, '#ffffff', { k: .6 }), s), ex, ey, r / 50);
    circ(c, ex + L[0] * r * .34, ey + L[1] * r * .34, r * .5, INK); circ(c, ex + L[0] * r * .34 + r * .16, ey + L[1] * r * .34 - r * .18, r * .17, '#fff');
    if (o.mood === 'yuck') { c.fillStyle = col; c.beginPath(); c.arc(ex, ey, r + 1.5, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill(); }
  }
  // mouth
  const op = clamp(o.open || 0, 0, 1), chew = o.chew ? Math.abs(Math.sin(t * 13)) : 0, w = 56 + op * 16, h = 7 + op * 64 + chew * 15, my = -138;
  c.beginPath(); c.moveTo(-w, my); c.quadraticCurveTo(0, my + (op > .1 ? -4 : 12), w, my); c.quadraticCurveTo(w * .95, my + h * 1.25, 0, my + h * 1.3 + 5); c.quadraticCurveTo(-w * .95, my + h * 1.25, -w, my); c.closePath();
  c.fillStyle = '#6d1f3f'; c.fill();
  if (op > .1 || chew > .3) { c.save(); c.clip(); oval(c, 0, my + h * 1.3 + 6, w * .62, h * .5, '#ff7f9f'); for (const [q, d] of [[-34, 1], [-12, 1], [12, 1], [34, 1]]) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(q - 10, my - 5); c.lineTo(q + 10, my - 5); c.lineTo(q, my + 15 * d); c.closePath(); c.fill(); } c.restore(); }
  else if (o.mood === 'yuck') { oval(c, 14, my + 18, 15, 19, '#ff7f9f'); }
  else { for (const q of [-22, 22]) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(q - 9, my + 4); c.lineTo(q + 9, my + 4); c.lineTo(q, my + 19); c.closePath(); c.fill(); } }
  oval(c, -88, my - 20, 15, 10, 'rgba(255,120,150,.45)'); oval(c, 88, my - 20, 15, 10, 'rgba(255,120,150,.45)');
  c.restore();
}

// ---------------------------------------------------------------- Number caterpillars: one round body part per 1.
export const NCOL = ['#ffffff', '#ff5d73', '#ff9b38', '#ffcf33', '#5fce62', '#26c1b5', '#46a6f5', '#7d7cf5', '#c077f0', '#ff83bd', '#b98a5e', '#8f98b8', '#ff7a59'];
export function ballSprite(col, s) { return sprite('nb' + col, 110, 110, q => { shade(q, 0, 46, 40, 8, .25); clay(q, ellPath(0, 0, 48, 48), col, [-48, -48, 96, 96], { d: 6 }); oval(q, -16, -24, 12, 7, 'rgba(255,255,255,.55)', -.5); }, s); }
export { lerp, starPath };
