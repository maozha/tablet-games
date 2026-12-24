// Beep's Garden - first coding.
// Line up command blocks, press Go, watch what happens, fix it. Steps -> watering -> loops -> keys and portals -> finding the mistake.
import { TAU, INK, clamp, lerp, rnd, pick, clay, pen, sprite, put, shade, glow, circ, oval, light, dark, text, rr, rrPath, alpha } from '../core/draw.js';
import { W, H, view, clock, tween, wait, after, go, kill } from '../core/engine.js';
import { ui, fx, icon } from '../core/ui.js';
import { critter } from '../core/critters.js';
import { prop } from '../core/props.js';
import { sfx, say, music, mouth, speaking } from '../core/audio.js';
import { sky, clouds, backdrop, hill, tree, bush, meadow, sunFace, stars } from '../core/scenery.js';
import { levelMap, markDone } from '../core/levels.js';
import { beep } from '../core/cast.js';
import { gearOf } from '../core/gear.js';

export const ID = 'robot';
// Map: S start, G home, o grass, # rock, s seed bed, * star, k key, g gate, 1 magic tunnel.
// Program: "_" empty block, letters are ready-made blocks, "3( _ _ )" is a repeat box, "?2(" lets the child change the number.
export const LEVELS = [
  { map: ['SoG'], p: '_ _', c: 'RL', tip: 'Tap an arrow to tell Beep where to go. Then press Go!' },
  { map: ['So.', '.oo', '..G'], p: '_ _ _ _', c: 'RD', tip: 'Beep does your steps one by one. Take Beep home!' },
  { map: ['Soo', '##o', 'Goo'], p: '_ _ _ _ _ _', c: 'RDL', tip: 'Rocks are in the way. Go around!' },
  { map: ['*oo', 'o#o', 'SoG'], p: '_ _ _ _ _ _', c: 'URDL', tip: 'Get the star first, then go home.' },
  { map: ['S#*o', 'oooo', 'o#o#', 'oooG'], p: '_ _ _ _ _ _ _ _', c: 'URDL', tip: 'Plan the whole trip in your head!' },
  { map: ['oo*oo', 'oS#Go', 'oo*oo'], p: '_ _ _ _ _ _ _ _', c: 'URDL', tip: 'Two stars! Which one will you get first?' },
  { map: ['Sos'], p: '_ _ _', c: 'RLW', tip: 'The seed is thirsty. Walk to it, then use the water drop.' },
  { map: ['So.', '.s.', '.oG'], p: '_ _ _ _ _', c: 'RDW', tip: 'Water the seed on the way home.' },
  { map: ['sos', 'oSo'], p: '_ _ _ _ _ _', c: 'URLW', tip: 'Two thirsty seeds. Give both of them water.' },
  { map: ['S#sG', 'oooo', 's#..'], p: '_ _ _ _ _ _ _ _ _', c: 'URDLW', tip: 'Which seed will you water first?' },
  { map: ['os#.', 'So.G', '.oso'], p: '_ _ _ _ _ _ _ _ _', c: 'URDLW', tip: 'Water both flowers and go home.' },
  { map: ['oso', 'S#o', 'osG'], p: '_ _ _ _ _ _ _ _ _', c: 'URDLW', tip: 'Go all the way around the rock.' },
  { map: ['SooooG'], p: '5( _ )', c: 'RLUD', tip: 'A magic loop box! It does the same thing again and again.' },
  { map: ['So..', '.oo.', '..oo', '...G'], p: '3( _ _ )', c: 'RLUD', tip: 'Find the pattern in the stairs. The loop does it three times.' },
  { map: ['Sssss'], p: '4( _ _ )', c: 'RLW', tip: 'Four seeds, and only two blocks!' },
  { map: ['.*.*.', 'SoooG'], p: '2( _ _ _ _ )', c: 'RLUD', tip: 'Up to a star and down again. What repeats?' },
  { map: ['Ss..', '.os.', '..os', '...G'], p: '3( _ _ _ )', c: 'RDW', tip: 'Three steps in the loop. Water every seed!' },
  { map: ['Soooo', '....s', '....s', '....s'], p: '4( _ ) 3( _ _ )', c: 'RLDW', tip: 'Two loops! First one, then the other.' },
  { map: ['k.oG', 'oSgo'], p: '_ _ _ _ _ _ _', c: 'URDL', tip: 'The gate is locked. Beep needs the key first.' },
  { map: ['So1.*', '#..1o', '..Goo'], p: '_ _ _ _ _ _ _ _', c: 'URDL', tip: 'Hop into the magic tunnel. Where will Beep pop out?' },
  { map: ['*k#G', 'oSgo'], p: '_ _ _ _ _ _ _', c: 'URDL', tip: 'Key, star, gate, home. What comes first?' },
  { map: ['Ss1.G', '..#1s'], p: '_ _ _ _ _ _', c: 'URDLW', tip: 'Water both seeds. One is on the other side!' },
  { map: ['Soook', '.Ggoo'], p: '4( _ ) _ 3( _ )', c: 'RDLU', tip: 'Loops and a key. You can do it!' },
  { map: ['S*#oG', 'oogo*', 'k#ooo'], p: '_ _ _ _ _ _ _ _ _ _', c: 'URDL', tip: 'This one is a big adventure. Think step by step.' },
  { map: ['So.', '.oo', '..G'], p: 'R R R D', c: 'URDL', fix: 1, tip: 'Uh oh! One block is wrong. Press Go and see. Then fix it!' },
  { map: ['So.', '.s.', '.oG'], p: 'R D D W R', c: 'URDLW', fix: 1, tip: 'Beep forgot to water the seed in time. Can you fix it?' },
  { map: ['So..', '.oo.', '..oo', '...G'], p: '?2( R D )', c: 'RDLU', fix: 1, tip: 'The loop number is wrong. Tap the number to change it.' },
  { map: ['sos', 'oSo'], p: 'L U W R W R', c: 'URDLW', fix: 1, tip: 'The blocks are mixed up. Find the mistake!' },
  { map: ['k.oG', 'oSgo'], p: 'L D D R R R U', c: 'URDL', fix: 1, tip: 'Beep misses the key. Which block is wrong?' },
  { map: ['Soooo', '....s', '....s', '....s'], p: '4( R ) ?2( D W )', c: 'RLDW', fix: 1, tip: 'One flower stays thirsty. Fix the loop!' }
];

