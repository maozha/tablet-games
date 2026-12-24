// The home screen: ten floating islands, one for every game.
import { TAU, INK, clamp, lerp, rnd, pick, pen, sprite, put, shade, glow, circ, oval, light, dark, vgrad, text, title, alpha } from './core/draw.js';
import { W, H, view, clock, tween, wait, after, go, ease } from './core/engine.js';
import { ui, fx } from './core/ui.js';
import { sfx, say, music, cry, speaking } from './core/audio.js';
import { critter } from './core/critters.js';
import { beep, rolyBall } from './core/cast.js';
import { backdrop, cloud, sunFace, moonFace, stars, tree, bloom, tuft } from './core/scenery.js';
import { doneCount } from './core/levels.js';
import { store } from './core/store.js';
import { crown, twinkle } from './core/gear.js';
import { prop } from './core/props.js';
import { pwa, installed } from './pwa.js';
import { openGrownups, opened } from './grownups.js';
import { gearIcon } from './playtime.js';
import * as town from './games/town.js';
import * as school from './games/school.js';
import * as bricks from './games/bricks.js';
import * as penguins from './games/penguins.js';
import * as train from './games/train.js';
import * as robot from './games/robot.js';
import * as monster from './games/monster.js';
import * as roly from './games/roly.js';
import * as leaf from './games/leaf.js';
import * as workshop from './games/workshop.js';

// One line per game: module, name, sign colour, island top, rock, number of levels, what it practises (for the grown-ups' page)
export const GAMES = [
  [town, 'Cozy Town', '#ff6f91', '#ffc4d8', '#c98f6a', 0, 'Pretend play and telling stories. Take pictures and tell them back.'],
  [school, 'Treehouse School', '#3fa65a', '#86d873', '#b98256', 8, 'Sink or float, mixing colours, animals, weather, feelings, stories, shapes and music.'],
  [bricks, 'Brick Buddies', '#ff5a6e', '#8fe0c0', '#c98f6a', 12, 'Building in 3D from a picture plan, then building freely.'],
  [penguins, 'Penguin Plop', '#3f8fe0', '#eef9ff', '#8fc6ee', 12, 'A first board game: planning ahead, taking turns. For one or two players.'],
  [train, 'Riddle Railway', '#e8892b', '#f7dc8d', '#c48a4e', 24, 'Memory, patterns, riddles and the odd one out.'],
  [robot, "Beep's Garden", '#1f9d92', '#8ce8cf', '#8f86b8', 30, 'First coding: steps, loops and finding the mistake.'],
  [monster, 'Letter Monster', '#7d5ae0', '#cdb1ff', '#8a6cc4', 24, 'Letter sounds, tracing, first sounds, building and reading short words.'],
  [roly, 'Roly Rescue', '#f0703c', '#ffc98a', '#c47a4e', 24, 'Thinking ahead: which pin first? With water, rocks, fire and buttons.'],
  [leaf, 'Caterpillar Bridges', '#2f9e5a', '#9be07a', '#a5774e', 24, 'Number sense: joining and slicing numbers up to 10, longer and shorter.'],
  [workshop, 'Whizz-Bang Workshop', '#6a78c4', '#c9d2f0', '#8089b4', 20, 'Machines and experiments: ramps, trampolines, fans and chain reactions.']
].map(([m, name, col, top, rock, total, skill]) => ({ m, id: m.ID, name, col, top, rock, total, skill, done: () => Math.min(total, doneCount(m.ID)) }));

const HI = 'Welcome to Wonder Islands! Tap an island to play.', BACK = ['Where shall we go next?', 'Pick an island!', 'Which island now?'], TRY = 'How about this island?', HOLD = 'This button is for grown-ups.', SAVED = 'All saved! Now you can play anywhere.';
export const lines = () => [HI, TRY, HOLD, SAVED, 'Wonder Islands!'].concat(BACK);

