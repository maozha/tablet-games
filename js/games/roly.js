// Roly Rescue - logic and physics. Pull the pins in a clever order so that Roly the hedgehog can roll home.
import { TAU, INK, clamp, lerp, rnd, pick, shuffle, pen, sprite, put, shade, glow, circ, oval, light, dark, mix, alpha, text, rr, seeded, vgrad } from '../core/draw.js';
import { W, H, view, clock, tween, wait, after, go } from '../core/engine.js';
import { ui, fx } from '../core/ui.js';
import { sfx, say, music } from '../core/audio.js';
import { prop } from '../core/props.js';
import { sky, clouds, backdrop, hill, tree, bush, meadow, sunFace, bloom } from '../core/scenery.js';
import { levelMap, markDone } from '../core/levels.js';
import { rolyBall } from '../core/cast.js';
import { World } from '../core/physics.js';

export const ID = 'roly';
const RR = 32;
// ================================================================ describing a level
function builder() {
  const L = { walls: [], pins: [], water: [], rocks: [], fires: [], cacti: [], mush: [], pipes: [], seeds: [], buttons: [], home: null, roly: null, say: '' };
  const yAt = (x, below) => { let b = 1e9; for (const q of L.walls) { const [x0, y0, x1, y1] = q; if (Math.abs(y1 - y0) > Math.abs(x1 - x0)) continue; const a = Math.min(x0, x1), z = Math.max(x0, x1); if (x < a || x > z) continue; const y = lerp(y0, y1, (x - x0) / (x1 - x0)); if (y > (below || 0) && y < b) b = y; } return b - 12; };
  const B = {
    L, y: yAt, w(...a) { for (let i = 0; i + 1 < a.length / 2; i++) L.walls.push([a[i * 2], a[i * 2 + 1], a[i * 2 + 2], a[i * 2 + 3]]); return B; }, pin(rx, ry, tx, ty) { L.pins.push([rx, ry, tx, ty]); return B; },
    // a room: two side walls and a pin for a floor. what: roly, water, rock, rock2 (small), none
    room(cx, y0, y1, w, side, what, o) { o = o || {}; const a = cx - w / 2, b = cx + w / 2; if (!o.nl) B.w(a, y0, a, y1 + (o.dl || 0)); if (!o.nr) B.w(b, y0, b, y1 + (o.dr || 0)); if (side === 'L') B.pin(a - 74, y1 - 14, b - 14, y1 - 14); else B.pin(b + 74, y1 - 14, a + 14, y1 - 14); B.put(what, cx, y1 - 22, w - 24, y1 - y0 - 40); return B; },
    put(what, cx, y, w, h) { if (what === 'roly') L.roly = [cx, y - RR]; else if (what === 'rock') L.rocks.push([cx, y - 41, 41]); else if (what === 'rock2') L.rocks.push([cx, y - 30, 30]); else if (what === 'water') L.water.push([cx - w / 2, y - Math.min(h, 104), cx + w / 2, y]); return B; },
    fire(x, below) { L.fires.push([x, yAt(x, below)]); return B; }, cactus(x, below) { L.cacti.push([x, yAt(x, below)]); return B; }, home(x, below) { L.home = [x, yAt(x, below)]; return B; }, mush(x, below, vx, vy) { L.mush.push([x, yAt(x, below), vx, vy]); return B; },
    pipe(x, y, x2, y2, vx, vy, col) { L.pipes.push([x, y, x2, y2, vx || 0, vy || 0, col || '#4ecb71']); return B; }, seed(x, below, br) { L.seeds.push([x, yAt(x, below), br]); return B; }, button(x, below, gate) { L.buttons.push([x, yAt(x, below), gate]); return B; }, rock(x, y, r) { L.rocks.push([x, y, r || 41]); return B; },
    hole(x, y, w, d) { B.w(x - w / 2, y, x - w / 2, y + d, x + w / 2, y + d, x + w / 2, y); return B; }
  }; return B;
}
const lv = fn => { const b = builder(); fn(b); return b.L; };
// Each level has a known answer: sol = pins in the right order (checked by trying every possible order).
export const LEVELS = [
  { sol: [0], tip: 'Pull the pin to help Roly roll home!', b: b => b.w(330, 700, 870, 700).room(600, 190, 430, 200, 'R', 'roly').home(600) },
  { sol: [0], b: b => { b.w(250, 220, 250, 400, 850, 510).w(660, 690, 1090, 715, 1090, 430).pin(450, 250, 450, 420).home(1000, 600); b.L.roly = [380, 380]; } },
  { sol: [0, 1], b: b => { b.w(220, 170, 220, 290, 830, 390).w(1010, 240, 1010, 500, 430, 610).w(620, 712, 160, 726, 160, 500).pin(440, 170, 440, 316).pin(700, 410, 700, 544).home(250, 620); b.L.roly = [350, 270]; } },
  { sol: [0, 1], tip: 'Fire is hot! What can put it out?', b: b => b.w(190, 500, 800, 630, 1090, 630, 1090, 430).room(560, 210, 390, 170, 'R', 'water').room(270, 210, 390, 130, 'L', 'roly').fire(560).home(985) },
  { sol: [0], tip: 'Careful! Which pin should stay?', b: b => b.w(160, 420, 470, 470).w(770, 520, 1100, 545, 1100, 360).w(440, 720, 800, 720).room(250, 160, 340, 130, 'L', 'roly').pin(850, 560, 480, 474).cactus(610, 560).home(1000) },
  { sol: [0, 1, 2], b: b => b.w(1010, 500, 400, 630, 110, 630, 110, 430).room(630, 130, 270, 170, 'L', 'water', { dl: 140, dr: 140 }).pin(780, 396, 560, 396).room(925, 230, 390, 130, 'R', 'roly').fire(630, 430).home(215) },
  { sol: [0, 1], tip: 'A hole! What could fill it?', b: b => b.w(170, 430, 470, 555).w(470, 555, 544, 560).w(656, 560, 1090, 580, 1090, 380).hole(600, 560, 112, 86).room(600, 180, 340, 130, 'R', 'rock').room(250, 160, 330, 130, 'L', 'roly').cactus(600, 600).home(985) },
  { sol: [0, 1], tip: 'The rock can press the button!', b: b => b.w(170, 470, 760, 590, 1090, 610, 1090, 420).w(700, 330, 960, 330).button(830, 200, [900, 430, 900, 590]).room(830, 110, 230, 120, 'R', 'rock').room(255, 200, 370, 130, 'L', 'roly').home(1000) },
  { sol: [0], tip: 'Boing! A bouncy mushroom.', b: b => b.w(170, 700, 560, 700).w(560, 700, 560, 450).w(560, 450, 640, 450).w(640, 450, 1090, 520, 1090, 320).mush(310, 500, 300, -960).room(310, 170, 350, 130, 'L', 'roly').home(985) },
  { sol: [1, 0], tip: 'Where does the pipe go?', b: b => b.w(170, 420, 470, 500).w(690, 680, 1090, 716, 1090, 500).w(300, 730, 640, 730).pipe(585, 566, 820, 330, 40, 60).room(250, 160, 330, 130, 'L', 'roly').pin(730, 528, 520, 528).cactus(400, 560).home(990) },
  { sol: [0, 1], tip: 'Water makes the seed grow!', b: b => b.w(170, 400, 470, 480).w(760, 540, 1090, 570, 1090, 380).w(430, 730, 800, 730).seed(600, 560, [474, 484, 756, 536]).room(610, 150, 310, 150, 'R', 'water').room(250, 140, 310, 130, 'L', 'roly').home(990) },
  { sol: [0, 1, 2], b: b => b.w(130, 430, 470, 520, 620, 555).w(620, 555, 684, 560).w(796, 560, 1100, 578, 1100, 380).hole(740, 560, 112, 86).room(430, 170, 340, 150, 'R', 'water').room(740, 180, 340, 130, 'R', 'rock').room(210, 140, 310, 130, 'L', 'roly').fire(430).cactus(740, 600).home(1000) },
  { sol: [1, 0], tip: 'One pin is a trick!', b: b => b.w(170, 480, 660, 585, 750, 622, 840, 596, 1100, 612, 1100, 420).room(255, 190, 370, 130, 'L', 'roly').room(500, 190, 370, 150, 'R', 'water').room(750, 260, 440, 130, 'R', 'rock').fire(500).home(1000) },
  { sol: [0, 1, 2], b: b => b.w(130, 280, 720, 370).w(1060, 260, 1060, 540, 400, 660, 110, 660, 110, 470).room(470, 66, 198, 150, 'R', 'water').w(880, 380, 1060, 380).fire(470).button(960, 250, [330, 500, 330, 645]).room(960, 130, 260, 120, 'L', 'rock').home(215, 560).pin(240, 140, 240, 278).put('roly', 180, 272) },
  { sol: [1, 0, 2], tip: 'Will the water reach the fire?', b: b => b.w(170, 500, 800, 640, 1090, 640, 1090, 440).room(590, 130, 270, 170, 'R', 'water').pin(740, 330, 480, 440).w(470, 470, 440, 380).room(265, 210, 390, 130, 'L', 'roly').fire(590).home(990) },
  { sol: [1, 0], b: b => b.w(150, 710, 700, 710).w(700, 710, 700, 520).w(700, 520, 1090, 560, 1090, 360).mush(290, 500, 400, -1010).fire(500, 600).room(290, 150, 330, 130, 'L', 'roly').room(850, 140, 300, 150, 'R', 'water').fire(850, 400).home(1000) },
  { sol: [0, 1], b: b => b.w(150, 380, 480, 460).w(300, 700, 700, 700, 1090, 740, 1090, 540).pipe(520, 520, 380, 610, 260, 0, '#46a6f5').room(680, 300, 480, 150, 'R', 'water').fire(680, 560).room(230, 120, 290, 130, 'L', 'roly').home(990) },
  { sol: [0, 2, 1], b: b => b.w(120, 390, 400, 460).w(690, 530, 1100, 610, 1100, 410).w(360, 720, 720, 720).seed(545, 560, [404, 464, 686, 526]).room(545, 130, 290, 150, 'R', 'water').room(200, 130, 300, 130, 'L', 'roly').room(840, 270, 440, 150, 'R', 'water').fire(840, 460).home(1005) },
  { sol: [0, 1], b: b => b.w(420, 250, 960, 340).w(960, 340, 1090, 340, 1090, 200).button(1020, 200, [880, 470, 880, 616]).pin(620, 110, 620, 272).rock(540, 214).w(160, 510, 640, 606, 748, 646, 846, 618, 1090, 640, 1090, 470).room(250, 240, 410, 130, 'L', 'roly').home(995, 560) },
  { sol: [1, 0], b: b => b.w(140, 460, 420, 535, 510, 556).w(622, 560, 1090, 585, 1090, 390).hole(566, 556, 112, 86).cactus(566, 600).room(220, 200, 350, 130, 'L', 'roly').room(380, 130, 270, 120, 'R', 'rock').room(760, 250, 420, 130, 'R', 'rock2').home(990) },
  { sol: [2, 1, 3, 0], b: b => b.w(120, 460, 620, 552, 692, 558).w(804, 560, 1100, 580, 1100, 390).hole(748, 558, 112, 86).cactus(748, 600).room(205, 180, 340, 130, 'L', 'roly').room(470, 110, 240, 160, 'R', 'water').pin(590, 300, 370, 380).room(748, 190, 350, 130, 'R', 'rock').fire(470).home(1000) },
  { sol: [0, 1], b: b => b.w(150, 520, 700, 630, 1090, 650, 1090, 450).pipe(820, 420, 560, 400, 0, 80, '#46a6f5').room(820, 130, 290, 150, 'R', 'water', { dl: 90, dr: 90 }).room(245, 230, 410, 130, 'L', 'roly').fire(560).home(985) },
  { sol: [1, 3, 0, 2], b: b => b.w(120, 270, 640, 350).w(1080, 300, 1080, 520, 470, 612, 456, 616).w(344, 618, 110, 650, 110, 470).hole(400, 616, 112, 86).cactus(400, 660).pin(230, 124, 230, 266).put('roly', 172, 258).room(430, 62, 192, 150, 'R', 'water').fire(430).pin(860, 370, 860, 534).room(400, 370, 490, 116, 'L', 'rock').home(200, 500) },
  { sol: [0, 1, 2], b: b => b.w(110, 410, 380, 470).w(650, 530, 900, 580, 1110, 590, 1110, 390).w(340, 720, 690, 720).seed(515, 560, [384, 474, 646, 526]).room(515, 120, 280, 150, 'R', 'water').w(930, 300, 1110, 300).button(1020, 200, [760, 380, 760, 548]).room(1020, 90, 210, 110, 'L', 'rock').room(195, 150, 320, 130, 'L', 'roly').home(1010, 400) }
];