// ---------------------------------------------------------------- rules
const DIR = { R: [1, 0, 'right'], L: [-1, 0, 'left'], U: [0, -1, 'up'], D: [0, 1, 'down'] };
export function parseMap(map) {
  const M = { w: Math.max(...map.map(r => r.length)), h: map.length, at: {}, stars: [], seeds: [], holes: [], goal: null, start: null };
  map.forEach((row, y) => Array.from(row).forEach((ch, x) => { if (ch === '.') return; const k = x + ',' + y; M.at[k] = ch; if (ch === 'S') M.start = [x, y]; if (ch === 'G') M.goal = k; if (ch === '*') M.stars.push(k); if (ch === 's') M.seeds.push(k); if (ch === '1') M.holes.push(k); }));
  return M;
}
export function parseProg(p) {
  const segs = []; let cur = null;
  for (const tk of p.split(' ')) { const m = tk.match(/^(\??)(\d)\($/); if (m) { cur = { n: +m[2], edit: !!m[1], slots: [], loop: true }; segs.push(cur); } else if (tk === ')') cur = null; else { const v = tk === '_' ? '' : tk; if (cur) cur.slots.push(v); else { let s = segs[segs.length - 1]; if (!s || s.loop) { s = { n: 1, slots: [], loop: false }; segs.push(s); } s.slots.push(v); } } }
  return segs;
}
export const newState = M => ({ x: M.start[0], y: M.start[1], got: {}, wet: {}, key: false });
// Do one command. Returns what happened: 'step', 'bonk', 'locked', 'edge', 'water', 'dry', 'hole'.
export function act(M, s, cmd) {
  const here = s.x + ',' + s.y;
  if (cmd === 'W') { if (M.at[here] === 's' && !s.wet[here]) { s.wet[here] = 1; return 'water'; } return 'dry'; }
  const d = DIR[cmd], k = (s.x + d[0]) + ',' + (s.y + d[1]), ch = M.at[k];
  if (!ch) return 'edge'; if (ch === '#') return 'bonk'; if (ch === 'g' && !s.key) return 'locked';
  s.x += d[0]; s.y += d[1];
  if (ch === '*') s.got[k] = 1; if (ch === 'k') s.key = true;
  if (ch === '1') { const o = M.holes.find(q => q !== k); if (o) { const [a, b] = o.split(',').map(Number); s.x = a; s.y = b; return 'hole'; } }
  return 'step';
}
export const won = (M, s) => M.stars.every(k => s.got[k]) && M.seeds.every(k => s.wet[k]) && (!M.goal || M.goal === s.x + ',' + s.y);
export function expand(segs) { const out = []; let id = 0; segs.forEach((g, gi) => { for (let r = 0; r < g.n; r++) g.slots.forEach((cmd, i) => { if (cmd) out.push({ cmd, id: id + i, seg: gi, rep: r }); }); id += g.slots.length; }); return out; }
export function attempt(M, segs) { const s = newState(M); for (const e of expand(segs)) { const r = act(M, s, e.cmd); if (r === 'edge' || r === 'bonk' || r === 'locked') return false; if (won(M, s)) return true; } return won(M, s); }
// Search for a program that works (used for hints and by the play-tests).
export function solve(L) {
  const M = parseMap(L.map), segs = parseProg(L.p), all = []; segs.forEach((g, gi) => g.slots.forEach((v, i) => all.push([gi, i])));
  const cmds = Array.from(L.c), counts = segs.map(g => (g.edit ? [1, 2, 3, 4, 5] : [g.n]));
  const tryCounts = (i) => {
    if (i === segs.length) {
      const flat = segs.every(g => !g.loop);
      if (flat) { // plain list: breadth-first over states, much faster
        const key = s => s.x + ',' + s.y + '|' + Object.keys(s.got).sort().join() + '|' + Object.keys(s.wet).sort().join() + '|' + s.key, seen = new Set(); let edge = [{ s: newState(M), path: [] }];
        while (edge.length) { const nx = []; for (const e of edge) for (const cmd of cmds) { const s = { x: e.s.x, y: e.s.y, got: Object.assign({}, e.s.got), wet: Object.assign({}, e.s.wet), key: e.s.key }, r = act(M, s, cmd); if (r === 'edge' || r === 'bonk' || r === 'locked' || r === 'dry') continue; const path = e.path.concat(cmd); if (won(M, s)) return path; const q = key(s); if (seen.has(q) || path.length >= all.length) continue; seen.add(q); nx.push({ s, path }); } edge = nx; }
        return null;
      }
      const cur = segs.map(g => ({ n: g.n, slots: g.slots.map(() => cmds[0]), loop: g.loop })), total = Math.pow(cmds.length, all.length);
      for (let v = 0; v < total; v++) { let q = v; for (const [a, b] of all) { cur[a].slots[b] = cmds[q % cmds.length]; q = Math.floor(q / cmds.length); } if (attempt(M, cur)) return all.map(([a, b]) => cur[a].slots[b]); }
      return null;
    }
    for (const n of counts[i]) { const old = segs[i].n; segs[i].n = n; const r = tryCounts(i + 1); if (r) { r.counts = r.counts || segs.map(g => g.n); segs[i].n = old; return r; } segs[i].n = old; }
    return null;
  };
  return tryCounts(0);
}

// ---------------------------------------------------------------- pictures
const TW = 98, TH = 82, CCOL = { R: '#ff9b38', L: '#46a6f5', U: '#5fce62', D: '#ff7fb0', W: '#26b9d6' }, CICON = { R: 'right', L: 'left', U: 'up', D: 'down' };
function garden(c, t, mood) {
  backdrop(c, 'garden' + (mood || ''), q => {
    if (mood === 'night') { sky(q, '#2a1f66', '#5b3fa8', '#b06fd0'); stars(q, 1, 60, 380, 5); hill(q, 480, 26, 210, '#5a4fb0', 1); hill(q, 590, 22, 160, '#4a3f98', 3); return; }
    sky(q, '#6fd0ff', '#c4f0ff', '#f2fdf0'); hill(q, 330, 30, 230, '#a9e2a0', 1.2); hill(q, 400, 26, 170, '#8ad884', 2.4);
    for (const [x, y, s, k] of [[60, 372, .72, 0], [150, 392, .5, 1], [1140, 366, .74, 0], [1050, 392, .52, 1], [-60, 400, .8, 1], [1260, 402, .8, 1]]) tree(q, x, y, s, k, '#62c667');
    hill(q, 470, 18, 200, '#74cf70', .4); meadow(q, 11, 64, x => 478 + Math.sin(x / 200 + .4) * 18, ['#ff8fbe', '#ffffff', '#ffd23b', '#b79bff']);
  });
  if (mood !== 'night') { sunFace(c, view.r - 170, view.y + 104, 40, t); clouds(c, t, 4, 40, 170, .9, 7); }
}
function tile(kind) {
  return sprite('gt-' + kind, 118, 130, c => {
    const w = TW - 5, h = TH - 5, P = pen(c); c.translate(0, -10);
    const col = kind === 'a' ? '#8fe07a' : kind === 'b' ? '#7fd66c' : kind === 'soil' ? '#8fe07a' : '#8fe07a';
    rr(c, -w / 2, -h / 2 + 22, w, h, 17, '#a9703f'); rr(c, -w / 2, -h / 2 + 14, w, h, 17, '#c58a52'); P.fr(-w / 2 + 14, h / 2 + 12, 9, 5, 2, '#8f5c33').fr(w / 2 - 30, h / 2 + 10, 12, 5, 2, '#8f5c33');
    P.r(-w / 2, -h / 2, w, h, 17, col, { d: 4 });
    if (kind === 'soil') P.e(0, 2, 34, 25, '#9a6540', { k: .7 }).fe(-10, -4, 5, 3, '#7a4c2d').fe(12, 6, 5, 3, '#7a4c2d').fe(0, 14, 4, 2, '#7a4c2d');
    else { c.strokeStyle = 'rgba(50,140,70,.35)'; c.lineWidth = 3; c.lineCap = 'round'; for (const [x, y] of [[-26, 14], [20, -16], [28, 20]]) { c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x, y); c.lineTo(x + 4, y - 7); c.stroke(); } }
  }, 1);
}
function block(c, cmd, x, y, size, o) {
  o = o || {}; const col = CCOL[cmd] || o.col || '#b49cf5', k = size / 80;
  c.save(); c.translate(x, y); c.scale(k * (o.sc || 1), k * (o.sc || 1)); if (o.rot) c.rotate(o.rot);
  put(c, sprite('blk' + col, 100, 106, q => { rr(q, -40, -34, 80, 80, 20, dark(col, .36)); clay(q, rrPath(-40, -40, 80, 78, 20), col, [-40, -40, 80, 78], { d: 4 }); }, k), 0, 0);
  if (CICON[cmd]) icon(c, CICON[cmd], 0, -1, 62); else if (cmd === 'W') prop(c, 'drop', 0, -2, 54); else if (o.icon) icon(c, o.icon, 0, -1, 58); else if (o.art) o.art(c);
  c.restore();
}
function slotBox(c, x, y, size) { rr(c, x - size / 2, y - size / 2, size, size, size * .25, 'rgba(70,45,130,.16)'); c.strokeStyle = 'rgba(70,45,130,.28)'; c.lineWidth = 3; c.setLineDash([8, 9]); c.stroke(rrPath(x - size / 2 + 2, y - size / 2 + 2, size - 4, size - 4, size * .24)); c.setLineDash([]); }
const tray = c => { const w = Math.min(view.w - 24, 1290); put(c, sprite('tray' + Math.round(w), w + 20, 330, q => { rr(q, -w / 2, -106, w, 300, 40, 'rgba(60,35,120,.25)'); clay(q, rrPath(-w / 2, -118, w, 300, 40), '#fff3dc', [-w / 2, -118, w, 300], { d: 5, k: .7 }); }, 1), W / 2, view.b - 96); };