// ---------------------------------------------------------------- the sky changes with the tablet's clock
const hour = () => (window.WI && window.WI.hour !== undefined ? window.WI.hour : new Date().getHours() + new Date().getMinutes() / 60);
export function timeOfDay() { const h = hour(); return h >= 19.5 || h < 6 ? 'night' : h >= 17 ? 'evening' : 'day'; }
const SKY = { day: ['#3fb0f2', '#8fdcff', '#e8f9ff'], evening: ['#6f7fe0', '#ff9fb0', '#ffdca8'], night: ['#1f2566', '#4147a6', '#8f7fd8'] };
function heaven(c, t, k) {
  backdrop(c, 'heaven' + k, q => {
    q.fillStyle = vgrad(q, view.y, view.b, ...SKY[k]); q.fillRect(view.x - 2, view.y - 2, view.w + 4, view.h + 4);
    // a faint rainbow behind everything
    q.lineWidth = 17; ['#ff7a8c', '#ffb04a', '#ffe75c', '#7ddc7a', '#5cb8ff', '#a98bf5'].forEach((col, i) => { q.strokeStyle = alpha(col, k === 'night' ? .1 : .3); q.beginPath(); q.arc(W / 2, view.b + 150, view.w * .56 - i * 17, Math.PI, TAU); q.stroke(); });
  });
  if (k === 'night') { stars(c, t, 110, view.b, 3); moonFace(c, view.x + 118, view.y + 118, 58); } else sunFace(c, view.x + 112, view.y + 112, 52, t, sun.tap > 0 ? 'joy' : 'happy');
}
const sun = { tap: 0 };
const seaOfClouds = (c, t, a, y0) => { for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const sp = view.w + 420, x = view.x - 200 + ((i * 197 + r * 90 + t * (6 + r * 5)) % sp); cloud(c, x, y0 + r * 40 + Math.sin(i * 2.3 + t * .5) * 8, 1.35, a, (i + r) % 2); } };

