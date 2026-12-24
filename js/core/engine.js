// Game loop, screen fitting, touch input, tweens and timers.
// Everything is laid out on a 1200 x 800 stage that is always fully visible;
// `view` is the (larger) area that is really on screen, for backgrounds and corner buttons.
import { setPx, clamp, nextFrame } from './draw.js';

export const W = 1200, H = 800;
export const view = { x: 0, y: 0, w: W, h: H, r: W, b: H, s: 1, px: 1 };
export const clock = { t: 0, dt: 0 };

let canvas = null, c = null, quality = 2, last = 0, paused = false, manual = false;
export const layers = [];           // drawn first to last, touched last to first
export const stage = { scene: null, name: '' };
export const canvasEl = () => canvas;
export const ctx2d = () => c;

// ---------------------------------------------------------------- tweens & timers (cleared when the scene changes)
let tweens = [], timers = [];
const E = {
  lin: t => t, in: t => t * t, out: t => 1 - (1 - t) * (1 - t), io: t => (t < .5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2),
  inC: t => t * t * t, outC: t => 1 - Math.pow(1 - t, 3),
  back: t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), inBack: t => 2.7 * t * t * t - 1.7 * t * t,
  elastic: t => (t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * 2.0944) + 1),
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + .75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + .9375; } t -= 2.625 / d; return n * t * t + .984375; },
  sin: t => Math.sin(t * Math.PI)
};
export const ease = E;
export function tween(o, to, dur, ez, delay) {
  return new Promise(res => { tweens.push({ o, to, from: null, dur: Math.max(.001, dur), e: typeof ez === 'function' ? ez : E[ez || 'out'], t: -(delay || 0), res }); });
}
export function kill(o) { tweens = tweens.filter(w => w.o !== o); }
export const wait = s => new Promise(res => { timers.push({ t: s, fn: res }); });
export function after(s, fn) { const k = { t: s, fn }; timers.push(k); return { stop() { k.fn = null; } }; }
function runTweens(dt) {
  const ts = tweens, done = [];
  tweens = [];
  const keep = [];
  for (const w of ts) {
    w.t += dt;
    if (w.t < 0) { keep.push(w); continue; }
    if (!w.from) { w.from = {}; for (const k in w.to) w.from[k] = w.o[k] === undefined ? 0 : w.o[k]; }
    const u = clamp(w.t / w.dur, 0, 1), v = w.e(u);
    for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * v;
    if (u >= 1) done.push(w); else keep.push(w);
  }
  tweens = keep.concat(tweens);
  const tm = timers; timers = [];
  const later = [];
  for (const k of tm) { k.t -= dt; if (k.t <= 0) { if (k.fn) done.push({ res: k.fn }); } else later.push(k); }
  timers = later.concat(timers);
  for (const w of done) w.res();
}

// ---------------------------------------------------------------- scenes
export function setScene(s, name) {
  if (stage.scene && stage.scene.exit) stage.scene.exit();
  tweens = []; timers = [];
  ptrs.clear();
  for (const l of layers) if (l.reset) l.reset();
  stage.scene = s; stage.name = name || '';
  if (s.enter) s.enter();
}
// Iris wipe to another scene. `make` returns the new scene.
export const hooks = { scene: null, crash: null };
export const wipe = { on: false, r: 0, x: W / 2, y: H / 2, col: '#5b3fa8', dir: 0, t: 0, make: null, name: '' };
export function go(make, o) {
  if (wipe.on && wipe.dir < 0) return;
  o = o || {};
  wipe.on = true; wipe.dir = -1; wipe.t = 0; wipe.make = make; wipe.name = o.name || '';
  wipe.x = o.x === undefined ? W / 2 : o.x; wipe.y = o.y === undefined ? H / 2 : o.y; wipe.col = o.col || '#5b3fa8';
}
function runWipe(dt) {
  if (!wipe.on) return;
  wipe.t += dt / .42;
  if (wipe.dir < 0 && wipe.t >= 1) { const m = wipe.make; wipe.make = null; wipe.dir = 1; wipe.t = -.12; wipe.x = W / 2; wipe.y = H / 2; const s = hooks.scene && hooks.scene(wipe.name); setScene(s || m(), s ? 'rest' : wipe.name); }
  else if (wipe.dir > 0 && wipe.t >= 1) wipe.on = false;
}
function drawWipe() {
  if (!wipe.on) return;
  const far = Math.hypot(view.w, view.h), u = clamp(wipe.t, 0, 1);
  const r = wipe.dir < 0 ? far * Math.pow(1 - u, 1.6) : far * Math.pow(u, 1.6);
  c.beginPath(); c.rect(view.x - 2, view.y - 2, view.w + 4, view.h + 4);
  c.arc(wipe.x, wipe.y, Math.max(0, r), 0, Math.PI * 2, true);
  c.fillStyle = wipe.col; c.fill();
}

