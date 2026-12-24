// Drawing toolkit: colours, shapes, soft "clay" shading, sprite cache and a hand-made rounded font.

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.random() * (b - a);
export const irnd = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
export function shuffle(src) {
  const a = src.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
// Seeded random numbers, for scenery that must look the same every time.
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- colours
export const INK = '#2b2550';
const hexes = new Map(), mixes = new Map();
export function rgb(h) {
  let v = hexes.get(h);
  if (!v) {
    let s = h.slice(1);
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const n = parseInt(s, 16);
    v = [n >> 16, (n >> 8) & 255, n & 255];
    hexes.set(h, v);
  }
  return v;
}
export function mix(a, b, t) {
  const k = a + b + t;
  let v = mixes.get(k);
  if (!v) {
    const p = rgb(a), q = rgb(b);
    v = '#' + [0, 1, 2].map(i => Math.round(lerp(p[i], q[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join('');
    if (mixes.size > 5000) mixes.clear();
    mixes.set(k, v);
  }
  return v;
}
export const light = (c, t) => mix(c, '#fffdf4', t);
export const dark = (c, t) => mix(c, '#2a1a5e', t);
export const alpha = (h, a) => { const v = rgb(h); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')'; };

// ---------------------------------------------------------------- paths
const svgs = new Map(), boxes = new Map(), inverses = new WeakMap();
export function svg(d) { let p = svgs.get(d); if (!p) { p = new Path2D(d); svgs.set(d, p); } return p; }
// Bounding box from the numbers in an absolute path (M L C Q Z only).
export function bbox(d) {
  let b = boxes.get(d);
  if (!b) {
    const n = d.match(/-?\d*\.?\d+/g).map(Number);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); }
    b = [x0, y0, x1 - x0, y1 - y0];
    boxes.set(d, b);
  }
  return b;
}
export function rrTo(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}
export function rrPath(x, y, w, h, r) { const p = new Path2D(); rrTo(p, x, y, w, h, r); return p; }
export function rr(c, x, y, w, h, r, col) { c.beginPath(); rrTo(c, x, y, w, h, r); c.fillStyle = col; c.fill(); }
export function circ(c, x, y, r, col) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); }
export function oval(c, x, y, rx, ry, col, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = col; c.fill(); }
export function ellPath(x, y, rx, ry, rot) { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot || 0, 0, TAU); return p; }
export function vgrad(c, y0, y1, ...cols) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  cols.forEach((k, i) => g.addColorStop(cols.length === 1 ? 0 : i / (cols.length - 1), k));
  return g;
}
export function starPath(x, y, r, n, inner, rot) {
  const p = new Path2D();
  n = n || 5; inner = inner || .5; rot = rot || 0;
  // rounded star: curve through the tips
  const pts = [];
  for (let i = 0; i < n * 2; i++) { const a = rot - Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * inner : r; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length], z = pts[(i + pts.length - 1) % pts.length];
    const t = .24;
    const ax = lerp(a[0], z[0], t), ay = lerp(a[1], z[1], t), bx = lerp(a[0], b[0], t), by = lerp(a[1], b[1], t);
    if (i) p.lineTo(ax, ay); else p.moveTo(ax, ay);
    p.quadraticCurveTo(a[0], a[1], bx, by);
  }
  p.closePath();
  return p;
}
function inverse(p) {
  let q = inverses.get(p);
  if (!q) { q = new Path2D(p); q.rect(-3000, -3000, 6000, 6000); inverses.set(p, q); }
  return q;
}

// Soft modelling-clay look: gradient body, a shaded lower-right rim and a light upper-left rim.
export function clay(c, p, col, b, o) {
  o = o || {};
  const k = o.k === undefined ? 1 : o.k;
  const d = o.d || Math.max(1.4, Math.min(b[2], b[3]) * .085);
  const g = c.createLinearGradient(0, b[1], 0, b[1] + b[3]);
  g.addColorStop(0, light(col, .17 * k)); g.addColorStop(.5, col); g.addColorStop(1, dark(col, .13 * k));
  c.fillStyle = g;
  c.fill(p);
  if (k <= 0) return;
  const q = inverse(p);
  c.save();
  c.clip(p);
  c.translate(-d, -d * 1.15);
  c.fillStyle = alpha(dark(col, .6), .24 * k);
  c.fill(q, 'evenodd');
  c.translate(d * 1.75, d * 2);
  c.fillStyle = 'rgba(255,255,255,' + .32 * k + ')';
  c.fill(q, 'evenodd');
  c.restore();
}