// ---------------------------------------------------------------- one island
const isle = g => sprite('isle' + g.id, 270, 200, q => {
  q.translate(0, -52); const P = pen(q);
  P.p('M -104 0 C -100 34 -82 50 -66 72 C -54 92 -40 112 -16 128 C -6 134 8 134 18 126 C 40 110 52 94 66 70 C 82 48 100 34 104 0 Z', g.rock);
  q.save(); q.beginPath(); q.moveTo(-104, 0); q.bezierCurveTo(-100, 34, -82, 50, -66, 72); q.bezierCurveTo(-54, 92, -40, 112, -16, 128); q.bezierCurveTo(-6, 134, 8, 134, 18, 126); q.bezierCurveTo(40, 110, 52, 94, 66, 70); q.bezierCurveTo(82, 48, 100, 34, 104, 0); q.closePath(); q.clip();
  q.fillStyle = alpha(dark(g.rock, .3), .35); for (const [a, b, w, h] of [[-74, 38, 46, 13], [30, 104, 40, 11], [58, 34, 40, 12], [-30, 112, 32, 9]]) { q.beginPath(); q.ellipse(a, b, w / 2, h / 2, .1, 0, TAU); q.fill(); } q.fillStyle = alpha(light(g.rock, .4), .4); for (const [a, b, w, h] of [[-48, 24, 34, 9], [70, 24, 28, 8]]) { q.beginPath(); q.ellipse(a, b, w / 2, h / 2, -.1, 0, TAU); q.fill(); } q.restore();
  P.p('M -112 -4 C -116 18 -100 30 -86 18 C -78 38 -54 38 -44 20 C -32 42 -6 42 4 22 C 16 40 40 38 48 18 C 58 36 80 34 88 16 C 100 28 116 16 112 -4 Z', dark(g.top, .1)); P.e(0, -4, 112, 31, g.top);
  q.fillStyle = alpha(light(g.top, .5), .5); q.beginPath(); q.ellipse(-20, -12, 70, 12, 0, 0, TAU); q.fill();
  if (g.id === 'bricks') for (let r = -1; r <= 1; r++) for (let i = -3; i <= 3; i++) { const x = i * 29 + r * 6, y = -4 + r * 14; if ((x / 100) ** 2 + ((y + 4) / 25) ** 2 < 1) { oval(q, x, y + 2, 8, 4.5, dark(g.top, .22)); oval(q, x, y - 1, 8, 4.5, light(g.top, .25)); } }
}, 1.3);
const signs = g => sprite('sign' + g.id, 236, 66, q => { const w = 208; q.fillStyle = 'rgba(60,30,90,.24)'; q.beginPath(); roundPath(q, -w / 2, -18, w, 46, 17); q.fill(); q.fillStyle = dark(g.col, .3); roundPath(q, -w / 2, -21, w, 46, 17); q.fill(); q.fillStyle = vgrad(q, -24, 20, light(g.col, .16), g.col); roundPath(q, -w / 2, -25, w, 44, 17); q.fill(); text(q, g.name, 0, -3, 25, { col: '#fff', out: dark(g.col, .42), ow: 7, max: w - 22 }); }, 1.3);
function roundPath(q, x, y, w, h, r) { q.beginPath(); q.moveTo(x + r, y); q.lineTo(x + w - r, y); q.quadraticCurveTo(x + w, y, x + w, y + r); q.lineTo(x + w, y + h - r); q.quadraticCurveTo(x + w, y + h, x + w - r, y + h); q.lineTo(x + r, y + h); q.quadraticCurveTo(x, y + h, x, y + h - r); q.lineTo(x, y + r); q.quadraticCurveTo(x, y, x + r, y); q.closePath(); }
// Islands grow as the child plays: flowers, mushrooms, a tree, a flag, little lights, balloons, and at the end a rainbow and a crown.
const BOW = ['#ff5d73', '#ffb52e', '#ffe45c', '#6cd86a', '#46a6f5', '#9a68f5'], BUDS = [[-90, 8, '#ff83bd'], [84, 10, '#fff'], [-66, 20, '#ffe45c'], [62, 20, '#c78bff'], [-36, 26, '#ff9b6b'], [36, 26, '#7fd8ff']];
const growth = (p, from, len) => ease.back(clamp((p - from) / (len || .06), 0, 1));
function grown(c, g, t, back) {
  const p = g.total ? g.done() / g.total : 0; if (!p) return;
  if (back) {
    if (p >= 1) { glow(c, 0, -60, 170, '#fff3b0', .55 + Math.sin(t * 2) * .1); c.lineWidth = 7; BOW.forEach((k, i) => { c.strokeStyle = k; c.globalAlpha = .9; c.beginPath(); c.arc(0, -4, 124 - i * 7, Math.PI, TAU); c.stroke(); }); c.globalAlpha = 1; for (let i = 0; i < 5; i++) { const a = Math.PI * (1.1 + i * .2); twinkle(c, Math.cos(a) * 108, -4 + Math.sin(a) * 108, 11, t * 1.5 + i * 1.3, '#fff'); } }
    if (p >= .3) tree(c, -88, -4, .3 * growth(p, .24), 2);
    if (p >= .75) for (const [x, k, i] of [[70, '#ff5d73', 0], [88, '#ffd43b', 1], [104, '#46a6f5', 2]]) { const bx = x + Math.sin(t * 1.4 + i) * 4, by = -92 - (i === 1 ? 16 : 0) + Math.sin(t * 1.9 + i) * 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(86, -8); c.quadraticCurveTo(86, by + 34, bx, by + 17); c.stroke(); put(c, sprite('isbal' + k, 34, 44, q => pen(q).e(0, -2, 13, 16, k, { d: 2 }).fe(-4.5, -9, 3, 4.6, 'rgba(255,255,255,.75)', .4), 1.3), bx, by); }
    else if (p >= .5) { c.fillStyle = '#fff'; c.fillRect(86, -78, 5, 74); c.fillStyle = '#ffcf33'; c.beginPath(); c.moveTo(91, -78); c.quadraticCurveTo(112, -84 + Math.sin(t * 5) * 5, 130, -68); c.quadraticCurveTo(110, -60 + Math.sin(t * 5) * 4, 91, -52); c.fill(); }
  } else {
    BUDS.slice(0, Math.min(6, Math.ceil(p * 9))).forEach(([x, y, k], i) => bloom(c, x, y, .62 + Math.sin(t * 2 + i) * .02, k)); if (p >= .2) prop(c, 'mushroom', 98, 0, 24);
    if (p >= .6) for (let i = 0; i < 11; i++) { const u = i / 5 - 1, on = (Math.floor(t * 2.2) + i) % 3 === 0, x = u * 106, y = 12 + Math.sqrt(1 - u * u * .96) * 22; if (on) glow(c, x, y, 13, BOW[i % 6], .95); circ(c, x, y, 3.8, on ? '#fff' : light(BOW[i % 6], .15)); }
  }
}