// ================================================================ the simulation (the very same one is used by the level checker)
export function simulate(L) {
  const w = new World({ g: 1400 }), S = { w, L, state: 'play', why: '', ev: [], t: 0, drops: [], rocks: [], fires: [], cacti: [], buttons: [], seeds: [], pipes: [], mush: [], pins: [], still: 0, pulled: [] };
  for (const q of L.walls) w.wall(q[0], q[1], q[2], q[3], 12, { f: .7, tag: 'wall' });
  L.pins.forEach((q, i) => S.pins.push(w.wall(q[0], q[1], q[2], q[3], 8, { f: .5, tag: 'pin', i })));
  const R = S.roly = w.circle(L.roly[0], L.roly[1], RR, { tag: 'roly', d: 1, f: .7, e: .12, rd: .2, not: b => b.tag === 'drop' });
  for (const q of L.rocks) S.rocks.push(w.circle(q[0], q[1], q[2], { tag: 'rock', d: 2.2, f: .7, e: .05, rd: .4, not: b => b.tag === 'drop' }));
  for (const q of L.water) { const r = 10.5; let k = 0; for (let y = q[3] - r; y > q[1]; y -= r * 1.9) { for (let x = q[0] + r + (k % 2 ? r * .9 : 0); x <= q[2] - r; x += r * 2.05) S.drops.push(w.circle(x, y, r, { tag: 'drop', d: .5, f: .02, e: .05, rd: 2, y0: y, life: 1e9 })); k++; } }
  L.fires.forEach(q => S.fires.push(Object.assign(w.circle(q[0], q[1] - 26, 30, { fixed: true, sensor: true, tag: 'fire' }), { hp: 7, X: q[0], Y: q[1] })));
  L.cacti.forEach(q => S.cacti.push(Object.assign(w.circle(q[0], q[1] - 30, 27, { fixed: true, sensor: true, tag: 'cactus' }), { X: q[0], Y: q[1] })));
  L.buttons.forEach(q => { const b = w.box(q[0], q[1] - 6, 74, 14, { fixed: true, tag: 'button' }); b.gate = w.wall(...q[2], 12, { tag: 'gate', f: .6 }); b.X = q[0]; b.Y = q[1]; b.g0 = q[2]; b.dn = 0; S.buttons.push(b); });
  L.mush.forEach(q => { const b = w.wall(q[0] - 34, q[1] - 34, q[0] + 34, q[1] - 34, 16, { tag: 'mush' }); b.X = q[0]; b.Y = q[1]; b.v = [q[2], q[3]]; b.sq = 0; S.mush.push(b); });
  L.pipes.forEach(q => { const b = w.circle(q[0], q[1], 25, { fixed: true, sensor: true, tag: 'pipe' }); b.q = q; S.pipes.push(b); w.wall(q[0] - 46, q[1] - 24, q[0] - 46, q[1] + 34, 8, { tag: 'pw' }); w.wall(q[0] + 46, q[1] - 24, q[0] + 46, q[1] + 34, 8, { tag: 'pw' }); });
  L.seeds.forEach(q => S.seeds.push(Object.assign(w.circle(q[0], q[1] - 18, 36, { fixed: true, sensor: true, tag: 'seed' }), { hp: 6, X: q[0], Y: q[1], br: q[2], up: 0 })));
  const home = w.circle(L.home[0], L.home[1] - 40, 24, { fixed: true, sensor: true, tag: 'home' }); S.travel = [];
  const ev = (k, x, y, o) => S.ev.push({ k, x, y, o }), end = (s, why) => { if (S.state === 'play') { S.state = s; S.why = why; } }, gone = d => { if (!d.gone) { w.remove(d); const i = S.drops.indexOf(d); if (i >= 0) S.drops.splice(i, 1); } }, kill = [];
  w.onBegin = (a, b, v) => {
    if (b.tag === 'roly' || (b.im && !a.im && a.tag !== 'roly')) { const q = a; a = b; b = q; } const k = b.tag;
    if (a.tag === 'roly') { if (k === 'fire' && b.hp > 0) end('ouch', 'fire'); else if (k === 'cactus' && !b.flat) end('ouch', 'cactus'); else if (k === 'home') end('win'); else if (k === 'rock' && v > 420) ev('bonk', a.x, a.y); else if (v > 170) ev('thud', a.x, a.y, v); }
    if (a.tag === 'rock' && v > 170) ev('thud', a.x, a.y, v * 1.6); if (a.tag === 'rock' && k === 'cactus' && !b.flat) { b.flat = 1; b.off = true; ev('squash', b.X, b.Y); } if (a.tag === 'rock' && k === 'fire' && b.hp > 0) { b.hp = 0; ev('steam', b.X, b.Y); }
    if ((a.tag === 'rock' || a.tag === 'roly') && k === 'button' && !b.dn) { b.dn = 1; kill.push(b.gate); ev('gate', b.X, b.Y); }
    if (k === 'mush' && a.im) { a.jump = b.v; b.sq = 1; ev('boing', b.X, b.Y); }
    if (a.tag === 'drop') { if (k === 'fire' && b.hp > 0) { b.hp--; kill.push(a); ev('steam', a.x, a.y); if (!b.hp) ev('out', b.X, b.Y); } if (k === 'seed' && b.hp > 0) { b.hp--; kill.push(a); ev('drip', a.x, a.y); if (!b.hp) { b.grow = S.t + .5; ev('grow', b.X, b.Y); } } }
    if (k === 'pipe' && a.im && !a.inPipe) { a.inPipe = S.t + (a.tag === 'drop' ? .25 : .7); a.pipe = b.q; a.off = true; a.hid = true; ev('pipe', b.x, b.y); S.travel.push(a); }
  };
  S.pull = i => { const p = S.pins[i]; if (!p || p.out) return false; p.out = true; w.remove(p); S.pulled.push(i); S.still = 0; return true; };
  S.step = () => {
    w.step(); S.t += w.h; while (kill.length) { const k = kill.pop(); if (k.tag === 'drop') gone(k); else w.remove(k); }
    for (const b of w.bodies) if (b.jump) { b.vx = b.jump[0]; b.vy = b.jump[1]; b.jump = null; }
    for (const s of S.seeds) if (s.grow && S.t > s.grow && !s.done) { s.done = 1; s.wall = w.wall(...s.br, 12, { tag: 'vine', f: .7 }); }
    for (const a of S.travel.slice()) { a.vx = a.vy = 0; a.w = 0; if (S.t > a.inPipe) { const q = a.pipe; a.x = q[2] + (a.tag === 'drop' ? Math.sin(a.id * 12.9) * 12 : 0); a.y = q[3]; a.vx = q[4]; a.vy = q[5]; a.off = false; a.hid = false; a.inPipe = 0; S.travel.splice(S.travel.indexOf(a), 1); if (a.tag !== 'drop') ev('pop', a.x, a.y); } }
    for (const d of S.drops.slice()) { if (d.life > 1e8 && d.y > d.y0 + 165) d.life = S.t + 3.4; if (S.t > d.life || d.y > 950) gone(d); }
    if (!R.hid && Math.hypot(R.vx, R.vy) > 90) for (const d of S.drops) if (!d.wet && Math.abs(d.x - R.x) < 30 && Math.abs(d.y - R.y) < 38) { d.wet = 1; ev('wet', d.x, d.y); }
    if (S.state !== 'play') return; if (R.y > 900 || R.x < -200 || R.x > 1400) end('ouch', 'lost'); const v = Math.hypot(R.vx, R.vy) + Math.abs(R.w) * 6; S.still = v < 14 && !R.hid ? S.still + w.h : 0;
  };
  return S;
}
export const levelData = i => lv(LEVELS[i].b);