// Short-hand painter used for all the hand-drawn pictures.
export function pen(c) {
  const P = {
    c,
    e(x, y, rx, ry, col, o) { clay(c, ellPath(x, y, rx, ry, o && o.rot), col, [x - rx, y - ry, rx * 2, ry * 2], o); return P; },
    r(x, y, w, h, r, col, o) { clay(c, rrPath(x, y, w, h, r), col, [x, y, w, h], o); return P; },
    p(d, col, o) { clay(c, svg(d), col, bbox(d), o); return P; },
    s(x, y, r, col, o) { clay(c, starPath(x, y, r, o && o.n, o && o.inner, o && o.rot), col, [x - r, y - r, r * 2, r * 2], o); return P; },
    fe(x, y, rx, ry, col, rot) { oval(c, x, y, rx, ry, col, rot); return P; },
    fr(x, y, w, h, r, col) { rr(c, x, y, w, h, r, col); return P; },
    fp(d, col) { c.fillStyle = col; c.fill(svg(d)); return P; },
    l(d, w, col, cap) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = cap || 'round'; c.lineJoin = 'round'; c.stroke(svg(d)); return P; },
    face(x, y, s, mood) { miniFace(c, x, y, s, mood); return P; },
    at(x, y, rot, sc, fn) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sc) c.scale(sc, sc); fn(P); c.restore(); return P; }
  };
  return P;
}