// ---------------------------------------------------------------- frame
export function tick(dt) {
  clock.t += dt; clock.dt = dt;
  runTweens(dt);
  for (const l of layers) if (l.update) l.update(dt);
  runWipe(dt);
}
export function render() {
  nextFrame();
  c.setTransform(view.px, 0, 0, view.px, -view.x * view.px, -view.y * view.px);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  for (const l of layers) if (l.draw) l.draw(c);
  drawWipe();
}
let frames = 0, bad = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (paused || manual) { last = ts; return; }
  const raw = (ts - last) / 1000; last = ts;
  if (raw <= 0) return;
  if ((++frames & 31) === 0 && (window.innerWidth !== view.cw || window.innerHeight !== view.ch)) resize();
  try { tick(raw > .3 ? 1 / 60 : Math.min(raw, 1 / 20)); render(); bad = 0; } catch (e) { if (!hooks.crash) throw e; hooks.crash(e, ++bad); }
  pace(raw);
}
// Weak tablet? Draw fewer pixels until it runs smoothly. Looks at 3 seconds at a time, so a short hiccup while something loads does not count.
const TOP = 2; let seen = 0, late = 0, total = 0, first = 0, settled = false;
export function pace(raw) {
  if (settled || raw >= .2) return quality; seen++; total += raw; if (raw > 1 / 42) late++; if (seen < 180) return quality;
  const mean = total / seen, slow = late > seen * .6, now = Math.min(window.devicePixelRatio || 1, quality); seen = late = total = 0;
  if (slow && now > 1) { if (!first) first = mean; quality = Math.max(1, now - .5); resize(); }
  else if (slow && first && mean > first * .88) { quality = TOP; settled = true; resize(); } // no gain at all: it is not the pixels (a battery saver allows only 30 pictures a second)
  return quality;
}
export function resize() {
  const cw = window.innerWidth, ch = window.innerHeight, s = Math.min(cw / W, ch / H), dpr = Math.min(window.devicePixelRatio || 1, quality);
  canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  Object.assign(view, { s, cw, ch, px: s * dpr, w: cw / s, h: ch / s, x: (W - cw / s) / 2, y: (H - ch / s) / 2 });
  view.r = view.x + view.w; view.b = view.y + view.h;
  setPx(view.px);
  for (const l of layers) if (l.resize) l.resize();
  if (stage.scene && stage.scene.resize) stage.scene.resize();
}

// ---------------------------------------------------------------- touch
const ptrs = new Map();
export const pointers = ptrs;
export const finger = { x: W / 2, y: H / 2, t: -99 }; // the last touch, so that everybody can look at it
const toStage = (cx, cy) => [view.x + cx / view.s, view.y + cy / view.s];
function send(kind, p) {
  if (wipe.on && wipe.dir < 0) return;
  if (kind === 'down') { for (let i = layers.length - 1; i >= 0; i--) if (layers[i].down && layers[i].down(p)) { p.owner = layers[i]; return; } p.owner = null; return; }
  if (p.owner && p.owner[kind]) p.owner[kind](p);
}
export function ptrDown(id, cx, cy) {
  const [x, y] = toStage(cx, cy);
  const p = { id, x, y, sx: x, sy: y, px: x, py: y, t0: clock.t, moved: 0, owner: null };
  finger.x = x; finger.y = y; finger.t = clock.t; ptrs.set(id, p); send('down', p);
}
export function ptrMove(id, cx, cy) {
  const p = ptrs.get(id); if (!p) return;
  const [x, y] = toStage(cx, cy);
  p.px = p.x; p.py = p.y; p.x = finger.x = x; p.y = finger.y = y; finger.t = clock.t; p.moved = Math.max(p.moved, Math.hypot(x - p.sx, y - p.sy));
  send('move', p);
}
export function ptrUp(id) { const p = ptrs.get(id); if (!p) return; ptrs.delete(id); send('up', p); }