// ---------------------------------------------------------------- bear in a hot-air balloon
function balloon(c, x, y, s, t, happy) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(t * .9) * .05);
  put(c, sprite('balloon', 190, 230, q => { const P = pen(q); q.translate(0, -8); P.p('M 0 -96 C 58 -96 84 -54 80 -14 C 76 30 38 58 20 80 L -20 80 C -38 58 -76 30 -80 -14 C -84 -54 -58 -96 0 -96 Z', '#ff5d73'); q.globalCompositeOperation = 'source-atop'; for (const [a, k] of [[-46, '#ffcf33'], [0, '#ffffff'], [46, '#46a6f5']]) { q.fillStyle = alpha(k, .86); q.beginPath(); q.moveTo(a * .1, -100); q.bezierCurveTo(a - 16, -70, a - 18, 10, a * .3 - 5, 82); q.lineTo(a * .3 + 5, 82); q.bezierCurveTo(a + 18, 10, a + 16, -70, a * .1, -100); q.fill(); } q.fillStyle = 'rgba(255,255,255,.35)'; q.beginPath(); q.ellipse(-38, -50, 12, 26, .5, 0, TAU); q.fill(); }, s), 0, -110);
  c.strokeStyle = '#8a5a34'; c.lineWidth = 3; c.beginPath(); for (const k of [-1, 1]) { c.moveTo(k * 19, -40); c.lineTo(k * 24, 2); } c.stroke();
  critter(c, 'bear', 0, 58, .56, { t, mood: happy ? 'joy' : 'happy', pose: happy ? 'cheer' : 'wave', noShadow: true });
  put(c, sprite('basket', 80, 60, q => { const P = pen(q); P.r(-28, -14, 56, 34, 9, '#c98f52'); P.r(-31, -19, 62, 11, 5, '#a86c3a'); q.strokeStyle = 'rgba(90,50,20,.3)'; q.lineWidth = 2.5; for (let i = -2; i <= 2; i++) { q.beginPath(); q.moveTo(i * 11, -6); q.lineTo(i * 11, 18); q.stroke(); } }, s), 0, 24); c.restore();
}

// ---------------------------------------------------------------- everybody together, for the title picture
export function cast(c, x, y, s, t, born) {
  c.save(); c.translate(x, y); c.scale(s, s);
  put(c, sprite('castisle', 1040, 420, q => { q.translate(0, -120); const P = pen(q); P.p('M -470 0 C -450 90 -330 130 -250 190 C -170 250 -70 300 0 300 C 80 296 170 246 250 186 C 340 124 450 90 470 0 Z', '#c98f5a'); q.save(); q.fillStyle = 'rgba(110,60,30,.25)'; for (const [a, b, w] of [[-260, 90, 90], [150, 170, 110], [280, 70, 80], [-60, 230, 90], [-120, 120, 60]]) { q.beginPath(); q.ellipse(a, b, w / 2, 12, .05, 0, TAU); q.fill(); } q.restore(); P.p('M -486 -8 C -500 40 -440 62 -400 34 C -370 80 -290 78 -260 42 C -220 88 -140 86 -110 46 C -60 92 20 90 50 46 C 100 90 180 84 205 40 C 250 80 330 74 350 34 C 400 66 500 44 486 -8 Z', '#5fbf66'); P.e(0, -10, 486, 78, '#8fdc7a'); }, s), 0, 120);
  tree(c, -372, -14, .74, 0); tree(c, 380, -14, .8, 0, '#4fb7a0'); for (const [a, b, k] of [[-300, 34, '#ff83bd'], [-190, 48, '#ffe45c'], [214, 48, '#fff'], [312, 34, '#c78bff']]) bloom(c, a, b, .95, k); for (const a of [-240, -60, 120, 260]) tuft(c, a, 44, 1.1, '#5fb85a');
  const hop = i => -Math.abs(Math.sin(t * 2.6 + i * 1.15)) * 13 - (born === undefined ? 0 : (1 - ease.bounce(clamp((born - .35 - i * .16) / .75, 0, 1))) * 620);
  critter(c, 'bear', -212, 10 + hop(0), 1.02, { t, mood: 'joy', pose: 'wave', seed: 1 }); critter(c, 'penguin', -98, 24 + hop(1), .86, { t, mood: 'joy', pose: 'cheer', scarf: '#ff5d73', seed: 2 }); beep(c, 20, 28 + hop(2), 1.05, { t, mood: 'joy', arms: 2.2 + Math.sin(t * 6) * .3 }); critter(c, 'bunny', 136, 24 + hop(3), .9, { t, mood: 'joy', pose: 'dance', seed: 4 }); critter(c, 'fox', 246, 8 + hop(4), .98, { t, mood: 'joy', pose: 'wave', flip: -1, seed: 5 }); rolyBall(c, -302, -2 + hop(5) * .6, 36, Math.sin(t * 1.4) * .5, { t, mood: 'joy' }); c.restore();
}