// Tiny friendly face for objects (sun, train, bricks...). s = eye spacing.
export function miniFace(c, x, y, s, mood) {
  c.save();
  c.translate(x, y);
  c.fillStyle = INK; c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = s * .17;
  if (mood === 'joy' || mood === 'sleep') {
    for (const k of [-1, 1]) { c.beginPath(); if (mood === 'joy') c.arc(k * s, 0, s * .32, Math.PI * 1.1, Math.PI * 1.9); else c.arc(k * s, -s * .15, s * .32, .15 * Math.PI, .85 * Math.PI); c.stroke(); }
  } else {
    for (const k of [-1, 1]) { oval(c, k * s, 0, s * .26, s * .34, INK); circ(c, k * s + s * .09, -s * .13, s * .1, '#fff'); }
  }
  oval(c, -s * 1.55, s * .5, s * .3, s * .2, 'rgba(255,110,140,.45)');
  oval(c, s * 1.55, s * .5, s * .3, s * .2, 'rgba(255,110,140,.45)');
  c.beginPath();
  if (mood === 'joy') { c.moveTo(-s * .5, s * .32); c.quadraticCurveTo(0, s * 1.35, s * .5, s * .32); c.closePath(); c.fillStyle = '#8c2f4a'; c.fill(); }
  else if (mood === 'o' || mood === 'sleep') { c.ellipse(0, s * .6, s * .16, s * .2, 0, 0, TAU); c.fillStyle = '#8c2f4a'; c.fill(); }
  else if (mood === 'sad') { c.arc(0, s * .95, s * .4, Math.PI * 1.2, Math.PI * 1.8); c.strokeStyle = INK; c.stroke(); }
  else { c.arc(0, s * .28, s * .42, .18 * Math.PI, .82 * Math.PI); c.strokeStyle = INK; c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- sprite cache
// Tablets allow only a limited amount of canvas memory, so pictures that were not used for a while are thrown away when the budget is full.
let PX = 2, area = 0, frameNo = 0;
const cache = new Map(), BUDGET = 26e6; // pixels, about 100 MB
export const pxScale = () => PX;
export const nextFrame = () => { frameNo++; };
export const cacheInfo = () => ({ n: cache.size, mb: Math.round(area * 4 / 1048576) });
function forget(k) { const s = cache.get(k); if (s) { area -= s.cv.width * s.cv.height; cache.delete(k); s.cv.width = s.cv.height = 1; } }
export function setPx(v) { if (Math.abs(v - PX) > .02) { PX = v; for (const k of Array.from(cache.keys())) forget(k); } }
export function dropSprites(prefix) { for (const k of Array.from(cache.keys())) if (!prefix || k.indexOf(prefix) === 0) forget(k); }
function tidy() { const old = Array.from(cache.entries()).filter(e => e[1].f < frameNo - 90).sort((a, b) => a[1].f - b[1].f); for (const [k] of old) { if (area < BUDGET * .7) break; forget(k); } }
// Draw once into an off-screen canvas of w x h units (origin in the centre), sharp at drawing scale `sc`.
export function sprite(key, w, h, fn, sc) {
  const res = Math.min(6, Math.max(.5, Math.ceil((sc || 1) * PX * 2) / 2));
  const k = key + '@' + res;
  let s = cache.get(k);
  if (!s) {
    const cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.ceil(w * res)); cv.height = Math.max(1, Math.ceil(h * res));
    const c = cv.getContext('2d');
    c.scale(res, res); c.translate(w / 2, h / 2);
    fn(c);
    s = { cv, w, h, f: frameNo }; cache.set(k, s); area += cv.width * cv.height;
    if (area > BUDGET) tidy();
  }
  s.f = frameNo;
  return s;
}
export function put(c, s, x, y, sc, rot, sy) {
  sc = sc === undefined ? 1 : sc;
  if (!rot && sy === undefined) { c.drawImage(s.cv, x - s.w * sc / 2, y - s.h * sc / 2, s.w * sc, s.h * sc); return; }
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sc, sy === undefined ? sc : sy);
  c.drawImage(s.cv, -s.w / 2, -s.h / 2, s.w, s.h);
  c.restore();
}
export function shade(c, x, y, rx, ry, a) {
  const s = sprite('~shade', 128, 128, k => { const g = k.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, 'rgba(30,18,70,1)'); g.addColorStop(.55, 'rgba(30,18,70,.55)'); g.addColorStop(1, 'rgba(30,18,70,0)'); k.fillStyle = g; k.fillRect(-64, -64, 128, 128); }, .5);
  const o = c.globalAlpha; c.globalAlpha = o * (a === undefined ? .28 : a);
  c.drawImage(s.cv, x - rx, y - ry, rx * 2, ry * 2);
  c.globalAlpha = o;
}
export function glow(c, x, y, r, col, a) {
  const s = sprite('~glow' + col, 128, 128, k => { const g = k.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, alpha(col, 1)); g.addColorStop(.35, alpha(col, .5)); g.addColorStop(1, alpha(col, 0)); k.fillStyle = g; k.fillRect(-64, -64, 128, 128); }, .5);
  const o = c.globalAlpha; c.globalAlpha = o * (a === undefined ? 1 : a);
  c.drawImage(s.cv, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = o;
}

