// The level map used by the puzzle games: a winding path of numbered stops.
import { TAU, clamp, lerp, clay, ellPath, circ, dark, light, sprite, put, shade, glow, text, title, starPath, INK } from './draw.js';
import { view, clock, go, W, tween, wait } from './engine.js';
import { ui, icon, fx } from './ui.js';
import { say, sfx, music, speaking, mouth } from './audio.js';
import { bloom } from './scenery.js';
import { crown, twinkle } from './gear.js';
import { store, settings } from './store.js';

export const progress = id => store.get(id, { done: {} });
export function markDone(id, i) { const p = progress(id); p.done = p.done || {}; p.done[i] = 1; p.last = i; store.set(id, p); }
export const doneCount = id => Object.keys(progress(id).done || {}).length;
// A stop is open when everything up to it is done, plus two extra so nobody gets stuck.
export function openUpTo(id) { const d = progress(id).done || {}; let top = -1; for (const k in d) top = Math.max(top, +k); return top + 3; }

// Where the hero of every map stood when the child last saw it.
const stood = {};
const PETAL = ['#ff83bd', '#ffffff', '#ffe45c', '#c78bff', '#ff9b6b', '#7fd8ff'];

// cfg: id, title, n, col, song, back(c, t) draws the scenery, play(i) starts a level, home(), hello, extra (list of extra buttons), art(c, i, x, y) optional,
//      hero(c, x, y, k, o): draws the hero standing at x, y; k = 1 is about 90 high; o has t, mood, pose, sq, flip. The hero waits on the next level and hops along the path.
export function levelMap(cfg) {
  const rows = Math.ceil(cfg.n / (cfg.per || 8)), per = cfg.per || 8, pos = [];
  const dx = Math.min(132, 1060 / (per - 1 || 1)), dy = Math.min(cfg.gap || 150, 460 / Math.max(1, rows - 1 || 1)), x0 = W / 2 - dx * (per - 1) / 2, y0 = 430 - dy * (rows - 1) / 2 + (cfg.dy || 0);
  for (let i = 0; i < cfg.n; i++) { const r = Math.floor(i / per), k = i % per, q = r % 2 ? per - 1 - k : k; pos.push([x0 + q * dx, y0 + r * dy + Math.sin(q * 1.25 + r) * 15]); }
  // the middle of every piece of the path, for the flowers
  const turn = i => Math.abs(pos[i - 1][1] - pos[i][1]) > 60, mid = pos.map((p, i) => { if (!i) return p; const a = pos[i - 1], x = (a[0] + p[0]) / 2, y = (a[1] + p[1]) / 2; return turn(i) ? [x + (a[0] > W / 2 ? 55 : -55), y] : [x, y - 5]; });
  const line = (c, a, b) => { c.beginPath(); c.moveTo(pos[a][0], pos[a][1]); for (let i = a + 1; i <= b; i++) { const q = pos[i - 1], p = pos[i]; if (turn(i)) { const s = q[0] > W / 2 ? 1 : -1; c.bezierCurveTo(q[0] + s * 74, q[1], p[0] + s * 74, p[1], p[0], p[1]); } else c.quadraticCurveTo((q[0] + p[0]) / 2, (q[1] + p[1]) / 2 - 10, p[0], p[1]); } c.stroke(); };
  const todo = () => { const d = progress(cfg.id).done || {}; let n = 0; while (n < cfg.n && d[n]) n++; return n; };
  const goal = Math.min(cfg.n - 1, todo()), was = stood[cfg.id], fresh = was === undefined || was > goal, A = { i: fresh ? goal : Math.max(was, goal - 4), u: 0, h: 0, sq: 0, on: !fresh, idle: 0 }; stood[cfg.id] = goal;
  let held = -1, bump = {}, alive = true;
  async function arrive() { // he drops in from the sky, or hops on from where he was
    await wait(.35); if (!alive) return;
    if (!A.on) { A.on = true; A.h = 520; sfx.fall(); await tween(A, { h: 0 }, .55, 'in'); if (!alive) return; land(); return; }
    await wait(.35); while (alive && A.i < goal) { sfx.jump(); await tween(A, { u: 1 }, .42, 'io'); if (!alive) return; A.i++; A.u = 0; land(A.i < goal); await wait(.1); }
  }
  function land(soft) { const p = pos[A.i]; A.sq = .32; tween(A, { sq: 0 }, .5, 'elastic'); sfx.land(); bump[A.i] = 1; if (!soft) { fx.stars(p[0], p[1] - 40, 12); fx.ring(p[0], p[1], '#fff', 90, .6); sfx.sparkle(); A.joy = 1.6; } }
  function hop(k) { if (A.h || A.u) return; A.joy = 1.4; sfx.jump(); tween(A, { h: k || 40 }, .2, 'out').then(() => tween(A, { h: 0 }, .22, 'in')).then(() => { A.h = 0; A.sq = .25; tween(A, { sq: 0 }, .5, 'elastic'); }); }
  const where = () => { const p = pos[A.i]; if (!A.u) return [p[0], p[1] - 20 - A.h]; const q = pos[A.i + 1]; return [lerp(p[0], q[0], A.u), lerp(p[1], q[1], A.u) - 20 - Math.sin(A.u * Math.PI) * 62]; };
  return {
    enter() {
      music(cfg.song);
      ui.corner(cfg.home, { noSpeak: !cfg.hello });
      if (cfg.extra) for (const b of cfg.extra) ui.btn(b);
      ui.capY = () => view.y + 136;
      if (cfg.hello) say(cfg.hello);
      if (cfg.hero) arrive();
    },
    exit() { alive = false; },
    update(dt) { for (const k in bump) bump[k] = Math.max(0, bump[k] - dt * 4); A.joy = Math.max(0, (A.joy || 0) - dt); if (!A.h && !A.u && A.on) { A.idle += dt; if (A.idle > 6.5) { A.idle = 0; hop(26); } } },
    draw(c) {
      const t = clock.t; cfg.back(c, t);
      const open = settings.open ? cfg.n : openUpTo(cfg.id), done = progress(cfg.id).done || {}, next = todo(), far = cfg.hero ? Math.min(A.i, next) : Math.min(next, cfg.n - 1);
      if (next >= cfg.n) crown(c, W / 2, view.y + 20, 46, t); title(c, cfg.title, W / 2, view.y + 66, 58, t);
      // the path: white dots ahead, golden and full of flowers where the child has been
      c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 30; c.strokeStyle = 'rgba(255,255,255,.4)'; line(c, 0, cfg.n - 1); c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.95)'; c.setLineDash([2, 20]); line(c, 0, cfg.n - 1); c.setLineDash([]);
      if (far > 0) { c.lineWidth = 26; c.strokeStyle = '#ffb92e'; line(c, 0, far); c.lineWidth = 17; c.strokeStyle = '#ffdb5c'; line(c, 0, far); c.lineWidth = 6; c.strokeStyle = '#fff8d6'; c.setLineDash([1, 19]); c.lineDashOffset = -t * 16; line(c, 0, far); c.setLineDash([]); c.lineDashOffset = 0; for (let i = 1; i <= far; i++) { const [x, y] = mid[i]; bloom(c, x + (i % 2 ? 5 : -4), y + (i % 2 ? 17 : -10), .58 + Math.sin(t * 2.2 + i) * .04, PETAL[i % 6]); if (i % 3 === 0) twinkle(c, x + 14, y - 14, 12, t * 1.6 + i, '#fff'); } }
      pos.forEach((p, i) => {
        const can = i < open, ok = done[i], col = ok ? '#ffb52e' : can ? cfg.col : '#a9a6c4', r = 43;
        const k = 1 + (bump[i] || 0) * .15 + (i === next ? Math.sin(t * 4) * .05 : 0);
        if (i === next) { glow(c, p[0], p[1], 92 + Math.sin(t * 4) * 8, '#fff6c0', .9); c.strokeStyle = 'rgba(255,255,255,' + (.8 - (t * .9 % 1) * .8) + ')'; c.lineWidth = 6; c.beginPath(); c.arc(p[0], p[1] + 3, 46 + (t * .9 % 1) * 30, 0, TAU); c.stroke(); }
        put(c, sprite('lvl' + col, 110, 116, q => { shade(q, 0, 44, 42, 11, .4); circ(q, 0, 8, r, dark(col, .36)); clay(q, ellPath(0, 0, r, r), col, [-r, -r, r * 2, r * 2], { d: 4 }); }, 1), p[0], p[1], k);
        if (can) { if (cfg.art) cfg.art(c, i, p[0], p[1], ok); else text(c, i + 1, p[0], p[1] + (cfg.hero && i === A.i && !A.u ? 9 : 0), 34, { col: '#fff', out: dark(col, .45), ow: 8 }); } else icon(c, 'lock', p[0], p[1], 46);
        if (ok) put(c, sprite('lvstar', 50, 50, q => clay(q, starPath(0, 0, 21, 5, .55), '#ffe45c', [-21, -21, 42, 42]), 1), p[0] + 30, p[1] - 30, 1 + Math.max(0, Math.sin(t * 1.7 + i * 1.9) - .85) * 1.4);
      });
      if (cfg.over) cfg.over(c, t, pos, next);
      if (cfg.hero && A.on) { const [x, y] = where(), air = A.u || A.h > 4, talk = speaking() ? mouth() : 0; if (A.u) shade(c, x, y + 20 + Math.sin(A.u * Math.PI) * 62, 24, 7, .3); cfg.hero(c, x, y, cfg.big || 1, { t, talk, sq: A.sq, mood: A.joy > 0 ? 'star' : 'happy', pose: air || A.joy > 0 ? 'cheer' : speaking() || t % 7 < 2 ? 'wave' : 'stand', air, flip: A.u && pos[A.i + 1][0] < pos[A.i][0] ? -1 : 1, noShadow: air }); }
    },
    down(p) { held = pos.findIndex(q => Math.hypot(q[0] - p.x, q[1] - p.y) < 58); if (cfg.hero && A.on && !A.u) { const [x, y] = where(); if (Math.abs(p.x - x) < 40 && p.y > y - 95 && p.y < y + 30 && !(held >= 0 && held !== A.i && p.y < y - 60)) { held = A.i; hop(); } } },
    up(p) {
      const i = held; held = -1; if (i < 0 || (Math.hypot(pos[i][0] - p.x, pos[i][1] - p.y) > 75 && !(i === A.i && Math.hypot(pos[i][0] - p.x, pos[i][1] - 60 - p.y) < 80))) return;
      const open = settings.open ? cfg.n : openUpTo(cfg.id); bump[i] = 1;
      if (i >= open) { sfx.no(); return; }
      sfx.good(); fx.stars(pos[i][0], pos[i][1], 8);
      go(() => cfg.play(i), { x: pos[i][0], y: pos[i][1], col: cfg.col, name: cfg.id });
    },
    pos
  };
}
export { clamp, TAU, light, INK };