// ---------------------------------------------------------------- one level
function level(home, idx) {
  const L = LEVELS[idx], M = parseMap(L.map), segs = parseProg(L.p), cmds = Array.from(L.c);
  const z = Math.min(1.42, 1020 / (M.w * TW), 370 / (M.h * TH)), ox = W / 2 - (M.w - 1) / 2 * TW * z, oy = 322 - (M.h - 1) / 2 * TH * z;
  const XY = (x, y) => [ox + x * TW * z, oy + y * TH * z];
  const slots = []; segs.forEach((g, gi) => g.slots.forEach((v, i) => slots.push({ g, gi, i, get cmd() { return g.slots[i]; }, set cmd(q) { g.slots[i] = q; }, sc: v ? 1 : 1, bad: 0, x: 0, y: 0 })));
  const bot = { x: 0, y: 0, dir: 'down', mood: 'happy', h: 0, sq: 0, spin: 0, arms: undefined, sc: 1 };
  let st = newState(M), running = false, cur = -1, rep = 0, drag = null, done = false, hintAt = -1, hintCmd = '', sol = null, fails = 0, ranOnce = false, pops = {}, goBtn, key = 0, gate = 0;
  [bot.x, bot.y] = XY(st.x, st.y);
  const flowers = {}, intro = { u: 0 };
  // layout of the program strip
  const yS = () => view.b - 162, yP = () => view.b - 62, size = Math.min(76, 860 / (slots.length + segs.filter(g => g.loop).length * .9));
  function layout() {
    let w = 0; segs.forEach(g => { w += g.slots.length * (size + 9) + (g.loop ? size * .95 : 0) + 10; }); let x = W / 2 - w / 2 + 5; let k = 0;
    segs.forEach(g => { g.x0 = x; if (g.loop) x += size * .8; g.slots.forEach(() => { slots[k].x = x + size / 2; slots[k].y = yS(); x += size + 9; k++; }); if (g.loop) x += size * .15; g.x1 = x; x += 10; });
  }
  layout();
  const pal = cmds.map((cmd, i) => ({ cmd, x: () => W / 2 + (i - (cmds.length - 1) / 2) * 104, sc: 1 }));
  function tips() { say(L.tip); if (idx === 0) ui.point([() => [pal[0].x(), yP()]], 'tap', 1.4); }
  function put1(cmd, at) {
    if (running || done) return;
    let s = at; if (!s) s = slots.find(q => !q.cmd);
    if (!s) { sfx.no(); slots.forEach(q => { q.sc = 1.12; tween(q, { sc: 1 }, .3); }); return; }
    s.cmd = cmd; s.bad = 0; s.sc = .4; tween(s, { sc: 1 }, .3, 'back'); sfx.snap(); if (hintAt === slots.indexOf(s)) hintAt = -1;
    if (idx === 0) { if (slots.every(q => q.cmd)) ui.point([() => [goBtn.x(), goBtn.y()]], 'tap', .3); }
    if (slots.every(q => q.cmd)) goBtn.pulse = true;
  }
  async function reset(soft) {
    st = newState(M); cur = -1; const [x, y] = XY(st.x, st.y);
    if (soft) { bot.mood = 'think'; await wait(.25); sfx.rise(); await tween(bot, { h: 60, sc: .2 }, .22, 'in'); bot.x = x; bot.y = y; await tween(bot, { h: 0, sc: 1 }, .3, 'back'); }
    bot.dir = 'down'; bot.mood = 'happy'; bot.arms = undefined; for (const k in flowers) delete flowers[k]; pops = {}; key = 0; gate = 0;
  }
  async function run() {
    if (running || done) { return; }
    const list = expand(segs); if (!list.length) { sfx.no(); say('Put some blocks in first!'); return; }
    running = true; ranOnce = true; goBtn.pulse = false; ui.unpoint(); hintAt = -1; slots.forEach(s => { s.bad = 0; });
    sfx.robot(); bot.mood = 'joy'; bot.sq = .2; tween(bot, { sq: 0 }, .4, 'elastic'); await wait(.45); bot.mood = 'happy';
    for (const e of list) {
      cur = e.id; rep = e.rep; slots[cur].sc = 1.15; tween(slots[cur], { sc: 1 }, .3); sfx.tick();
      const r = act(M, st, e.cmd), d = DIR[e.cmd];
      if (d) bot.dir = d[2];
      if (r === 'step' || r === 'hole') {
        const k0 = (Math.round((bot.x - ox) / TW / z) + (d ? d[0] : 0)), k1 = (Math.round((bot.y - oy) / TH / z) + (d ? d[1] : 0)), [x, y] = XY(k0, k1), id = k0 + ',' + k1;
        if (M.at[id] === 'g' && !gate) { sfx.click(); tween({}, {}, .01); gate = .01; const o = { v: 0 }; tween(o, { v: 1 }, .3).then(() => { gate = 1; }); const tk = () => { gate = Math.max(gate, o.v); }; after(.1, tk); after(.2, tk); await wait(.28); }
        sfx.jump(); bot.sq = -.1; tween(bot, { x, y }, .34, 'io'); tween(bot, { h: 34 }, .17, 'out').then(() => tween(bot, { h: 0 }, .17, 'in')); await wait(.35);
        bot.sq = .2; tween(bot, { sq: 0 }, .3, 'elastic'); sfx.land(); fx.puff(x, y + 4, 3, '#ffffff');
        if (M.at[id] === '*' && !pops[id]) { pops[id] = 1; sfx.good(); fx.stars(x, y - 40, 12); bot.mood = 'joy'; }
        if (M.at[id] === 'k' && !key) { key = 1; sfx.ding(); fx.stars(x, y - 40, 8); bot.mood = 'joy'; }
        if (r === 'hole') { sfx.fall(); tween(bot, { spin: TAU }, .4, 'lin'); await tween(bot, { sc: .05 }, .4, 'in'); [bot.x, bot.y] = XY(st.x, st.y); sfx.rise(); bot.spin = 0; await tween(bot, { sc: 1 }, .4, 'back'); }
        await wait(.1); bot.mood = 'happy';
      } else if (r === 'water') {
        const id = st.x + ',' + st.y; bot.arms = 1.5; sfx.splash(); for (let i = 0; i < 9; i++) fx.add({ x: bot.x + rnd(-30, 30), y: bot.y - 80 * z, vx: rnd(-30, 30), vy: rnd(-60, 30), g: 700, life: .5, size: rnd(5, 9), col: pick(['#7fd0ff', '#4db8ff', '#c8efff']) });
        await wait(.35); flowers[id] = flowers[id] || { u: 0, col: pick(['flower', 'tulip', 'sunflower']) }; tween(flowers[id], { u: 1 }, .7, 'back'); sfx.grow(); await wait(.45); bot.arms = undefined;
      } else if (r === 'dry') { bot.arms = 1.5; sfx.drip(); fx.splash(bot.x, bot.y - 10, 6); bot.mood = 'think'; await wait(.45); bot.arms = undefined; bot.mood = 'happy'; } else {
        const [x, y] = [bot.x, bot.y]; bot.mood = 'dizzy'; slots[cur].bad = 1;
        tween(bot, { x: x + d[0] * 30 * z, y: y + d[1] * 24 * z }, .12, 'in'); await wait(.12); if (r === 'edge') sfx.oh(); else sfx.bonk(); fx.burst(bot.x + d[0] * 24, bot.y - 50, { n: 6, kind: 'star', size: 12, cols: ['#ffe45c'], speed: 160 }); fx.shake(4);
        await tween(bot, { x, y }, .3, 'bounce');
        fails++; await say(r === 'locked' ? 'The gate is locked! Get the key first.' : r === 'edge' ? 'Whoa! No garden there. Change the red block.' : 'Bonk! Something is in the way. Change the red block.');
        await reset(true); running = false; if (fails > 1) offerHint(); return;
      }
      if (won(M, st)) return win();
    }
    cur = -1; bot.mood = 'think'; await wait(.2); sfx.no(); fails++;
    const dry = M.seeds.filter(k => !st.wet[k]).length, sky1 = M.stars.filter(k => !st.got[k]).length;
    await say(dry ? 'Almost! A seed is still thirsty.' : sky1 ? 'Almost! There is still a star to get.' : 'Good try! Beep is not home yet. What is missing?');
    await reset(true); running = false; if (fails > 1) offerHint();
  }
  function offerHint() { const b = hintBtn; if (b) b.pulse = true; }
  function hint() {
    if (running || done) return; hintBtn.pulse = false;
    sol = sol || solve(L); if (!sol) return;
    const n = segs.findIndex((g, i) => sol.counts && g.n !== sol.counts[i]);
    if (n >= 0) { say('Tap the loop number.'); const g = segs[n]; ui.point([() => [g.x0 + size * .4, yS() - size * .1]], 'tap'); after(3, () => ui.unpoint()); return; }
    const i = slots.findIndex((s, k) => s.cmd !== (sol[k] || ''));
    if (i < 0) { say('Looks good! Press Go!'); goBtn.pulse = true; return; }
    hintAt = i; hintCmd = sol[i] || ''; if (!hintCmd) { say('You do not need this block. Tap it away.'); } else say('Try this block here.');
    const pi = cmds.indexOf(hintCmd); if (pi >= 0) { ui.point([() => [pal[pi].x(), yP()], () => [slots[i].x, slots[i].y]], 'drag'); after(4.4, () => ui.unpoint()); }
  }
  let hintBtn = null;
  async function win() {
    done = true; cur = -1; bot.mood = 'joy'; bot.arms = 2.5; sfx.good(); markDone(ID, idx);
    for (let i = 0; i < 3; i++) { tween(bot, { h: 46 }, .17, 'out').then(() => tween(bot, { h: 0 }, .17, 'in')); await wait(.36); }
    const lines = ['You did it! You are a real coder!', 'Beep boop! Great thinking!', 'Your plan worked!', 'Super coding! Beep loves it!'];
    ui.party({ title: 'Beep boop!', say: idx === LEVELS.length - 1 ? 'You finished every garden! You are a super coder!' : lines[idx % 4], draw: (c, t, mood) => { const h = Math.abs(Math.sin(t * 5)) * 26; shade(c, 0, 146, 100 - h, 20, .3); beep(c, 0, 142 - h, 1.95, { t, mood, h: 0, noShadow: true, arms: 2.3 + Math.sin(t * 10) * .3, gear: gearOf(ID) }); }, next: idx + 1 < LEVELS.length ? () => go(() => level(home, idx + 1), { col: '#27c3b8', name: ID }) : () => go(() => dance(home), { col: '#8f6cf5', name: ID }), again: () => go(() => level(home, idx), { col: '#27c3b8', name: ID }), map: () => openMap(home) });
  }
  const hitSlot = (x, y, k) => slots.find(s => Math.abs(s.x - x) < size / 2 + k && Math.abs(s.y - y) < size / 2 + k);
  return {
    enter() {
      music('robot'); ui.corner(() => openMap(home), { icon: 'back' });
      goBtn = ui.btn({ x: () => view.r - 84, y: () => view.b - 108, r: 62, icon: 'play', col: '#4ecb71', fn: run });
      hintBtn = ui.btn({ x: () => view.x + 70, y: () => view.b - 66, r: 38, icon: 'hint', col: '#ffb52e', fn: hint });
      ui.btn({ x: () => view.x + 70, y: () => view.b - 160, r: 38, icon: 'bin', col: '#ff7a59', fn: () => { if (running || done) return; sfx.whoosh(); const src = L.fix ? parseProg(L.p) : null; let k = 0; segs.forEach((g, gi) => { if (src) g.n = src[gi].n; g.slots.forEach((_, i) => { g.slots[i] = src ? src[gi].slots[i] : ''; slots[k++].bad = 0; }); }); goBtn.pulse = false; } });
      tween(intro, { u: 1 }, .8, 'out'); after(.7, tips);
    },
    resize: layout,
    update() { },
    draw(c) {
      const t = clock.t; garden(c, t);
      shade(c, W / 2, oy + (M.h - .3) * TH * z + 24, M.w * TW * z * .62, 40, .3);
      for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
        const ch = M.at[x + ',' + y]; if (!ch) continue; const [px, py] = XY(x, y), u = clamp(intro.u * 2.4 - (x + y) * .12, 0, 1), dy = (1 - u) * 240;
        c.globalAlpha = u; put(c, tile(ch === 's' ? 'soil' : (x + y) % 2 ? 'a' : 'b'), px, py + 10 * z + dy, z); c.globalAlpha = 1;
      }
      for (let y = 0; y < M.h; y++) {
        for (let x = 0; x < M.w; x++) {
          const k = x + ',' + y, ch = M.at[k]; if (!ch || intro.u < .8) continue; const [px, py] = XY(x, y), b = Math.sin(t * 2.6 + x + y) * 4;
          if (ch === '#') { shade(c, px, py + 14, 40 * z, 11, .3); prop(c, (x + y) % 3 ? 'rock' : 'cactus', px, py - 20 * z, 88 * z); }
          if (ch === 'G') { shade(c, px, py + 14, 42 * z, 11, .28); prop(c, 'house', px, py - 28 * z, 98 * z); }
          if (ch === '*' && !pops[k]) { shade(c, px, py + 8, 22 * z, 7, .25); glow(c, px, py - 34 * z + b, 46 * z, '#fff2a0', .8); prop(c, 'star', px, py - 34 * z + b, 60 * z); }
          if (ch === 'k' && !key) { shade(c, px, py + 8, 22 * z, 7, .25); glow(c, px, py - 28 * z + b, 42 * z, '#fff2a0', .7); prop(c, 'key', px, py - 28 * z + b, 62 * z, -.5); }
          if (ch === 'g') { const g = gate; c.save(); c.translate(px, py - 6 * z); c.scale(z, z); put(c, sprite('gpost', 110, 110, q => { const P = pen(q); P.r(-46, -46, 13, 58, 5, '#a9703f').r(33, -46, 13, 58, 5, '#a9703f').e(-39, -50, 9, 9, '#ffd23b').e(39, -50, 9, 9, '#ffd23b'); }, z), 0, 0); c.save(); c.translate(-33, 0); c.scale(1 - g * .86, 1); c.translate(33, 0); put(c, sprite('gdoor', 90, 90, q => { const P = pen(q); for (let i = 0; i < 4; i++) P.r(-31 + i * 16, -36, 13, 44, 5, '#ff8a6a'); P.r(-33, -28, 66, 8, 4, '#e0604a').r(-33, -6, 66, 8, 4, '#e0604a'); P.at(2, -14, 0, .34, z2 => z2.r(-34, -8, 68, 52, 11, '#ffc42e').l('M -20 -4 L -20 -20 C -20 -46 20 -46 20 -20 L 20 -4', 9, '#8f98b8')); }, z), 0, 0); c.restore(); c.restore(); }
          if (ch === '1') { c.save(); c.translate(px, py); c.scale(z, z * .72); c.rotate(t * 1.4); put(c, sprite('swirl', 90, 90, q => { circ(q, 0, 0, 38, '#6a3fd0'); q.lineCap = 'round'; for (let i = 0; i < 3; i++) { q.rotate(TAU / 3); q.strokeStyle = ['#b79bff', '#ff9fd8', '#8fe8ff'][i]; q.lineWidth = 8; q.beginPath(); for (let a = 0; a < 4.2; a += .2) { const r = 4 + a * 7; if (a) q.lineTo(Math.cos(a) * r, Math.sin(a) * r); else q.moveTo(r, 0); } q.stroke(); } }, z), 0, 0); c.restore(); }
          if (ch === 's') { const f = flowers[k]; if (f) { shade(c, px, py + 8, 26 * z, 8, .25); prop(c, f.col, px, py - 34 * z * f.u, 92 * z * Math.max(.02, f.u)); } else { prop(c, 'sprout', px, py - 8 * z, 50 * z, Math.sin(t * 2 + x) * .05); if (!running && Math.sin(t * 1.6 + x * 2) > .2) prop(c, 'drop', px + 26 * z, py - 44 * z + b, 24 * z); } }
        }
        const by = Math.round((bot.y - oy) / TH / z); if (by === y) { c.save(); c.translate(bot.x, bot.y + 12 * z); c.scale(bot.sc, bot.sc); beep(c, 0, 0, .82 * z, { t, gear: gearOf(ID), wing: .6, mood: bot.mood, dir: bot.dir, h: bot.h, sq: bot.sq, arms: bot.arms, spin: bot.spin || undefined, talk: speaking() && !running ? mouth() : 0 }); if (key) prop(c, 'key', 44 * z, -86 * z - bot.h, 34 * z, -.6); c.restore(); }
      }
      // ----- the program strip
      tray(c);
      segs.forEach((g, gi) => {
        if (!g.loop) return; const on = running && cur >= 0 && slots[cur].gi === gi, h = size + 26, x = g.x0 - 4, w = g.x1 - g.x0 + 4, y = yS() - h / 2;
        rr(c, x, y + 5, w, h, 26, '#6b45c4'); rr(c, x, y, w, h, 26, on ? '#a98aff' : '#8f6cf5'); rr(c, x + size * .8, y + 9, w - size * .8 - 9, h - 18, 18, 'rgba(255,255,255,.35)');
        const n = on ? g.n - rep : g.n; if (g.edit && !running) { const k = .5 + .5 * Math.sin(t * 5); circ(c, x + size * .42, y + h / 2 - size * .1, size * .36 + k * 3, '#ffe45c'); }
        text(c, n, x + size * .42, y + h / 2 - size * .1, size * .44, { col: '#fff', out: '#4a2a9a', ow: 9 }); icon(c, 'again', x + size * .42, y + h / 2 + size * .38, size * .36);
      });
      slots.forEach((s, i) => {
        slotBox(c, s.x, s.y, size);
        if (cur === i) { c.save(); c.globalAlpha = .9; c.lineWidth = 7; c.strokeStyle = '#ffe45c'; c.stroke(rrPath(s.x - size / 2 - 5, s.y - size / 2 - 5, size + 10, size + 10, size * .3)); c.restore(); }
        if (s.cmd && !(drag && drag.from === s)) block(c, s.cmd, s.x, s.y - 1, size, { sc: s.sc });
        if (s.bad) { c.save(); c.lineWidth = 7; c.strokeStyle = '#ff3b4e'; c.globalAlpha = .6 + .4 * Math.sin(t * 8); c.stroke(rrPath(s.x - size / 2 - 5, s.y - size / 2 - 5, size + 10, size + 10, size * .3)); c.restore(); }
        if (hintAt === i) { c.globalAlpha = .4 + .3 * Math.sin(t * 6); if (hintCmd) block(c, hintCmd, s.x, s.y - 1, size); else icon(c, 'cross', s.x, s.y, size, '#ff3b4e'); c.globalAlpha = 1; }
      });
      pal.forEach(p => { p.sc += (1 - p.sc) * .2; block(c, p.cmd, p.x(), yP(), 86, { sc: p.sc }); });
      if (drag && drag.moved) block(c, drag.cmd, drag.x, drag.y, 92, { rot: Math.sin(t * 9) * .05 });
    },
    down(p) {
      if (running || done) return; ui.unpoint();
      const q = pal.find(b => Math.hypot(b.x() - p.x, yP() - p.y) < 54); if (q) { q.sc = .85; sfx.pick(); drag = { id: p.id, cmd: q.cmd, x: p.x, y: p.y, from: null }; return; }
      const s = hitSlot(p.x, p.y, 4); if (s && s.cmd) { sfx.pick(); drag = { id: p.id, cmd: s.cmd, x: p.x, y: p.y, from: s }; return; }
      const g = segs.find(k => k.loop && k.edit && Math.hypot(p.x - (k.x0 + size * .38), p.y - yS()) < size * .7); if (g) { g.n = g.n % 5 + 1; sfx.pop(g.n); say(['One time.', 'Two times.', 'Three times.', 'Four times.', 'Five times.'][g.n - 1], { quiet: true }); return; }
      if (Math.hypot(p.x - bot.x, p.y - bot.y + 50 * z) < 60) { sfx.robot(); bot.mood = 'joy'; bot.sq = .2; tween(bot, { sq: 0 }, .5, 'elastic'); after(.8, () => { if (!running) bot.mood = 'happy'; }); }
    },
    move(p) { if (drag && drag.id === p.id) { drag.x = p.x; drag.y = p.y - 14; if (p.moved > 12) drag.moved = true; } },
    up(p) {
      if (!drag || drag.id !== p.id) return; const d = drag; drag = null; if (running || done) return;
      if (!d.moved) { if (d.from) { d.from.cmd = ''; d.from.bad = 0; sfx.pop(); fx.puff(d.from.x, d.from.y, 4, '#d9ccff'); } else put1(d.cmd); return; }
      const s = hitSlot(d.x, d.y, 22);
      if (d.from) { if (s && s !== d.from) { const o = s.cmd; s.cmd = d.cmd; d.from.cmd = o; s.sc = .6; tween(s, { sc: 1 }, .3, 'back'); d.from.bad = s.bad = 0; sfx.snap(); } else if (!s) { d.from.cmd = ''; d.from.bad = 0; sfx.pop(); } } else if (s) put1(d.cmd, s); else sfx.drop();
    },
    test: { L, segs, slots, pal, yP, get running() { return running; }, get done() { return done; }, get go() { return goBtn; }, solve: () => solve(L) }
  };
}