// ---------------------------------------------------------------- the font
// Every glyph is a list of pen strokes, so letters can be drawn on any tablet *and* traced by a finger.
// Units: capitals 0..100, small letters start at 38, baseline 100, tails to 134.
// "E cx cy rx ry a0 a1" is an elliptical arc in degrees (0 = right, 90 = down).
const GLYPH = {
  a: [56, 'E 28 69 28 31 -30 -390', 'M 56 40 L 56 100'], b: [56, 'M 0 0 L 0 100', 'E 28 69 28 31 180 540'],
  c: [50, 'E 28 69 28 31 -42 -318'], d: [56, 'E 28 69 28 31 -30 -390', 'M 56 0 L 56 100'],
  e: [55, 'M 2 69 L 55 69 E 28 69 27 31 0 -318'], f: [36, 'M 38 5 C 26 -5 13 2 13 22 L 13 100', 'M 0 40 L 32 40'],
  g: [56, 'E 28 69 28 31 -30 -390', 'M 56 40 L 56 106 C 56 140 14 140 5 121'], h: [48, 'M 0 0 L 0 100', 'M 0 66 C 4 28 48 26 48 64 L 48 100'],
  i: [0, 'M 0 40 L 0 100', 'M 0 13 L 0 13.6'], j: [22, 'M 22 40 L 22 108 C 22 131 8 135 0 126', 'M 22 13 L 22 13.6'],
  k: [42, 'M 0 0 L 0 100', 'M 40 40 L 2 74', 'M 15 63 L 43 100'], l: [12, 'M 0 0 L 0 84 C 0 97 6 101 14 99'],
  m: [74, 'M 0 40 L 0 100', 'M 0 64 C 3 30 37 28 37 62 L 37 100', 'M 37 64 C 40 30 74 28 74 62 L 74 100'], n: [48, 'M 0 40 L 0 100', 'M 0 66 C 4 28 48 28 48 64 L 48 100'],
  o: [58, 'E 29 69 29 31 -90 -450'], p: [56, 'M 0 40 L 0 134', 'E 28 69 28 31 180 540'],
  q: [60, 'E 28 69 28 31 -30 -390', 'M 56 40 L 56 134 L 67 125'], r: [32, 'M 0 40 L 0 100', 'M 0 66 C 3 42 18 33 34 42'],
  s: [44, 'M 43 50 C 35 34 3 34 4 53 C 5 73 45 65 45 84 C 45 105 8 105 0 89'], t: [36, 'M 14 13 L 14 82 C 14 100 28 104 37 96', 'M 0 40 L 33 40'],
  u: [48, 'M 0 40 L 0 74 C 0 110 48 108 48 72', 'M 48 40 L 48 100'], v: [50, 'M 0 40 L 25 100 L 50 40'],
  w: [76, 'M 0 40 L 19 100 L 38 48 L 57 100 L 76 40'], x: [46, 'M 0 40 L 46 100', 'M 46 40 L 0 100'],
  y: [50, 'M 0 40 L 25 97', 'M 50 40 L 9 134'], z: [46, 'M 0 40 L 44 40 L 0 100 L 46 100'],
  A: [68, 'M 0 100 L 34 0 L 68 100', 'M 13 66 L 55 66'], B: [58, 'M 0 0 L 0 100', 'M 0 0 L 26 0 C 58 0 58 46 26 46 L 0 46', 'M 26 46 C 68 46 68 100 28 100 L 0 100'],
  C: [68, 'E 40 50 40 50 -45 -315'], D: [68, 'M 0 0 L 0 100', 'M 0 0 L 22 0 C 84 0 84 100 22 100 L 0 100'],
  E: [50, 'M 50 0 L 0 0 L 0 100 L 52 100', 'M 0 48 L 42 48'], F: [46, 'M 50 0 L 0 0 L 0 100', 'M 0 48 L 40 48'],
  G: [76, 'E 40 50 40 50 -45 -345 L 78 54 L 48 54'], H: [62, 'M 0 0 L 0 100', 'M 62 0 L 62 100', 'M 0 50 L 62 50'],
  I: [28, 'M 14 0 L 14 100', 'M 0 0 L 28 0', 'M 0 100 L 28 100'], J: [38, 'M 38 0 L 38 70 C 38 109 2 109 0 78'],
  K: [54, 'M 0 0 L 0 100', 'M 52 0 L 2 58', 'M 19 40 L 56 100'], L: [46, 'M 0 0 L 0 100 L 48 100'],
  M: [80, 'M 0 100 L 6 0 L 40 66 L 74 0 L 80 100'], N: [62, 'M 0 100 L 0 0 L 62 100 L 62 0'],
  O: [84, 'E 42 50 42 50 -90 -450'], P: [54, 'M 0 0 L 0 100', 'M 0 0 L 28 0 C 62 0 62 54 28 54 L 0 54'],
  Q: [86, 'E 42 50 42 50 -90 -450', 'M 54 74 L 84 104'], R: [58, 'M 0 0 L 0 100', 'M 0 0 L 28 0 C 60 0 60 50 28 50 L 0 50', 'M 28 50 L 58 100'],
  S: [58, 'M 56 16 C 46 -6 2 -6 4 25 C 6 54 60 42 60 74 C 60 108 8 108 0 82'], T: [62, 'M 32 0 L 32 100', 'M 0 0 L 64 0'],
  U: [62, 'M 0 0 L 0 62 C 0 113 62 113 62 62 L 62 0'], V: [66, 'M 0 0 L 34 100 L 68 0'],
  W: [92, 'M 0 0 L 22 100 L 46 22 L 70 100 L 92 0'], X: [60, 'M 0 0 L 60 100', 'M 60 0 L 0 100'],
  Y: [62, 'M 0 0 L 32 48 L 64 0', 'M 32 48 L 32 100'], Z: [58, 'M 0 0 L 58 0 L 0 100 L 60 100'],
  0: [60, 'E 30 50 30 50 -90 -450'], 1: [24, 'M 0 20 L 22 0 L 22 100'], 2: [56, 'M 2 26 C 4 -10 56 -8 54 28 C 53 52 18 72 0 100 L 56 100'],
  3: [56, 'M 2 14 C 14 -6 52 -4 50 24 C 49 44 30 47 20 47 C 36 47 56 52 56 74 C 56 107 10 109 0 84'], 4: [60, 'M 40 0 L 0 66 L 60 66', 'M 43 38 L 43 100'],
  5: [56, 'M 50 0 L 8 0 L 4 44 C 22 30 58 36 56 68 C 54 106 10 108 0 84'], 6: [58, 'M 46 2 C 18 12 0 44 0 70 E 29 70 29 30 180 -180'],
  7: [54, 'M 0 0 L 54 0 L 18 100'], 8: [58, 'M 29 47 C -5 40 0 0 29 0 C 58 0 63 40 29 47 C -10 55 -8 100 29 100 C 66 100 68 55 29 47'],
  9: [58, 'E 29 30 29 30 0 -360 C 58 60 50 84 30 100'],
  '!': [0, 'M 0 0 L 0 64', 'M 0 99 L 0 99.6'], '?': [48, 'M 0 20 C 2 -10 50 -8 48 24 C 47 46 24 46 24 68', 'M 24 99 L 24 99.6'],
  '.': [0, 'M 0 99 L 0 99.6'], ',': [4, 'M 4 97 L 0 113'], "'": [0, 'M 0 0 L 0 14'], '-': [26, 'M 0 62 L 26 62'], '+': [44, 'M 0 56 L 44 56', 'M 22 34 L 22 78'],
  '=': [42, 'M 0 44 L 42 44', 'M 0 70 L 42 70'], ':': [0, 'M 0 54 L 0 54.6', 'M 0 96 L 0 96.6'], '/': [36, 'M 36 0 L 0 100'],
  '%': [62, 'E 13 22 13 20 0 360', 'M 56 0 L 6 100', 'E 50 78 13 20 0 360'], '(': [16, 'M 18 -6 C -6 26 -6 78 18 108'], ')': [16, 'M 0 -6 C 24 26 24 78 0 108'], ' ': [14]
};
const STROKE = 17, GAP = 28;
const glyphs = new Map();
function parseStroke(d) {
  const tk = d.match(/[A-Z]|-?\d*\.?\d+/g), path = new Path2D(), pts = [];
  let i = 0, x = 0, y = 0, op = '';
  const num = () => Number(tk[i++]);
  const to = (nx, ny) => { x = nx; y = ny; pts.push([x, y]); };
  while (i < tk.length) {
    if (/[A-Z]/.test(tk[i])) op = tk[i++];
    if (op === 'M') { const a = num(), b = num(); path.moveTo(a, b); to(a, b); }
    else if (op === 'L') { const a = num(), b = num(), x0 = x, y0 = y, n = Math.max(1, Math.round(dist(a, b, x, y) / 5)); path.lineTo(a, b); for (let k = 1; k <= n; k++) to(lerp(x0, a, k / n), lerp(y0, b, k / n)); }
    else if (op === 'C') { const a = num(), b = num(), e = num(), f = num(), g = num(), h = num(), x0 = x, y0 = y; path.bezierCurveTo(a, b, e, f, g, h); for (let k = 1; k <= 16; k++) { const t = k / 16, u = 1 - t; to(u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * e + t * t * t * g, u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * f + t * t * t * h); } }
    else if (op === 'E') { const cx = num(), cy = num(), rx = num(), ry = num(), a0 = num() * Math.PI / 180, a1 = num() * Math.PI / 180; path.ellipse(cx, cy, rx, ry, 0, a0, a1, a1 < a0); const n = Math.max(4, Math.round(Math.abs(a1 - a0) / .16)); for (let k = 0; k <= n; k++) { const a = lerp(a0, a1, k / n); to(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); } }
    else break;
  }
  return { path, pts };
}
export function glyph(ch) {
  let g = glyphs.get(ch);
  if (!g) {
    const d = GLYPH[ch] || GLYPH['-'];
    const strokes = d.slice(1).map(parseStroke);
    const all = new Path2D();
    strokes.forEach(s => all.addPath(s.path));
    g = { w: d[0], strokes, all };
    glyphs.set(ch, g);
  }
  return g;
}
export function textW(s, size, sp) { let w = 0; s = String(s); for (const ch of s) w += glyph(ch).w + GAP + (sp || 0); return Math.max(0, w - (GAP - STROKE)) * size / 100; }
// Draw text. (x, y) = middle of the line for align 'c'; size = height of a capital letter.
export function text(c, s, x, y, size, o) {
  o = o || {}; s = String(s);
  const k = size / 100, w = textW(s, size, o.sp), wt = (o.wt || STROKE);
  let sx = o.align === 'l' ? x : o.align === 'r' ? x - w : x - w / 2;
  if (o.max && w > o.max) { c.save(); c.translate(x, y); c.scale(o.max / w, o.max / w); text(c, s, 0, 0, size, Object.assign({}, o, { max: 0 })); c.restore(); return; }
  c.save();
  c.translate(sx + STROKE * k / 2, y - size / 2); c.scale(k, k);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pass = (width, col, dy) => {
    c.save(); c.lineWidth = width; c.strokeStyle = col; if (dy) c.translate(0, dy);
    let i = 0;
    for (const ch of s) { const g = glyph(ch); if (o.wave) { c.save(); c.translate(0, Math.sin(o.wave * 4 + i * .7) * 7); c.stroke(g.all); c.restore(); } else c.stroke(g.all); c.translate(g.w + GAP + (o.sp || 0), 0); i++; }
    c.restore();
  };
  if (o.drop) pass(wt + (o.ow || 0) * 2, o.dropCol || 'rgba(35,20,80,.28)', o.drop);
  if (o.out) pass(wt + (o.ow || 9) * 2, o.out);
  let col = o.col || INK;
  if (o.col2) col = vgrad(c, 0, 100, o.col, o.col2);
  pass(wt, col);
  if (o.shine) { c.globalAlpha *= .5; c.save(); c.translate(-wt * .12, -wt * .16); c.lineWidth = wt * .24; c.strokeStyle = '#fff'; for (const ch of s) { const g = glyph(ch); c.stroke(g.all); c.translate(g.w + GAP + (o.sp || 0), 0); } c.restore(); }
  c.restore();
}
// Big colourful title: each letter in its own colour with a thick white edge.
// `pop`: seconds since the title appeared; its letters jump in one after the other.
export function title(c, s, x, y, size, t, cols, pop) {
  cols = cols || ['#ff5d73', '#ff9b2f', '#ffc928', '#4ecb71', '#35b4f0', '#9b6cf5'];
  const k = size / 100, w = textW(s, size, 4);
  c.save(); c.translate(x - w / 2 + STROKE * k / 2, y - size / 2); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
  for (let pass = 0; pass < 4; pass++) {
    c.save(); let i = 0, n = 0;
    for (const ch of s) {
      const g = glyph(ch), a = t === undefined ? 0 : Math.sin(t * 2.6 + i * .8) * 5;
      if (pop !== undefined && pop - i * .045 < .4) { const u = clamp((pop - i * .045) / .4, 0, 1), z = u ? 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2) : 0; if (z <= .02) { if (ch !== ' ') n++; c.translate(g.w + GAP + 4, 0); i++; continue; } c.save(); c.translate(g.w / 2, 60); c.scale(z, z); c.translate(-g.w / 2, -60 + a); } else { c.save(); c.translate(0, a); }
      if (pass === 0) { c.translate(0, 11); c.lineWidth = 50; c.strokeStyle = 'rgba(43,30,90,.35)'; }
      else if (pass === 1) { c.lineWidth = 48; c.strokeStyle = '#fff'; }
      else if (pass === 2) { c.lineWidth = 27; const q = cols[n % cols.length]; c.strokeStyle = vgrad(c, 0, 105, light(q, .18), dark(q, .12)); }
      else { c.translate(-3.5, -4.5); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.55)'; }
      c.stroke(g.all); c.restore();
      if (ch !== ' ') n++;
      c.translate(g.w + GAP + 4, 0); i++;
    }
    c.restore();
  }
  c.restore();
}
