// The level map used by the puzzle games: a winding path of numbered stops.
import { TAU, clamp, clay, ellPath, circ, dark, light, sprite, put, shade, text, title, starPath, INK } from './draw.js';
import { view, clock, go, W } from './engine.js';
import { ui, icon, fx } from './ui.js';
import { say, sfx, music } from './audio.js';
import { store, settings } from './store.js';

export const progress = id => store.get(id, { done: {} });
export function markDone(id, i) { const p = progress(id); p.done = p.done || {}; p.done[i] = 1; p.last = i; store.set(id, p); }
export const doneCount = id => Object.keys(progress(id).done || {}).length;
// A stop is open when everything up to it is done, plus two extra so nobody gets stuck.
export function openUpTo(id) { const d = progress(id).done || {}; let top = -1; for (const k in d) top = Math.max(top, +k); return top + 3; }

// cfg: id, title, n, col, song, back(c, t) draws the scenery, play(i) starts a level, home(), hello, extra (list of extra buttons), art(c, i, x, y) optional
export function levelMap(cfg) {
  const rows = Math.ceil(cfg.n / (cfg.per || 8)), per = cfg.per || 8, pos = [];
  const dx = Math.min(132, 1060 / (per - 1 || 1)), dy = Math.min(cfg.gap || 150, 460 / Math.max(1, rows - 1 || 1)), x0 = W / 2 - dx * (per - 1) / 2, y0 = 430 - dy * (rows - 1) / 2 + (cfg.dy || 0);
  for (let i = 0; i < cfg.n; i++) { const r = Math.floor(i / per), k = i % per, q = r % 2 ? per - 1 - k : k; pos.push([x0 + q * dx, y0 + r * dy + Math.sin(q * 1.25 + r) * 15]); }
  let held = -1, bump = {};
  return {
    enter() {
      music(cfg.song);
      ui.corner(cfg.home, { noSpeak: !cfg.hello });
      if (cfg.extra) for (const b of cfg.extra) ui.btn(b);
      ui.capY = () => view.y + 136;
      if (cfg.hello) say(cfg.hello);
    },
    update(dt) { for (const k in bump) bump[k] = Math.max(0, bump[k] - dt * 4); },
    draw(c) {
      cfg.back(c, clock.t);
      title(c, cfg.title, W / 2, view.y + 66, 58, clock.t);
      const open = settings.open ? cfg.n : openUpTo(cfg.id), done = progress(cfg.id).done || {};
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (const [w, col, dash] of [[30, 'rgba(255,255,255,.4)', 0], [8, 'rgba(255,255,255,.95)', 1]]) {
        c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash ? [2, 20] : []);
        c.beginPath(); pos.forEach((p, i) => { if (!i) c.moveTo(p[0], p[1]); else { const a = pos[i - 1]; if (Math.abs(a[1] - p[1]) > 60) { const s = a[0] > W / 2 ? 1 : -1; c.bezierCurveTo(a[0] + s * 74, a[1], p[0] + s * 74, p[1], p[0], p[1]); } else c.quadraticCurveTo((a[0] + p[0]) / 2, (a[1] + p[1]) / 2 - 10, p[0], p[1]); } }); c.stroke();
      }
      c.setLineDash([]);
      let next = 0; while (next < cfg.n && done[next]) next++;
      pos.forEach((p, i) => {
        const can = i < open, ok = done[i], col = ok ? '#ffb52e' : can ? cfg.col : '#a9a6c4', r = 43;
        const k = 1 + (bump[i] || 0) * .15 + (i === next ? Math.sin(clock.t * 4) * .05 : 0);
        put(c, sprite('lvl' + col, 110, 116, q => { shade(q, 0, 44, 42, 11, .4); circ(q, 0, 8, r, dark(col, .36)); clay(q, ellPath(0, 0, r, r), col, [-r, -r, r * 2, r * 2], { d: 4 }); }, 1), p[0], p[1], k);
        if (can) { if (cfg.art) cfg.art(c, i, p[0], p[1], ok); else text(c, i + 1, p[0], p[1], 34, { col: '#fff', out: dark(col, .45), ow: 8 }); } else icon(c, 'lock', p[0], p[1], 46);
        if (ok) put(c, sprite('lvstar', 50, 50, q => clay(q, starPath(0, 0, 21, 5, .55), '#ffe45c', [-21, -21, 42, 42]), 1), p[0] + 30, p[1] - 30);
      });
      if (cfg.over) cfg.over(c, clock.t, pos, next);
    },
    down(p) { held = pos.findIndex(q => Math.hypot(q[0] - p.x, q[1] - p.y) < 58); },
    up(p) {
      const i = held; held = -1; if (i < 0 || Math.hypot(pos[i][0] - p.x, pos[i][1] - p.y) > 75) return;
      const open = settings.open ? cfg.n : openUpTo(cfg.id); bump[i] = 1;
      if (i >= open) { sfx.no(); return; }
      sfx.good(); fx.stars(pos[i][0], pos[i][1], 8);
      go(() => cfg.play(i), { x: pos[i][0], y: pos[i][1], col: cfg.col, name: cfg.id });
    },
    pos
  };
}
export { clamp, TAU, light, INK };