// ---------------------------------------------------------------- free play: write a dance for Beep
const MOVES = [['spin', '#ff9b38', 'spin'], ['jump', '#5fce62', 'up'], ['wave', '#46a6f5', 'heart'], ['wiggle', '#ff7fb0', 'music'], ['flip', '#b07cf5', 'again'], ['stars', '#ffc233', 'star']];
function dance(home) {
  const N = 8, prog = Array(N).fill(''), bot = { h: 0, sq: 0, rot: 0, x: 0, spin: 0, arms: undefined, mood: 'happy' }; let cur = -1, on = false, drag = null, goBtn, beat = 0, loops = 2;
  const sx = i => W / 2 + (i - (N - 1) / 2) * 86 - 20, yS = () => view.b - 160, yP = () => view.b - 62, px = i => W / 2 + (i - 2.5) * 100;
  const band = [['bear', 190, 520], ['bunny', 330, 500], ['frog', 880, 500], ['panda', 1020, 520]];
  async function move(m) {
    if (m === 'spin') { sfx.whoosh(); bot.arms = 1.6; await tween(bot, { spin: TAU * 2 }, .5, 'io'); bot.spin = 0; } else if (m === 'jump') { sfx.jump(); bot.arms = 2.5; await tween(bot, { h: 120 }, .25, 'out'); await tween(bot, { h: 0 }, .22, 'in'); sfx.land(); bot.sq = .25; tween(bot, { sq: 0 }, .2); fx.puff(W / 2, 470, 6); } else if (m === 'wave') { sfx.good(); for (let i = 0; i < 4; i++) { bot.arms = i % 2 ? 2.7 : 2; await wait(.12); } fx.hearts(W / 2, 330, 4); } else if (m === 'wiggle') { sfx.note(beat % 8); for (let i = 0; i < 4; i++) { tween(bot, { x: i % 2 ? 40 : -40, rot: i % 2 ? .16 : -.16 }, .11, 'io'); await wait(.12); fx.notes(W / 2 + rnd(-60, 60), 330); } tween(bot, { x: 0, rot: 0 }, .1); } else if (m === 'flip') { sfx.boing(); tween(bot, { h: 90 }, .25, 'out').then(() => tween(bot, { h: 0 }, .23, 'in')); await tween(bot, { rot: TAU }, .48, 'io'); bot.rot = 0; sfx.land(); } else { sfx.sparkle(); bot.arms = 2.4; fx.stars(W / 2, 330, 22); fx.stars(W / 2 - 160, 300, 8); fx.stars(W / 2 + 160, 300, 8); await wait(.48); }
    bot.arms = undefined; beat++;
  }
  async function run() {
    if (on) return; if (!prog.some(Boolean)) { say('Pick some dance moves first!'); return; }
    on = true; goBtn.pulse = false; bot.mood = 'joy'; sfx.clap(); await wait(.4);
    for (let r = 0; r < loops; r++) for (let i = 0; i < N; i++) if (prog[i]) { cur = i; await move(prog[i]); await wait(.05); }
    cur = -1; bot.arms = 2.4; fx.confetti(60); sfx.win(); await say(pick(['What a dance! Bravo!', 'Everybody loves your dance!', 'Beep loves to boogie!'])); bot.arms = undefined; bot.mood = 'happy'; on = false;
  }
  return {
    enter() { music('robot'); ui.corner(() => openMap(home), { icon: 'back' }); goBtn = ui.btn({ x: () => view.r - 84, y: () => view.b - 108, r: 62, icon: 'play', col: '#4ecb71', fn: run }); ui.btn({ x: () => view.x + 70, y: () => view.b - 110, r: 38, icon: 'bin', col: '#ff7a59', fn: () => { if (!on) { prog.fill(''); sfx.whoosh(); } } }); say('Dance party! Make your own dance for Beep. Then press Go!'); },
    draw(c) {
      const t = clock.t, party = on; garden(c, t, 'night');
      for (let i = 0; i < 6; i++) { const a = Math.sin(t * 1.3 + i * 1.7) * .5, x = view.x + view.w * (i + .5) / 6; c.save(); c.translate(x, view.y - 20); c.rotate(a); const g = c.createLinearGradient(0, 0, 0, 620); const k = ['#ff6f91', '#ffe45c', '#6fe3ff', '#8f6cf5', '#7dff8a', '#ff9b38'][i]; g.addColorStop(0, alpha(k, party ? .55 : .26)); g.addColorStop(1, alpha(k, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-90, 620); c.lineTo(90, 620); c.lineTo(8, 0); c.fill(); c.restore(); }
      for (let y = 0; y < 3; y++) for (let x = 0; x < 9; x++) { const k = Math.floor(t * (party ? 5 : 1.4)) + x * 3 + y * 5, col = ['#ff6f91', '#ffcf33', '#46a6f5', '#8f6cf5', '#4ecb71'][k % 5], sk = (x - 4) * (92 + y * 10); c.fillStyle = alpha(col, .85); c.beginPath(); const y0 = 430 + y * 44, w0 = 92 + y * 10, w1 = w0 + 10; c.moveTo(W / 2 + sk - w0 / 2 + 3, y0); c.lineTo(W / 2 + sk + w0 / 2 - 3, y0); c.lineTo(W / 2 + (x - 4) * w1 + w1 / 2 - 3, y0 + 40); c.lineTo(W / 2 + (x - 4) * w1 - w1 / 2 + 3, y0 + 40); c.closePath(); c.fill(); }
      for (const [k, x, y] of band) critter(c, k, x, y, .95, { t: t + x, mood: party ? 'joy' : 'happy', pose: party ? 'dance' : 'stand', flip: x > 600 ? -1 : 1 });
      c.save(); c.translate(W / 2 + bot.x, 505 - bot.h); if (bot.rot) { c.translate(0, -110); c.rotate(bot.rot); c.translate(0, 110); } beep(c, 0, 0, 1.75, { t, gear: gearOf(ID), mood: bot.mood, sq: bot.sq, arms: bot.arms, spin: bot.spin || undefined, noShadow: bot.h > 10 }); c.restore();
      tray(c);
      for (let i = 0; i < N; i++) { slotBox(c, sx(i), yS(), 78); if (cur === i) { c.lineWidth = 7; c.strokeStyle = '#ff5d73'; c.stroke(rrPath(sx(i) - 44, yS() - 44, 88, 88, 24)); } const m = MOVES.find(q => q[0] === prog[i]); if (m && !(drag && drag.from === i)) block(c, '', sx(i), yS(), 78, { col: m[1], icon: m[2], sc: cur === i ? 1.12 : 1 }); }
      const lx = sx(N - 1) + 78; circ(c, lx, yS() + 4, 34, '#6b45c4'); circ(c, lx, yS(), 34, '#8f6cf5'); text(c, loops, lx, yS() - 5, 28, { col: '#fff', out: '#4a2a9a', ow: 8 }); icon(c, 'again', lx, yS() + 21, 22);
      MOVES.forEach((m, i) => block(c, '', px(i), yP(), 84, { col: m[1], icon: m[2] }));
      if (drag && drag.moved) { const m = MOVES.find(q => q[0] === drag.m); block(c, '', drag.x, drag.y, 90, { col: m[1], icon: m[2] }); }
    },
    down(p) { if (on) return; const i = MOVES.findIndex((_, k) => Math.hypot(px(k) - p.x, yP() - p.y) < 52); if (i >= 0) { sfx.pick(); drag = { id: p.id, m: MOVES[i][0], from: -1, x: p.x, y: p.y }; return; } for (let k = 0; k < N; k++) if (prog[k] && Math.abs(sx(k) - p.x) < 44 && Math.abs(yS() - p.y) < 44) { drag = { id: p.id, m: prog[k], from: k, x: p.x, y: p.y }; sfx.pick(); return; } if (Math.hypot(p.x - sx(N - 1) - 78, p.y - yS()) < 44) { loops = loops % 4 + 1; sfx.pop(loops); } },
    move(p) { if (drag && drag.id === p.id) { drag.x = p.x; drag.y = p.y - 12; if (p.moved > 12) drag.moved = true; } },
    up(p) {
      if (!drag || drag.id !== p.id) return; const d = drag; drag = null; let to = -1; for (let k = 0; k < N; k++) if (Math.abs(sx(k) - d.x) < 52 && Math.abs(yS() - d.y) < 60) to = k;
      if (!d.moved) { if (d.from >= 0) { prog[d.from] = ''; sfx.pop(); } else { const k = prog.indexOf(''); if (k >= 0) { prog[k] = d.m; sfx.snap(); } else sfx.no(); } } else if (to >= 0) { if (d.from >= 0) { const o = prog[to]; prog[to] = d.m; prog[d.from] = o; } else prog[to] = d.m; sfx.snap(); } else if (d.from >= 0) { prog[d.from] = ''; sfx.pop(); }
      if (prog.filter(Boolean).length > 2) goBtn.pulse = true;
    },
    test: { prog, run, get on() { return on; } }
  };
}
const openMap = home => go(() => map(home), { col: '#27c3b8', name: ID });
export function map(home) {
  return levelMap({
    id: ID, title: "Beep's Garden", n: LEVELS.length, per: 10, col: '#27b3a8', song: 'robot', home, dy: 6, hello: "Welcome to Beep's Garden! Help Beep with your code.",
    back: garden, play: i => level(home, i),
    extra: [{ x: () => W / 2, y: () => view.b - 60, w: 330, h: 72, icon: 'music', label: 'Dance party', col: '#a06cf5', fn: () => go(() => dance(home), { col: '#8f6cf5', name: ID }) }],
    hero: (c, x, y, k, o) => beep(c, x, y, .5 * k, Object.assign({ gear: gearOf(ID), h: o.air ? 6 : 0, arms: o.pose === 'cheer' ? 2.4 + Math.sin(o.t * 12) * .3 : undefined }, o))
  });
}
export const start = home => map(home);
// Everything the narrator says in this game (used to record the voice pack).
export const lines = () => LEVELS.map(l => l.tip).concat(['Put some blocks in first!', 'The gate is locked! Get the key first.', 'Whoa! No garden there. Change the red block.', 'Bonk! Something is in the way. Change the red block.', 'Almost! A seed is still thirsty.', 'Almost! There is still a star to get.', 'Good try! Beep is not home yet. What is missing?', 'Tap the loop number.', 'Looks good! Press Go!',
  'You do not need this block. Tap it away.', 'Try this block here.', 'You did it! You are a real coder!', 'Beep boop! Great thinking!', 'Your plan worked!', 'Super coding! Beep loves it!', 'You finished every garden! You are a super coder!', 'One time.', 'Two times.', 'Three times.', 'Four times.', 'Five times.', 'Pick some dance moves first!',
  'What a dance! Bravo!', 'Everybody loves your dance!', 'Beep loves to boogie!', 'Dance party! Make your own dance for Beep. Then press Go!', "Welcome to Beep's Garden! Help Beep with your code."]);
export function badge(c, t) { const u = (t * .5) % 1; put(c, tile('a'), -46, 34, .72); put(c, tile('soil'), 30, 34, .72); prop(c, 'sunflower', 34, 8, 62); beep(c, -46, 32 - Math.abs(Math.sin(u * TAU)) * 8, .66, { t, mood: 'joy', dir: 'right', gear: gearOf(ID) }); }
export { kill, lerp, oval, bush, level };