// ================================================================ drawing
const grassy = q => Math.abs(q[3] - q[1]) < Math.abs(q[2] - q[0]) * .9;
function wallArt(c, q) {
  const [x0, y0, x1, y1] = q, ln = (w, col, dx, dy) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(x0 + (dx || 0), y0 + (dy || 0)); c.lineTo(x1 + (dx || 0), y1 + (dy || 0)); c.stroke(); }; c.lineCap = 'round'; ln(32, 'rgba(50,25,80,.16)', 0, 7); ln(29, '#7a4a30'); ln(23, '#b97d4c'); ln(6, 'rgba(255,235,205,.4)', grassy(q) ? 0 : -5, grassy(q) ? 5 : 0);
}
function grassArt(c, q) {
  if (!grassy(q)) return; const [x0, y0, x1, y1] = q; c.lineCap = 'round'; c.lineWidth = 13; c.strokeStyle = '#4aa850'; c.beginPath(); c.moveTo(x0, y0 - 7); c.lineTo(x1, y1 - 7); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#86dc72'; c.beginPath(); c.moveTo(x0, y0 - 10); c.lineTo(x1, y1 - 10); c.stroke(); const n = Math.floor(Math.abs(x1 - x0) / 26); c.lineWidth = 4; c.strokeStyle = '#5cc262'; for (let i = 0; i <= n; i++) { const u = (i + .3) / (n + .6), x = lerp(x0, x1, u), y = lerp(y0, y1, u); c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x - 5, y - 20 - (i % 3) * 3); c.moveTo(x + 2, y - 9); c.lineTo(x + 6, y - 18 - (i % 2) * 5); c.stroke(); }
}
function pinArt(c, q, out, hot, t) {
  let [x0, y0, x1, y1] = q; const L = Math.hypot(x1 - x0, y1 - y0), ux = (x0 - x1) / L, uy = (y0 - y1) / L, d = out * (L + 260); x0 += ux * d; x1 += ux * d; y0 += uy * d; y1 += uy * d; c.save(); c.globalAlpha = clamp(1.4 - out * 1.5, 0, 1); c.lineCap = 'round'; for (const [w, k, o] of [[20, 'rgba(50,25,80,.2)', 6], [19, '#b5761a', 0], [13, '#ffc93b', 0], [4, 'rgba(255,255,255,.8)', -3]]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(x0 + ux * -18, y0 + uy * -18 + o); c.lineTo(x1, y1 + o); c.stroke(); }
  const b = hot ? 1 + Math.sin(t * 7) * .1 : 1; if (hot) glow(c, x0, y0, 70, '#fff3a0', 1); for (const [w, k, o] of [[13, 'rgba(50,25,80,.2)', 6], [15, '#b5761a', 0], [9, '#ffd75e', 0]]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.arc(x0, y0 + o, 21 * b, 0, TAU); c.stroke(); } c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x0, y0, 23 * b, Math.PI * 1.1, Math.PI * 1.6); c.stroke(); c.restore();
}
export function homeArt(c, x, y, t, open) {
  put(c, sprite('rhome', 220, 190, q => { q.translate(0, 70); const P = pen(q); P.p('M -86 12 C -92 -92 92 -92 86 12 Z', '#7ed56b'); for (const [a, b, r] of [[-62, -18, 9], [58, -34, 8], [-34, -58, 7], [66, -6, 6]]) P.fe(a, b, r, r, 'rgba(255,255,255,.35)'); P.r(36, -104, 24, 40, 6, '#c98d58').r(31, -110, 34, 12, 5, '#a5632f'); P.e(0, -30, 46, 46, '#a5632f').e(0, -30, 37, 37, '#ffd98a'); }), x, y - 70); glow(c, x, y - 32, 60 + open * 60, '#fff0a8', .7 + open * .3); if (open < .98) { c.save(); c.translate(x - 36, y - 30); c.scale(1 - open * .85, 1); put(c, sprite('rdoor', 90, 90, q => { const P = pen(q); P.e(0, 0, 36, 36, '#ff7a59'); q.strokeStyle = 'rgba(120,30,30,.25)'; q.lineWidth = 4; for (const a of [-14, 0, 14]) { q.beginPath(); q.moveTo(a, -32); q.lineTo(a, 32); q.stroke(); } P.e(22, 4, 5, 5, '#ffe45c'); }), 36, 0); c.restore(); } for (let i = 0; i < 2; i++) { const u = (t * .35 + i * .5) % 1; c.globalAlpha = Math.sin(u * Math.PI) * .7; circ(c, x + 48 + Math.sin(u * 7 + i) * 8, y - 116 - u * 50, 7 + u * 11, '#fff'); } c.globalAlpha = 1; prop(c, 'heart', x, y - 98 + Math.sin(t * 3) * 3, 30);
}
function drawWorld(c, S, t, V) {
  const L = S.L; for (const q of L.pipes) pipeArt(c, q); homeArt(c, L.home[0], L.home[1] + 4, t, V.door || 0); for (const s of S.seeds) seedArt(c, s, t);
  for (const f of S.cacti) { c.save(); c.translate(f.X, f.Y + 3); c.scale(1 + (f.flat ? .3 : 0), f.flat ? .22 : 1 + Math.sin(t * 2 + f.X) * .02); prop(c, 'cactus', 0, -34, 76); c.restore(); } for (const q of L.walls) wallArt(c, q); for (const q of L.walls) grassArt(c, q);
  for (const b of S.buttons) { rr(c, b.X - 44, b.Y - 6, 88, 14, 6, '#5a5f8a'); rr(c, b.X - 32, b.Y - (b.dn ? 8 : 20), 64, 18, 8, '#c9384f'); rr(c, b.X - 32, b.Y - (b.dn ? 11 : 24), 64, 15, 7, b.dn ? '#6fe07a' : '#ff5d73'); const g = b.g0, u = b.open = lerp(b.open || 0, b.dn ? 1 : 0, .12); if (u < .97) { c.save(); c.globalAlpha = 1 - u * .4; const h = g[3] - g[1]; c.beginPath(); c.rect(g[0] - 30, g[1] - 24, 60, h + 40); c.clip(); c.translate(0, -h * u); for (const [w, k] of [[29, '#5a3a8a'], [22, '#a98aff']]) { c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = k; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[2], g[3]); c.stroke(); } prop(c, 'star', g[0], (g[1] + g[3]) / 2, 26); c.restore(); } }
  for (const f of S.fires) if (f.hp > 0) { const k = .6 + f.hp / 7 * .4; glow(c, f.X, f.Y - 34, 100 * k, '#ffb03a', .6); for (const [a, r] of [[-14, .3], [14, -.3]]) prop(c, 'log', f.X + a, f.Y - 6, 48, r); for (const [dx, s, p] of [[-15, 50, 0], [15, 46, 2], [0, 74, 1]]) { c.save(); c.translate(f.X + dx, f.Y); c.scale((1 + Math.sin(t * 12 + p) * .07) * k, (1 + Math.sin(t * 14 + p) * .1) * k); prop(c, 'fire', 0, -s * .46, s); c.restore(); } } else { for (const [a, r] of [[-14, .3], [14, -.3]]) prop(c, 'log', f.X + a, f.Y - 6, 48, r); }
  for (const m of S.mush) { m.sq *= .9; c.save(); c.translate(m.X, m.Y + 2); c.scale(1 + m.sq * .2, 1 - m.sq * .3); put(c, sprite('rmush', 150, 110, q => { q.translate(0, 40); pen(q).p('M -20 2 L -16 -36 L 16 -36 L 20 2 Z', '#fff2dc').p('M -58 -26 C -58 -78 58 -78 58 -26 C 40 -18 -40 -18 -58 -26 Z', '#ff5d8f').fe(-24, -48, 10, 8, '#fff').fe(20, -52, 9, 7, '#fff').fe(40, -34, 7, 5, '#fff').fe(0, -36, 6, 5, '#fff'); }), 0, -40); c.restore(); }
  for (const r of S.rocks) if (!r.hid) { shade(c, r.x, r.y + r.sh.r, r.sh.r * .8, 6, .2); c.save(); c.translate(r.x, r.y); c.rotate(r.a); put(c, sprite('rrock', 100, 100, q => { const P = pen(q); P.e(0, 0, 41, 41, '#9aa3bd'); P.fe(-14, -10, 9, 7, 'rgba(60,60,100,.2)').fe(12, 14, 11, 8, 'rgba(60,60,100,.2)').fe(16, -16, 6, 5, 'rgba(60,60,100,.2)').fe(-16, 16, 5, 4, 'rgba(60,60,100,.2)'); }), 0, 0, r.sh.r / 41); c.restore(); }
  if (S.drops.length) { const g = 'rgba(70,160,250,.95)'; for (const d of S.drops) if (!d.hid) circ(c, d.x, d.y + 1, 14.5, '#2f86e0'); for (const d of S.drops) if (!d.hid) circ(c, d.x, d.y, 12.6, g.replace('.95', '1')); for (const d of S.drops) if (!d.hid) circ(c, d.x - 3, d.y - 4, 4, 'rgba(255,255,255,.55)'); }
}
function pipeArt(c, q) { const [x, y, x2, y2] = q, k = q[6]; c.setLineDash([3, 16]); c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = alpha(k, .55); c.beginPath(); c.moveTo(x, y + 44); c.bezierCurveTo(x, y + 150, x2, y2 - 170, x2, y2 - 34); c.stroke(); c.setLineDash([]); for (const [a, b, f] of [[x, y, 1], [x2, y2, -1]]) { put(c, sprite('rpipe' + k, 130, 120, z => { const P = pen(z); P.r(-40, -6, 80, 56, 8, k).r(-50, -28, 100, 28, 9, light(k, .12)).fe(0, -24, 40, 8, dark(k, .5)); }), a, b + (f > 0 ? 8 : -26), 1, f > 0 ? 0 : Math.PI); } }
function seedArt(c, s, t) { const u = s.up = s.done ? Math.min(1, s.up + .03) : s.up || 0; prop(c, 'hole', s.X, s.Y - 2, 56); if (!u) { prop(c, s.hp < 6 ? 'sprout' : 'seed', s.X, s.Y - (s.hp < 6 ? 22 : 12), s.hp < 6 ? 46 : 32); return; } const [x0, y0, x1, y1] = s.br; c.lineCap = 'round'; c.lineWidth = 15; c.strokeStyle = '#3f9a4a'; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; c.beginPath(); c.moveTo(s.X, s.Y); c.quadraticCurveTo(s.X + Math.sin(t) * 6, (s.Y + my) / 2, lerp(s.X, mx, u), lerp(s.Y, my + 6, u)); c.stroke(); const a = clamp(u * 2 - 1, 0, 1); if (a > 0) { for (const [w, k] of [[27, '#2f7f3d'], [20, '#5fce62'], [6, 'rgba(255,255,255,.35)']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.moveTo(lerp(mx, x0, a), lerp(my, y0, a)); c.lineTo(lerp(mx, x1, a), lerp(my, y1, a)); c.stroke(); } for (let i = 0; i < 7; i++) { const v = (i + .5) / 7; if (Math.abs(v - .5) * 2 > a) continue; prop(c, i % 3 === 1 ? 'flower' : 'leaf', lerp(x0, x1, v), lerp(y0, y1, v) + (i % 2 ? 17 : 20), 30, i % 2 ? 2.4 : -2.4); } } }
export function roly(c, x, y, s, o) { o = o || {}; const t = o.t || 0, h = o.h || 0; shade(c, x, y, 62 * s, 10 * s, .3); c.save(); c.translate(x, y - h); c.scale(s, s); for (const k of [-1, 1]) { put(c, sprite('rfoot', 60, 36, q => pen(q).e(0, 0, 21, 12, '#ffd9b0')), k * 26, -9); c.save(); c.translate(k * 62, -72); c.rotate(-k * (o.arms === undefined ? 1.9 + Math.sin(t * 9 + k) * .4 : o.arms)); put(c, sprite('rarm', 40, 60, q => { q.translate(0, -16); pen(q).r(-9, 0, 18, 38, 9, '#ffd9b0'); }), 0, 16); c.restore(); } rolyBall(c, 0, -76, 66, 0, { t, mood: o.mood || 'joy' }); if (o.hat) prop(c, o.hat, 0, -164, 74); c.restore(); }

// ================================================================ playing
const FAIL = { fire: 'Ouch, hot! Now we know.', cactus: 'Ouch, prickly! Now we know.', lost: 'Oh no, Roly rolled away!', stuck: 'Hmm, Roly is stuck. Let us try another way!' }, YAY = ['Home sweet home!', 'You are a great thinker!', 'Roly says thank you!', 'What a clever plan!'];
export const lines = () => LEVELS.map(l => l.tip).filter(Boolean).concat(Object.keys(FAIL).map(k => FAIL[k]), YAY, ['Which pin first?', 'Look first, then pull.', 'Try this one!', 'Roly Rescue! Pull the pins to help Roly get home.']);
export function level(i, home) {
  const L = levelData(i), D = LEVELS[i]; let S = simulate(L), V = { door: 0, out: L.pins.map(() => 0) }, over = 0, fails = 0, acc = 0, off = 0, ra = 0, mood = 'happy', rew = 0, hold = null, hint = -1, prev = null;
  function reset() { S = simulate(L); V = { door: 0, out: L.pins.map(() => 0) }; over = 0; acc = 0; off = 0; ra = 0; mood = 'happy'; hint = -1; ui.unpoint(); }
  async function fail(why) { over = 1; fails++; mood = 'ouch'; sfx.ouch(); fx.shake(4); fx.stars(S.roly.x, S.roly.y - 20, 8); if (why === 'lost') sfx.fall(); say(FAIL[why]); await wait(1.7); sfx.rise(); rew = 1; tween({ v: 0 }, { v: 1 }, .01); await wait(.35); reset(); await wait(.35); rew = 0; if (fails > 1) showHint(); }
  async function win() { over = 1; mood = 'joy'; sfx.good(); const r = S.roly, h = { x: r.x, y: r.y, u: 0 }; V.jump = h; tween(V, { door: 1 }, .25); fx.hearts(L.home[0], L.home[1] - 80, 12); await tween(h, { u: 1, x: L.home[0], y: L.home[1] - 32 }, .45, 'io'); sfx.kiss(); await tween(V, { door: 0 }, .3, 'in', .1); sfx.giggle(); fx.stars(L.home[0], L.home[1] - 60, 16); markDone(ID, i); await wait(.7); const nx = i + 1 < LEVELS.length ? () => go(() => level(i + 1, home), { col: '#ff9b6b', name: ID }) : null; ui.party({ title: pick(['Hooray!', 'Clever!', 'Super!']), say: pick(YAY), draw(c, t) { roly(c, 0, 145, 1.55, { t, h: Math.abs(Math.sin(t * 5)) * 30, hat: ['partyhat', 'crown', 'bow'][i % 3] }); }, next: nx, again: () => go(() => level(i, home), { col: '#ff9b6b', name: ID }), map: () => openMap(home) }); }
  function showHint() { const k = D.sol.find((p, j) => !S.pins[p].out && D.sol.slice(0, j).every(q => S.pins[q].out)); if (k === undefined) return; hint = k; const q = L.pins[k], l = Math.hypot(q[2] - q[0], q[3] - q[1]); ui.point([[q[0], q[1]], [q[0] + (q[0] - q[2]) / l * 90, q[1] + (q[1] - q[3]) / l * 90]], 'drag'); if (i) say('Try this one!'); }
  const hitPin = p => { let b = -1, bd = 40; L.pins.forEach((q, k) => { if (S.pins[k].out) return; const dx = q[2] - q[0], dy = q[3] - q[1], u = clamp(((p.x - q[0]) * dx + (p.y - q[1]) * dy) / (dx * dx + dy * dy), 0, 1), d = Math.min(Math.hypot(p.x - q[0] - dx * u, p.y - q[1] - dy * u), Math.hypot(p.x - q[0], p.y - q[1]) - 14); if (d < bd) { bd = d; b = k; } }); return b; };
  function pull(k) { if (over || !S.pull(k)) return; ui.unpoint(); hint = -1; sfx.whoosh(); sfx.pop(k + 2); tween(V.out, { [k]: 1 }, .55, 'in'); }
  const EV = { steam(e) { sfx.fizz(); fx.puff(e.x, e.y - 10, 2, '#ffffff', { up: -70 }); }, out(e) { sfx.good(); fx.puff(e.x, e.y - 30, 9, '#e8ecf7', { up: -90 }); }, bonk() { sfx.bonk(); fx.shake(5); }, thud(e) { if (e.o > 260) sfx.land(); }, squash(e) { sfx.crunch(); fx.puff(e.x, e.y - 20, 6, '#8ee07a'); }, gate(e) { sfx.ratchet(); sfx.good(); fx.stars(e.x, e.y - 30, 8); }, boing() { sfx.boing(); }, drip() { sfx.drip(); }, wet(e) { if (Math.random() < .5) { sfx.drip(); fx.add({ x: e.x, y: e.y, vx: rnd(-90, 90), vy: rnd(-220, -80), g: 700, life: .5, size: rnd(5, 9), col: '#8fd0ff' }); } }, grow(e) { sfx.grow(); fx.stars(e.x, e.y - 40, 10); }, pipe() { sfx.slurp(); }, pop(e) { sfx.pop(6); fx.puff(e.x, e.y, 5); } };
  return {
    enter() { music(ID); ui.corner(() => openMap(home), { icon: 'back' }); ui.btn({ x: () => view.r - 54, y: () => view.y + 146, r: 38, icon: 'again', col: '#ffb52e', fn: () => { if (over) return; sfx.rise(); reset(); } }); after(.5, () => say(D.tip || pick(['Which pin first?', 'Look first, then pull.']))); if (i < 2) after(1.6, () => { if (!S.pulled.length) showHint(); }); },
    update(dt) {
      if (rew) { rew = Math.max(0, rew - dt); } acc += Math.min(dt, .05); while (acc > S.w.h) { if (!(over && S.state === 'win')) S.step(); acc -= S.w.h; }
      for (const e of S.ev.splice(0)) if (EV[e.k]) EV[e.k](e); if (!over) { if (S.state === 'win') win(); else if (S.state === 'ouch') fail(S.why); else if (S.still > 2.6 && S.pins.every(p => p.out)) fail('stuck'); else if (S.still > 2 && ui.idle() > 11 && !ui.pointing && fails > 0) showHint(); }
      const r = S.roly, sp = Math.hypot(r.vx, r.vy); if (!over) mood = sp > 420 ? 'wow' : sp > 70 ? 'wee' : 'happy'; if (sp < 40) { const a = ra - Math.round(ra / TAU) * TAU; off -= a * Math.min(1, dt * 5); } ra = r.a + off;
    },
    draw(c) {
      const t = clock.t; backdrop(c, 'rolybg', q => { sky(q, '#ffb58a', '#ffd9a8', '#fff3cf'); hill(q, 380, 40, 250, '#f7c08f', .6); hill(q, 470, 30, 190, '#e6b67e', 2.2); hill(q, 590, 22, 230, '#cdb06a', 1); for (const [x, y, s, k] of [[view.x + 70, 560, .9, 0], [view.r - 60, 540, 1, 0], [view.x + 190, 510, .6, 1], [view.r - 210, 500, .6, 1]]) tree(q, x, y, s, k, k ? '#d98a4a' : '#f08a4a'); hill(q, 748, 8, 260, '#a9b85a', 2, view.b, '#7f9a48'); const r = seeded(4); for (let j = 0; j < 40; j++) prop(q, 'leaf', view.x + r() * view.w, 752 + r() * (view.b - 750), 20 + r() * 14, r() * 6); }); clouds(c, t, 3, 50, 190, .8, 7);
      drawWorld(c, S, t, V); L.pins.forEach((q, k) => { if (V.out[k] < 1) pinArt(c, q, V.out[k], hint === k || (hold && hold.k === k), t); }); const r = S.roly; if (V.jump) { const j = V.jump, z = 1 - j.u * .35; if (V.door > .05 || j.u < 1) rolyBall(c, j.x, j.y - Math.sin(j.u * Math.PI) * 40, RR * 1.12 * z, 0, { t, mood: 'joy' }); } else if (!r.hid) rolyBall(c, r.x, r.y, RR * 1.12, ra, { t, mood }); if (rew) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(view.x, view.y, view.w, view.h); }
      if (!V.jump && !S.pulled.length && Math.sin(t * .8) > .3) { const x = r.x + 52, y = r.y - 58; put(c, sprite('rthink', 110, 90, q => { circ(q, -34, 34, 6, '#fff'); circ(q, -24, 24, 9, '#fff'); oval(q, 6, -6, 38, 30, '#fff'); }), x, y); prop(c, 'house', x + 6, y - 6, 40); }
    },
    down(p) { if (over) return; const k = hitPin(p); if (k >= 0) { hold = { k, id: p.id }; sfx.tick(); } else if (Math.hypot(p.x - S.roly.x, p.y - S.roly.y) < 50) { sfx.squeak(); fx.hearts(S.roly.x, S.roly.y - 40, 2); } }, move(p) { if (hold && hold.id === p.id && p.moved > 24) { const k = hold.k; hold = null; pull(k); } }, up(p) { if (hold && hold.id === p.id) { const k = hold.k; hold = null; pull(k); } },
    test: { get S() { return S; }, get over() { return over; }, L, sol: D.sol, pull }, prev
  };
}
export function map(home) {
  return levelMap({ id: ID, title: 'Roly Rescue', n: LEVELS.length, per: 8, col: '#ff8a5c', song: ID, home, hello: 'Roly Rescue! Pull the pins to help Roly get home.', play: i => level(i, home), back(c, t) { backdrop(c, 'rolymap', q => { sky(q, '#ffa877', '#ffd2a0', '#fff0c8'); hill(q, 260, 30, 260, '#f7c08f', 1.4); hill(q, 330, 26, 210, '#e0b071', .3, view.b, '#a9b85a'); for (const [x, y, s] of [[view.x + 40, 320, .8], [view.r - 50, 330, .9], [500, 300, .4], [820, 306, .45]]) tree(q, x, y, s, 0, '#f08a4a'); meadow(q, 7, 40, x => 380 + Math.sin(x / 210) * 20, ['#ffffff', '#ffd23b', '#ff9f7a']); }); clouds(c, t, 3, 30, 160, .8, 7); const x = view.x + ((t * 120) % (view.w + 400)) - 200; rolyBall(c, x, view.b - 56, 40, x / 40, { t, mood: 'wee' }); homeArt(c, view.r - 110, view.b - 8, t, 0); } });
}
const openMap = home => go(() => map(home), { col: '#ff9b6b', name: ID });
export const start = home => map(home);
export function badge(c, t) { homeArt(c, 56, 60, t, 0); const u = (t * .25) % 1, x = lerp(-96, 4, Math.min(1, u * 1.6)); rolyBall(c, x, 32, 27, x / 27, { t, mood: 'wee' }); }
export { H, W, mix, shuffle, rnd, bush, sunFace, bloom, vgrad, text, INK, oval };