let firstTouch = [];
export const onFirstTouch = fn => firstTouch.push(fn);
function touched() { for (const f of firstTouch) f(); }

export function start(el) {
  canvas = el; c = canvas.getContext('2d');
  const stop = e => { const t = e.target; if (t && t.closest && t.closest('.page')) return; if (e.cancelable) e.preventDefault(); };
  const opt = { passive: false };
  if (window.PointerEvent) {
    canvas.addEventListener('pointerdown', e => { stop(e); touched(); try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic event */ } ptrDown(e.pointerId, e.clientX, e.clientY); }, opt);
    canvas.addEventListener('pointermove', e => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (l && l.length > 1 && l.length < 12) for (const q of l) ptrMove(e.pointerId, q.clientX, q.clientY); else ptrMove(e.pointerId, e.clientX, e.clientY); }, opt);
    const up = e => { touched(); ptrUp(e.pointerId); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  } else {
    const each = (e, f) => { stop(e); touched(); for (const q of Array.from(e.changedTouches)) f(q.identifier, q.clientX, q.clientY); };
    canvas.addEventListener('touchstart', e => each(e, ptrDown), opt);
    canvas.addEventListener('touchmove', e => each(e, ptrMove), opt);
    canvas.addEventListener('touchend', e => each(e, ptrUp), opt); canvas.addEventListener('touchcancel', e => each(e, ptrUp), opt);
  }
  // Keep the browser's own gestures out of the way.
  for (const n of ['touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'contextmenu', 'dblclick', 'selectstart', 'dragstart']) document.addEventListener(n, stop, opt);
  for (const n of ['touchend', 'click', 'keydown']) document.addEventListener(n, touched, { capture: true, passive: true }); // some iPads start sound only on these
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => { setTimeout(resize, 60); setTimeout(resize, 400); });
  document.addEventListener('visibilitychange', () => { paused = document.hidden; });
  resize();
  requestAnimationFrame(t => { last = t; frame(t); });
}

// ---------------------------------------------------------------- test driving (used by the automated play-tests)
export const drive = {
  manual(on) { manual = on; },
  async run(sec, dt) { dt = dt || 1 / 60; for (let t = 0; t < sec; t += dt) { tick(dt); await 0; await 0; await 0; } render(); },
  css(x, y) { return [(x - view.x) * view.s, (y - view.y) * view.s]; },
  async tap(x, y, hold) { const p = drive.css(x, y); ptrDown(901, p[0], p[1]); await drive.run(hold || .05); ptrUp(901); await drive.run(.03); },
  async drag(x0, y0, x1, y1, o) { o = o || {}; const n = o.n || 14; let p = drive.css(x0, y0); ptrDown(902, p[0], p[1]); await drive.run(.03); for (let i = 1; i <= n; i++) { p = drive.css(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); ptrMove(902, p[0], p[1]); await drive.run(.016); } if (o.hold) await drive.run(o.hold); if (!o.keep) ptrUp(902); await drive.run(.03); },
  async shot(name, scale) { render(); const k = scale || 1, w = Math.round(view.cw * k), h = Math.round(view.ch * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const q = cv.getContext('2d'); const under = document.getElementById('gl'); if (under && under.width) q.drawImage(under, 0, 0, w, h); q.drawImage(canvas, 0, 0, w, h); const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85)); await fetch('/__save?name=' + name + '.jpg', { method: 'POST', body: b }); return name + ' ' + w + 'x' + h; }
};