// ================================================================ the scene
let started = false;
export function home() {
  const born = clock.t + (started ? -9 : .1);
  let k = started ? 1 : 0, held = -1, bump = {}, calm = 0, rain = [], saveNote = 0, hold = 0, holdOn = false, gone = false, lay = null; const last = store.get('last', ''), pop = GAMES.map(() => ({ v: started ? 1 : 0 })), bal = { x: view.x + view.w * .3, y: 0, joy: 0 };
  const cl = [0, 1, 2, 3].map(i => ({ x: view.x + view.w * (i + .5) / 4, y: view.y + 190 + (i % 2) * 260, s: .62 + (i % 3) * .16, v: 7 + i * 2, rain: 0 })), gear = () => [view.r - 56, view.y + 56], play = () => [W / 2, 392];
  // two rows of five on a tablet held sideways, 3-2-3-2 when it is held upright
  function layout() {
    const tall = view.h > 1050, rows = tall ? [3, 2, 3, 2] : [5, 5], top = view.y + (tall ? 322 : 128), bot = view.b - (tall ? 60 : 18), dy = (bot - top) / rows.length, dx = tall ? 390 : Math.min(300, (view.w - 40) / 5), s = Math.min(dx / 236, dy / 300, 1.7); let i = 0; lay = [];
    rows.forEach((n, r) => { for (let q = 0; q < n; q++, i++) lay.push({ g: GAMES[i], x: W / 2 + (q - (n - 1) / 2) * dx, y: top + dy * (r + .5) + 34 * s + (tall ? 0 : Math.sin(i * 1.9) * 10), s }); });
  }
  const at = i => { const q = lay[i], t = clock.t; return [q.x, q.y + Math.sin(t * 1.1 + i * 1.3) * 7 + (1 - Math.min(1, pop[i].v)) * 500, q.s]; };
  function begin() { if (started) return; started = true; sfx.good(); fx.stars(play()[0], play()[1], 16); fx.confetti(36); music('map'); tween({ get v() { return k; }, set v(x) { k = x; } }, { v: 1 }, .8, 'io'); pop.forEach((p, i) => { after(.35 + i * .1, () => sfx.pop(i)); tween(p, { v: 1 }, .8, 'back', .3 + i * .1); }); after(.9, () => say(HI)); }
  function open(i) { const [x, y] = at(i); bump[i] = 1; store.set('last', GAMES[i].id); sfx.good(); fx.stars(x, y - 60, 10); ui.unpoint(); gone = true; go(() => GAMES[i].m.start(goHome), { x, y, col: GAMES[i].col, name: GAMES[i].id }); }
  const suggest = () => { let b = 0, bv = 1e9; GAMES.forEach((g, i) => { const v = (g.total ? g.done() / g.total : .5) + (g.id === last ? 1 : 0) + Math.random() * .3; if (v < bv) { bv = v; b = i; } }); return b; };
  return {
    enter() { layout(); ui.capY = () => view.b - 32; if (started) { music('map'); after(.5, () => say(pick(BACK))); } },
    resize() { layout(); },
    update(dt) {
      for (const i in bump) bump[i] = Math.max(0, bump[i] - dt * 2.4); sun.tap = Math.max(0, sun.tap - dt); bal.joy = Math.max(0, bal.joy - dt); bal.x += dt * 17; if (bal.x > view.r + 130) bal.x = view.x - 130; bal.y = (lay[0].y + lay[lay.length - 1].y) / 2 - 40 + Math.sin(clock.t * .6) * 16 - (1 - k) * 600; calm = held >= 0 || opened() ? 0 : calm + dt; saveNote = Math.max(0, saveNote - dt);
      for (const q of cl) { q.x += q.v * dt; if (q.x > view.r + 160) q.x = view.x - 160; if (q.rain > 0) { q.rain -= dt; if (Math.random() < dt * 26) rain.push({ x: q.x + rnd(-60, 60) * q.s, y: q.y + 30 * q.s, v: 0 }); } } rain.forEach(r => { r.v += 900 * dt; r.y += r.v * dt; }); rain = rain.filter(r => r.y < view.b);
      hold = holdOn ? hold + dt / 1.3 : Math.max(0, hold - dt * 3); if (hold >= 1) { hold = 0; holdOn = false; sfx.good(); openGrownups(GAMES); }
      if (started && calm > 9 && !ui.pointing && !speaking() && !gone) { calm = 0; const i = suggest(); say(TRY); ui.point([() => { const p = at(i); return [p[0], p[1] - 10]; }], 'tap'); after(4.5, () => ui.unpoint()); }
    },
    draw(c) {
      const t = clock.t, mode = timeOfDay(); heaven(c, t, mode); if (!lay) layout();
      for (const q of cl) { cloud(c, q.x, q.y, q.s, mode === 'night' ? .3 : .9, 1); if (q.rain > 0) { c.fillStyle = INK; for (const e of [-1, 1]) circ(c, q.x + e * 13 * q.s, q.y + 2, 4 * q.s, INK); c.strokeStyle = INK; c.lineWidth = 3 * q.s; c.beginPath(); c.arc(q.x, q.y + 6 * q.s, 8 * q.s, .3, Math.PI - .3); c.stroke(); } } c.strokeStyle = '#5cb8ff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (const r of rain) { c.moveTo(r.x, r.y); c.lineTo(r.x, r.y + 10); } c.stroke();
      if (k > .3) balloon(c, bal.x, bal.y, .74 * lay[0].s, t, bal.joy > 0);
      seaOfClouds(c, t, mode === 'night' ? .34 : .95, view.b - 4);
      if (k > 0) lay.forEach((q, i) => {
        if (pop[i].v <= 0) return; const [x, y, s] = at(i), b = bump[i] || 0, press = held === i ? .95 : 1; oval(c, x, y + 172 * s, 74 * s, 12 * s, 'rgba(40,60,120,.13)'); c.save(); c.translate(x, y); c.scale(s * press * (1 + Math.sin(b * 9) * b * .08), s * press * (1 - Math.sin(b * 9) * b * .06)); if (q.g.id === last) glow(c, 0, -30, 150, '#fff6b0', .55 + Math.sin(t * 3) * .12);
        grown(c, q.g, t, true); put(c, isle(q.g), 0, 52); c.save(); c.translate(0, -66); c.scale(.94, .94); q.g.m.badge(c, t + i * .7); c.restore(); grown(c, q.g, t, false); put(c, signs(q.g), 0, 62); if (q.g.total && q.g.done() >= q.g.total) crown(c, -107, 35, 32, t + i, -.42); const d = q.g.total ? q.g.done() : 0; if (d) { put(c, sprite('tally', 74, 40, z => { roundPath(z, -32, -15, 64, 30, 15); z.fillStyle = '#fff'; z.fill(); }, 1.3), 0, 98); fxStar(c, -15, 98, 11); text(c, d, 12, 98, 21, { col: '#6a4a00' }); } c.restore();
      });
      const u = 1 - k; if (u > .01) { cast(c, W / 2, 640 + k * 560, 1, t, t - born); const p = play(), r = 74 * (1 + Math.sin(t * 3.4) * .045) * Math.min(1, u * 1.6); glow(c, p[0], p[1], 170 * u, '#ffffff', .75); circ(c, p[0], p[1] + 8, r, '#2f8f4c'); circ(c, p[0], p[1], r, '#4ecb71'); oval(c, p[0] - r * .3, p[1] - r * .55, r * .32, r * .15, 'rgba(255,255,255,.5)', -.5); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineJoin = 'round'; c.lineWidth = r * .16; c.beginPath(); c.moveTo(p[0] - r * .24, p[1] - r * .38); c.lineTo(p[0] + r * .42, p[1]); c.lineTo(p[0] - r * .24, p[1] + r * .38); c.closePath(); c.fill(); c.stroke(); }
      title(c, 'Wonder Islands', W / 2, lerp(view.h > 1050 ? 120 : 190, view.y + (view.h > 1050 ? 226 : 64), k), lerp(102, view.h > 1050 ? 98 : 70, k), t, null, t - born);
      const p = gear(), a = .8; circ(c, p[0], p[1] + 3, 30, 'rgba(40,30,90,.25)'); circ(c, p[0], p[1], 30, 'rgba(255,255,255,.9)'); gearIcon(c, p[0], p[1], .55, '#7a6fae'); if (hold > 0) { c.lineWidth = 8; c.strokeStyle = '#4ecb71'; c.beginPath(); c.arc(p[0], p[1], 36, -TAU / 4, -TAU / 4 + TAU * Math.min(1, hold)); c.stroke(); } if (pwa.state === 'ready') { circ(c, p[0] + 21, p[1] + 21, 11, '#fff'); circ(c, p[0] + 21, p[1] + 21, 9, '#2fae5a'); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0] + 17, p[1] + 21); c.lineTo(p[0] + 20, p[1] + 25); c.lineTo(p[0] + 26, p[1] + 17); c.stroke(); } else if (pwa.state === 'saving' && pwa.total) { c.globalAlpha = a; c.lineWidth = 6; c.strokeStyle = 'rgba(40,30,90,.2)'; c.beginPath(); c.arc(p[0], p[1], 36, 0, TAU); c.stroke(); c.strokeStyle = '#ffb52e'; c.beginPath(); c.arc(p[0], p[1], 36, -TAU / 4, -TAU / 4 + TAU * pwa.done / pwa.total); c.stroke(); c.globalAlpha = 1; }
      if (hint > 0) note(c, 'Grown-ups: press and hold', p[0] - 48, p[1], Math.min(1, hint)); hint = Math.max(0, hint - clock.dt);
      if (u > .5 && !installed() && pwa.state !== 'none') note(c, 'Grown-ups: hold the gear to install', p[0] - 48, p[1], 1);
    },
    down(p) {
      calm = 0; const g = gear(); if (Math.hypot(p.x - g[0], p.y - g[1]) < 46) { holdOn = true; return; } if (!started) return; held = -1; lay.forEach((q, i) => { const [x, y, s] = at(i); if (Math.abs(p.x - x) < 112 * s && p.y > y - 150 * s && p.y < y + 122 * s) held = i; }); if (held >= 0) sfx.pop(held % 8);
    },
    move(p) { if (holdOn && p.moved > 60) holdOn = false; },
    up(p) {
      if (holdOn) { holdOn = false; if (hold < 1) { hint = 3; say(HOLD); } return; } if (!started) { begin(); return; } const i = held; held = -1; if (i >= 0) { const [x, y, s] = at(i); if (Math.abs(p.x - x) < 150 * s && Math.abs(p.y - y + 10) < 190 * s) open(i); return; }
      if (Math.hypot(p.x - view.x - 112, p.y - view.y - 112) < 80) { sun.tap = 1.4; if (timeOfDay() === 'night') sfx.snore(); else sfx.giggle(); fx.stars(view.x + 112, view.y + 112, 8); return; }
      if (Math.hypot(p.x - bal.x, p.y - bal.y + 50) < 110) { bal.joy = 1.6; cry('bear'); fx.hearts(bal.x, bal.y - 60, 5); return; } for (const q of cl) if (Math.abs(p.x - q.x) < 100 * q.s && Math.abs(p.y - q.y) < 60 * q.s) { q.rain = 1.6; sfx.drip(); after(.3, () => sfx.drip()); after(.7, () => sfx.drip()); return; }
    },
    test: { at, open, begin, get lay() { return lay; }, get started() { return started; }, gear }
  };
}
let hint = 0;
function note(c, s, x, y, a) { c.globalAlpha = a; const w = s.length * 12.4 + 34; c.fillStyle = 'rgba(43,37,80,.86)'; roundPath(c, x - w, y - 21, w, 42, 21); c.fill(); text(c, s, x - w / 2, y, 22, { col: '#fff', max: w - 30 }); c.globalAlpha = 1; }
function fxStar(c, x, y, r) { put(c, sprite('tstar', 40, 40, q => { q.fillStyle = '#ffb52e'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, k = i % 2 ? 8 : 16; q.lineTo(Math.cos(a) * k, Math.sin(a) * k); } q.closePath(); q.fill(); q.lineJoin = 'round'; q.lineWidth = 4; q.strokeStyle = '#ffb52e'; q.stroke(); }, 1.5), x, y, r / 16); }
export const goHome = () => go(() => home(), { col: '#5bc4f5', name: 'home' });
export const skipTitle = () => { started = true; };
export { wait, H, shade };
