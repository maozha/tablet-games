// Treehouse School - eight little lessons you play with your hands: science, art, nature, weather, feelings, stories, shapes and music.
import { TAU, INK, clamp, lerp, rnd, irnd, pick, shuffle, clay, pen, sprite, put, shade, glow, circ, oval, light, dark, mix, alpha, text, title, rr, rrPath, svg, miniFace, starPath, vgrad } from '../core/draw.js';
import { W, view, clock, tween, wait, after, go, kill } from '../core/engine.js';
import { ui, fx, icon, pips } from '../core/ui.js';
import { critter, head, zzz } from '../core/critters.js';
import { prop } from '../core/props.js';
import { pic, shadowPic, isBeast } from '../core/pics.js';
import { sfx, say, cry, music, musicLevel, mouth, speaking } from '../core/audio.js';
import { sky, clouds, backdrop, hill, tree, sunFace, bush, water } from '../core/scenery.js';
import { markDone, progress } from '../core/levels.js';
import { gearOf } from '../core/gear.js';

export const ID = 'school';
const COLS = ['#ff5d73', '#ff9b38', '#ffc42e', '#4ecb71', '#26bdb0', '#46a6f5', '#8f6cf5', '#ff83bd'];
const YES = ['Yes!', 'That is right!', 'Well done!', 'Super!', 'You got it!'];

// ---------------------------------------------------------------- rooms
function room(c, key, wall, floor, extra) {
  backdrop(c, 'room' + key, q => {
    q.fillStyle = vgrad(q, view.y, 640, light(wall, .25), wall); q.fillRect(view.x - 2, view.y - 2, view.w + 4, view.h + 4);
    q.lineWidth = 3; q.strokeStyle = alpha(dark(wall, .4), .16); for (let x = Math.floor(view.x / 96) * 96; x < view.r; x += 96) { q.beginPath(); q.moveTo(x, view.y); q.lineTo(x, 640); q.stroke(); }
    q.fillStyle = vgrad(q, 640, view.b, light(floor, .12), dark(floor, .1)); q.fillRect(view.x - 2, 640, view.w + 4, view.b - 638); q.fillStyle = dark(floor, .2); q.fillRect(view.x - 2, 636, view.w + 4, 12); q.strokeStyle = alpha(dark(floor, .5), .22); for (let y = 684; y < view.b; y += 40) { q.beginPath(); q.moveTo(view.x, y); q.lineTo(view.r, y); q.stroke(); }
    const y0 = view.y + 96; q.strokeStyle = '#fff'; q.lineWidth = 4; q.beginPath(); q.moveTo(view.x, y0 - 20); for (let x = view.x; x <= view.r + 80; x += 160) q.quadraticCurveTo(x + 80, y0 + 26, x + 160, y0 - 20); q.stroke();
    for (let x = view.x + 20, i = 0; x < view.r; x += 53.3, i++) { const u = (((x - view.x) % 160) / 160), y = y0 - 20 + Math.sin(u * Math.PI) * 23; q.fillStyle = COLS[i % 8]; q.beginPath(); q.moveTo(x - 15, y); q.lineTo(x + 15, y); q.lineTo(x, y + 30); q.closePath(); q.fill(); }
    if (extra) extra(q);
  });
}
const panel = (c, x, y, w, h, col, r) => { rr(c, x - w / 2, y - h / 2 + 8, w, h, r || 32, 'rgba(50,30,90,.2)'); rr(c, x - w / 2, y - h / 2, w, h, r || 32, col || '#fffaf0'); };
function cardBox(c, size, col) { put(c, sprite('scard' + size + (col || ''), size + 30, size + 36, q => { shade(q, 0, size / 2 + 4, size * .5, 10, .3); rr(q, -size / 2, -size / 2 + 7, size, size, size * .2, dark(col || '#e6efff', .22)); clay(q, rrPath(-size / 2, -size / 2, size, size, size * .2), col || '#e6efff', [-size / 2, -size / 2, size, size], { d: 3, k: .5 }); }, 1), 0, 0); }

// The owl who runs the school.
const teacher = (c, x, y, s, o) => critter(c, 'owl', x, y, s, Object.assign({ fit: 'cloak#6a5af0', hat: 'gradcap', glasses: 'roundglasses', gear: gearOf(ID) }, o));
// ---------------------------------------------------------------- one lesson = a few rounds, then a party
function lesson(home, L) {
  const n0 = LESSONS.indexOf(L), rounds = L.deal(), S = { k: 0, n: rounds.length }; let cur = null, busy = true; const fade = { a: 0, s: .9 };
  function next() { cur = L.round(rounds[S.k], done, S.k, S); fade.a = 0; fade.s = .92; tween(fade, { a: 1, s: 1 }, .4, 'back'); busy = false; if (cur.say) wait(.25).then(() => say(cur.say)); }
  let ending = false;
  async function done(line, hold) {
    if (ending) return; ending = true; await say(line === undefined ? YES[S.k % YES.length] : line); await wait(hold || .5); S.k++; ending = false;
    if (S.k < S.n) { busy = true; if (!L.keep) await tween(fade, { a: 0 }, .22, 'in'); next(); return; }
    markDone(ID, n0); const o = { title: 'Hooray!', say: L.bye, draw(c, t, mood) { if (L.who && L.who !== 'owl') critter(c, L.who, 176, 146, 1.12, { t: t + .4, mood: 'joy', pose: 'dance', hat: L.hat, seed: 1 }); teacher(c, L.who && L.who !== 'owl' ? -74 : 0, 146, 1.5, { t, mood, pose: 'dance' }); }, again: () => go(() => lesson(home, L), { col: L.col, name: ID }), map: () => openHub(home) }; if (n0 < LESSONS.length - 1) o.next = () => go(() => lesson(home, LESSONS[n0 + 1]), { col: LESSONS[n0 + 1].col, name: ID }); ui.party(o);
  }
  return {
    enter() { music('school'); ui.corner(() => openHub(home), { icon: 'back', repeat: () => { if (cur) say(cur.again || cur.say); } }); (async () => { await wait(.4); if (L.hi) await say(L.hi); next(); })(); },
    update(dt) { if (cur && cur.update) cur.update(dt); },
    draw(c) { const t = clock.t; L.back(c, t, S); if (cur) { c.save(); c.globalAlpha = L.keep ? 1 : clamp(fade.a, 0, 1); if (!L.keep) { c.translate(W / 2, 420); c.scale(fade.s, fade.s); c.translate(-W / 2, -420); } cur.draw(c, t); c.restore(); } if (S.n > 1) pips(c, S.n, S.k, W / 2, view.b - 26, '#ffb52e'); },
    down(p) { if (cur && !busy && cur.down) cur.down(p); }, move(p) { if (cur && !busy && cur.move) cur.move(p); }, up(p) { if (cur && !busy && cur.up) cur.up(p); },
    test: { get step() { return cur && !busy && !ending && cur.step ? cur.step() : null; }, get k() { return S.k; }, S }
  };
}
// Pick-one cards.
function choose(list, y, size, gap, good, o) {
  o = o || {}; const n = list.length, cs = list.map((q, i) => Object.assign({ x: (o.x || W / 2) + (i - (n - 1) / 2) * (size + gap), y, sc: 0, sh: 0, off: 0 }, q)); let over = false, miss = 0; cs.forEach((q, i) => tween(q, { sc: 1 }, .4, 'back', .15 + i * .09));
  return {
    cs, draw(c, t) { for (const q of cs) { c.save(); if (q.off) c.globalAlpha *= .3; c.translate(q.x + Math.sin(q.sh * 20) * q.sh * 14, q.y); c.scale(q.sc, q.sc); cardBox(c, size, q.good ? '#c9f7c0' : miss > 1 && q.ok ? '#fff2a8' : ''); q.draw(c, size * .82, t); c.restore(); } },
    tap(p) { if (over) return false; const q = cs.find(k => !k.off && Math.abs(p.x - k.x) < size / 2 + gap / 2 && Math.abs(p.y - k.y) < size / 2 + 12); if (!q) return false; if (q.ok) { over = true; q.good = 1; sfx.good(); fx.stars(q.x, q.y, 10); tween(q, { sc: 1.16 }, .16).then(() => tween(q, { sc: 1 }, .4, 'elastic')); good(q); } else { miss++; q.off = 1; q.sh = 1; tween(q, { sh: 0 }, .5, 'lin'); sfx.no(); if (o.bad) o.bad(q); else say('Hmm, not that one. Try again!'); } return true; },
    step() { const q = cs.find(k => k.ok); return over ? null : [q.x, q.y]; }
  };
}
// Things you can drag. Each: { x, y, r, draw(c, t, held) }; drop(it, x, y) decides what happens.
function dragger(items, drop, o) {
  o = o || {}; let h = null; items.forEach((q, i) => { q.hx = q.x; q.hy = q.y; q.sc = 0; tween(q, { sc: 1 }, .4, 'back', .1 + i * .07); });
  return {
    items, get held() { return h; }, back(q) { tween(q, { x: q.hx, y: q.hy }, .35, 'back'); },
    draw(c, t) { for (const q of items) if (q !== h && !q.gone) { c.save(); c.translate(q.x, q.y); c.scale(q.sc, q.sc); q.draw(c, t, false); c.restore(); } if (h) { shade(c, h.x, h.y + 60, 44, 12, .2); c.save(); c.translate(h.x, h.y); c.scale(1.12, 1.12); c.rotate(Math.sin(t * 8) * .05); h.draw(c, t, true); c.restore(); } },
    down(p) { const q = items.filter(k => !k.done && !k.gone).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (!q || Math.hypot(q.x - p.x, q.y - p.y) > (q.r || 64) + 10) return false; kill(q); q.sc = 1; h = q; q.pid = p.id; q.dx = q.x - p.x; q.dy = q.y - p.y; sfx.pick(); if (o.pick) o.pick(q); return true; },
    move(p) { if (h && h.pid === p.id) { h.x = p.x + h.dx * .4; h.y = p.y + h.dy * .4 - 16; } },
    up(p) { if (!h || h.pid !== p.id) return; const q = h; h = null; if (p.moved < 14 && o.tap) { q.x = q.hx; q.y = q.hy; o.tap(q); return; } if (!drop(q, q.x, q.y)) { sfx.drop(); tween(q, { x: q.hx, y: q.hy }, .35, 'back'); } }
  };
}

// ================================================================ 1. Sink or float
const FLOAT = [['rubberduck', 1], ['rock', 0], ['apple', 1], ['key', 0], ['leaf', 1], ['spoon', 0], ['watermelon', 1, 'Wow! A big watermelon floats!'], ['coin', 0], ['beachball', 1], ['grapes', 0, 'Surprise! Little grapes sink!'], ['log', 1, 'Heavy wood floats! Boats can be made of wood.'], ['anchor', 0, 'The anchor sinks. That is how it stops a ship!'], ['feather', 1], ['magnet', 0], ['orange', 1, 'An orange floats. Its peel is full of tiny air bubbles!'], ['candle', 1], ['egg', 0], ['ice', 1, 'Ice floats on the water, just like an iceberg!'], ['bell', 0], ['boat', 1]];
const sink = {
  name: 'Sink or float', col: '#2fa4e7', who: 'frog', hi: 'Will it sink, or will it float? Guess first!', bye: 'What a splash! You are a great scientist!', keep: 1,
  icon: (c, s) => { circ(c, 0, 0, s * .46, '#bfeaff'); c.save(); c.beginPath(); c.arc(0, 0, s * .46, 0, TAU); c.clip(); c.fillStyle = '#4db8ff'; c.fillRect(-s, s * .06, s * 2, s); c.restore(); prop(c, 'rubberduck', 0, -s * .06, s * .62); },
  deal() { const a = shuffle(FLOAT.filter(q => q[1])).slice(0, 3), b = shuffle(FLOAT.filter(q => !q[1])).slice(0, 3); return shuffle(a.concat(b)); },
  back(c, t, S) {
    room(c, 'sink', '#a9dcf2', '#e0b27c'); S.in = S.in || [];
    const x0 = 332, x1 = 868, y1 = 706, yw = 396; rr(c, x0 - 22, y1 - 8, x1 - x0 + 44, 40, 14, '#9a6440'); rr(c, x0 - 22, y1 - 14, x1 - x0 + 44, 30, 14, '#c98d58');
    c.save(); c.beginPath(); c.rect(x0, 300, x1 - x0, y1 - 300); c.clip(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x0, 300, 600, 500);
    c.fillStyle = vgrad(c, yw, y1, '#7fd4ff', '#3a9de8'); c.beginPath(); c.moveTo(x0, y1); for (let x = x0; x <= x1; x += 12) c.lineTo(x, yw + Math.sin(x / 40 + t * 2) * 4 + (S.wob || 0) * Math.sin(x / 26 + t * 12) * 9); c.lineTo(x1, y1); c.fill();
    c.fillStyle = '#f3d9a0'; c.beginPath(); c.moveTo(x0, y1); for (let x = x0; x <= x1; x += 20) c.lineTo(x, y1 - 24 + Math.sin(x / 50) * 6); c.lineTo(x1, y1); c.fill();
    for (const [x, h, k] of [[372, 90, 0], [398, 60, 1], [826, 100, 2]]) { c.strokeStyle = '#3fbf7f'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y1 - 14); c.quadraticCurveTo(x + Math.sin(t * 1.4 + k) * 16, y1 - 14 - h * .5, x + Math.sin(t * 1.4 + k + 1) * 14, y1 - 14 - h); c.stroke(); }
    const fxx = 600 + Math.sin(t * .5) * 190; c.save(); c.translate(fxx, 590 + Math.sin(t) * 22); c.scale(Math.cos(t * .5) > 0 ? 1 : -1, 1); prop(c, 'fish', 0, 0, 62, 0); c.restore();
    for (const o of S.in) { const y = o.f ? yw - 4 + Math.sin(t * 2 + o.x) * 5 : o.y; pic(c, o.k, o.x, y + (o.f ? o.y : 0), 92, { rot: o.f ? Math.sin(t * 1.6 + o.x) * .1 : o.r }); }
    c.fillStyle = 'rgba(70,170,235,.3)'; c.fillRect(x0, yw + 6, 600, 400); c.restore();
    c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, 306); c.lineTo(x0, y1 - 4); c.lineTo(x1, y1 - 4); c.lineTo(x1, 306); c.stroke(); c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.moveTo(x0 + 26, 430); c.lineTo(x0 + 26, 640); c.stroke();
  },
  round([k, f, wow], done, i, S) {
    const o = { y: 60, a: 0, sc: 1, guess: -1 }; let busy = false; tween(o, { y: 226 }, .7, 'back'); const X = 470 + (i * 157) % 270; S.wob = 0;
    const opt = [{ x: 172, f: 1 }, { x: 1028, f: 0 }]; opt.forEach(q => { q.sc = 0; tween(q, { sc: 1 }, .4, 'back', .3); });
    async function go1(g) {
      if (busy) return; busy = true; o.guess = g; sfx.good(); await say(g ? 'You think it floats. Let us see!' : 'You think it sinks. Let us see!'); sfx.fall(); await tween(o, { y: 392 }, .34, 'in'); sfx.splash(); fx.splash(X, 392, 22); S.wob = 1; tween(S, { wob: 0 }, 1.4);
      const it = { k, x: X, y: 0, f, r: rnd(-.5, .5) }; if (f) { it.y = 60; S.in.push(it); o.a = 1; await tween(it, { y: 0 }, 1.1, 'elastic'); } else { it.y = 400; S.in.push(it); o.a = 1; for (let b = 0; b < 8; b++) after(b * .14, () => { sfx.bubble(); fx.add({ x: X + rnd(-20, 20), y: it.y - 20, vy: -110, life: .9, size: rnd(6, 11), kind: 'ring', col: '#ffffff' }); }); await tween(it, { y: 652 - (i % 2) * 8 }, 1.3, 'in'); sfx.land(); }
      if (g === f) { fx.stars(X, f ? 380 : 620, 14); sfx.good(); } await done(wow || (g === f ? (f ? 'It floats! You were right!' : 'It sinks! You were right!') : f ? 'It floats! Now we know!' : 'It sinks! Now we know!'), .5);
    }
    return {
      say: i ? 'Sink or float? What do you think?' : 'What do you think? Will it float, or will it sink?',
      draw(c, t) {
        if (!o.a) { c.strokeStyle = '#8a7aa8'; c.lineWidth = 5; c.beginPath(); c.moveTo(X, view.y); c.lineTo(X, o.y - 50); c.stroke(); pic(c, k, X, o.y + Math.sin(t * 2) * 3, 122, { rot: Math.sin(t * 1.4) * .05 }); }
        for (const q of opt) { const on = o.guess === q.f; c.save(); c.translate(q.x, 480); c.scale(q.sc * (on ? 1.08 : 1), q.sc * (on ? 1.08 : 1)); if (o.guess >= 0 && !on) c.globalAlpha = .4; cardBox(c, 220, on ? '#c9f7c0' : '#ffffff'); c.save(); c.beginPath(); c.rect(-88, -88, 176, 130); c.clip(); c.fillStyle = '#e4f7ff'; c.fillRect(-88, -88, 176, 130); c.fillStyle = '#6cc6ff'; c.beginPath(); c.moveTo(-88, 60); for (let x = -88; x <= 88; x += 8) c.lineTo(x, -28 + Math.sin(x / 14 + t * 2.4) * 4); c.lineTo(88, 60); c.fill(); const y = q.f ? -36 + Math.sin(t * 2.4) * 4 : 14; circ(c, 0, y, 25, '#ff7a59'); circ(c, -8, y - 8, 7, 'rgba(255,255,255,.6)'); c.restore(); icon(c, q.f ? 'up' : 'down', 0, 72, 46, q.f ? '#2fae5e' : '#e0533f'); c.restore(); }
      },
      down(p) { for (const q of opt) if (Math.abs(p.x - q.x) < 116 && Math.abs(p.y - 480) < 120) go1(q.f); }, step: () => (busy ? null : { tap: [opt[f ? 0 : 1].x, 480] })
    };
  }
};

// ================================================================ 2. Colour lab
const PAINT = { red: '#f2394d', yellow: '#ffd21f', blue: '#2f7df0', white: '#ffffff', black: '#3b3654' };
const MIX = { 'red+yellow': ['orange', '#ff8f1f'], 'blue+yellow': ['green', '#3fbf55'], 'blue+red': ['purple', '#8a4fd8'], 'red+white': ['pink', '#ff9ab8'], 'blue+white': ['light blue', '#8fc4ff'], 'black+white': ['grey', '#a3a2b8'], 'white+yellow': ['light yellow', '#fff0a0'], 'black+red': ['dark red', '#8f2038'], 'black+blue': ['dark blue', '#25397f'], 'black+yellow': ['dark yellow', '#a08a20'] };
const mixOf = (a, b) => (a === b ? [a, PAINT[a]] : MIX[[a, b].sort().join('+')]);
const PAINTJOBS = [['orange', 'fish', 'The fish lost its colour! Can you make orange?'], ['green', 'frog', 'The frog lost its colour! Can you make green?'], ['purple', 'grapes', 'The grapes lost their colour! Can you make purple?'], ['pink', 'pig', 'The pig lost its colour! Can you make pink?'], ['light blue', 'elephant', 'The elephant lost its colour! Can you make light blue?'], ['orange', 'carrot', 'The carrot lost its colour! Can you make orange?'], ['green', 'cactus', 'The cactus lost its colour! Can you make green?'], ['purple', 'octopus', 'The octopus lost its colour! Can you make purple?'], ['grey', 'mouse', 'The mouse lost its colour! Can you make grey?']];
const paint = {
  name: 'Colour lab', col: '#ff7a9a', who: 'panda', hi: 'Welcome to the colour lab! Two colours make a new one.', bye: 'So many colours! You are a real artist!',
  icon: (c, s) => { circ(c, -s * .16, s * .1, s * .27, '#ffd21f'); circ(c, s * .16, s * .1, s * .27, '#2f7df0'); circ(c, 0, -s * .18, s * .27, '#f2394d'); circ(c, 0, 0, s * .12, '#fff'); },
  deal() { const a = PAINTJOBS; return [pick([a[0], a[5]]), pick([a[1], a[6]]), pick([a[2], a[7]]), a[3], pick([a[4], a[8]])]; },
  back(c) { room(c, 'paint', '#ffd9e4', '#d9a877', q => { for (const [x, y, r, k] of [[150, 300, 50, '#ffd21f'], [1080, 250, 62, '#8fc4ff'], [1010, 420, 26, '#ff9ab8'], [205, 420, 30, '#8a4fd8']]) { circ(q, x, y, r, alpha(k, .35)); circ(q, x + r, y + r * .6, r * .4, alpha(k, .35)); circ(q, x - r * .9, y + r * .7, r * .3, alpha(k, .35)); } }); },
  round([want, who, line], done, i) {
    const tubs = (i < 3 ? ['red', 'yellow', 'blue'] : ['red', 'yellow', 'blue', 'white', 'black']).map((k, j, a) => ({ k, x: W / 2 + (j - (a.length - 1) / 2) * 156, y: 668, sc: 1 })), pot = { a: null, b: null, u: 0, spin: 0, col: null }, got = { u: 0 }; let busy = false, tries = 0; const fly = [];
    async function pour(q) {
      if (busy || (pot.a && pot.b)) return; busy = true; q.sc = 1.2; tween(q, { sc: 1 }, .4, 'elastic'); sfx.pop(1); const f = { k: q.k, u: 0, x: q.x }; fly.push(f); await tween(f, { u: 1 }, .45, 'lin'); fly.splice(fly.indexOf(f), 1); sfx.plop(); fx.splash(W / 2, 420, 10, PAINT[q.k]); say(q.k, { quiet: true });
      if (!pot.a) { pot.a = q.k; busy = false; return; } pot.b = q.k; await wait(.35); sfx.bubble(); for (let j = 0; j < 5; j++) after(j * .2, () => sfx.bubble()); tween(pot, { spin: 12 }, 1.4, 'io'); await tween(pot, { u: 1 }, 1.4, 'io'); const r = mixOf(pot.a, pot.b); pot.col = r[1];
      if (r[0] === want) { sfx.sparkle(); fx.stars(W / 2, 400, 16); await tween(got, { u: 1 }, .8, 'back'); if (isBeast(who)) cry(who); else sfx.good(); fx.burst(W / 2, 220, { n: 20, cols: [r[1], light(r[1], .5)] }); done('Hooray! ' + cap(pot.a) + ' and ' + pot.b + ' make ' + want + '!', .7); return; }
      tries++; await say(pot.a === pot.b ? 'That is still ' + r[0] + '. Try two different colours!' : 'You made ' + r[0] + '! We need ' + want + '. Try again!'); sfx.flush(); await tween(pot, { u: 0 }, .3); pot.a = pot.b = null; pot.spin = 0; busy = false;
    }
    const ans = Object.keys(MIX).find(k => MIX[k][0] === want).split('+');
    return {
      say: line,
      draw(c, t) {
        const X = W / 2; panel(c, X, 232, 300, 236, '#fffaf0', 40); if (got.u < 1) shadowPic(c, who, X, 226, 176, '#d3cde4'); if (got.u > 0) { c.save(); c.translate(X, 226); c.scale(got.u, got.u); c.rotate(Math.sin(t * 5) * .06); pic(c, who, 0, 0, 176, { t, mood: 'joy' }); c.restore(); }
        circ(c, X + 146, 146, 34, '#fff'); circ(c, X + 146, 146, 27, MIX[Object.keys(MIX).find(k => MIX[k][0] === want)][1]);
        const A = pot.a ? PAINT[pot.a] : null, B = pot.b ? PAINT[pot.b] : null, M = pot.b ? mixOf(pot.a, pot.b)[1] : null; shade(c, X, 596, 170, 24, .3);
        put(c, sprite('pot', 340, 230, q => { const P = pen(q); P.p('M -140 -70 C -140 60 -90 100 0 100 C 90 100 140 60 140 -70 Z', '#5b6fae').e(0, -70, 144, 34, '#7488c8').fe(0, -68, 124, 25, '#39457a').e(-150, -30, 14, 24, '#7488c8').e(150, -30, 14, 24, '#7488c8'); }, 1), X, 500);
        if (A) { c.save(); c.beginPath(); c.ellipse(X, 432, 122, 24, 0, 0, TAU); c.clip(); c.fillStyle = B ? mix(A, M, pot.u) : A; c.fillRect(X - 130, 400, 260, 70); if (B && pot.u < 1) { c.translate(X, 432); c.scale(1, .2); c.rotate(pot.spin); c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.rotate(TAU / 3); c.strokeStyle = mix(B, M, pot.u); c.lineWidth = 34; c.beginPath(); for (let a = 0; a < 5; a += .3) { const r = 10 + a * 24; if (a) c.lineTo(Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(r, 0); } c.stroke(); } } c.restore(); oval(c, X - 60, 426, 20, 5, 'rgba(255,255,255,.4)'); }
        if (B && pot.u < 1) { const a = pot.spin; c.save(); c.translate(X + Math.cos(a) * 70, 428 + Math.sin(a) * 12); c.rotate(.3); prop(c, 'spoon', 0, -56, 150, Math.PI); c.restore(); put(c, sprite('potlip', 340, 230, q => pen(q).p('M -140 -58 C -110 -30 110 -30 140 -58 C 138 60 90 100 0 100 C -90 100 -138 60 -140 -58 Z', '#5b6fae'), 1), X, 500); }
        for (const q of [0, 1]) { const k = q ? pot.b : pot.a; circ(c, X - 36 + q * 72, 536, 26, 'rgba(255,255,255,.35)'); if (k) circ(c, X - 36 + q * 72, 536, 21, PAINT[k]); } text(c, '+', X, 536, 30, { col: '#fff' });
        for (const q of tubs) { const hintOn = tries > 1 && !busy && (pot.a ? q.k === ans[ans[0] === pot.a ? 1 : 0] : ans.indexOf(q.k) >= 0); c.save(); c.translate(q.x, q.y); if (hintOn) glow(c, 0, 0, 100, '#ffe45c', .6 + .3 * Math.sin(t * 6)); c.scale(q.sc, q.sc); put(c, sprite('tub' + q.k, 140, 150, z => { const P = pen(z); shade(z, 0, 58, 60, 12, .35); P.p('M -52 -32 L 52 -32 L 42 56 C 30 64 -30 64 -42 56 Z', '#f4f6ff').e(0, -32, 54, 17, '#dfe5f7').fe(0, -31, 46, 12, PAINT[q.k]).r(-36, -8, 72, 40, 12, PAINT[q.k], { k: .7 }).p('M 28 -26 C 44 -26 44 6 34 6 C 26 6 28 -8 28 -26 Z', PAINT[q.k]); }), 0, 0); c.restore(); }
        for (const f of fly) { const x = lerp(f.x, X, f.u), y = lerp(620, 420, f.u) - Math.sin(f.u * Math.PI) * 170; circ(c, x, y, 24, PAINT[f.k]); circ(c, x - 7, y - 8, 6, 'rgba(255,255,255,.6)'); }
      },
      down(p) { const q = tubs.find(k => Math.hypot(k.x - p.x, k.y - p.y) < 76); if (q) pour(q); }, step: () => (busy || got.u ? null : { tap: [tubs.find(q => q.k === (pot.a ? ans[1] : ans[0])).x, 668] })
    };
  }
};
const cap = s => s[0].toUpperCase() + s.slice(1);

// ================================================================ 3. Animal friends: homes and food
const HOMES = [['bird', 'nest'], ['bee', 'hive'], ['dog', 'doghouse'], ['fish', 'pond'], ['bear', 'cave'], ['spider', 'web'], ['owl', 'tree']], FOODS = [['bunny', 'carrot'], ['monkey', 'banana'], ['mouse', 'cheese'], ['dog', 'bone'], ['panda', 'bamboo'], ['bear', 'honey'], ['penguin', 'fish'], ['cat', 'milk'], ['giraffe', 'leaf']];
const homes = {
  name: 'Animal friends', col: '#4eb85c', who: 'bunny', hi: 'The animals need your help!', bye: 'All the animals say thank you!',
  icon: (c, s) => { prop(c, 'nest', 0, s * .18, s * .72); prop(c, 'bird', 0, -s * .14, s * .5); },
  deal() { const h = shuffle(HOMES), f = shuffle(FOODS); return [{ m: 0, s: h.slice(0, 3) }, { m: 1, s: f.slice(0, 3) }, { m: 0, s: h.slice(3, 7) }, { m: 1, s: f.slice(3, 7) }]; },
  back(c, t) { backdrop(c, 'sch-mead', q => { sky(q, '#7fd8ff', '#d7f5ff', '#f4ffe9'); hill(q, 330, 30, 230, '#a9e2a0', 1); hill(q, 430, 24, 170, '#8ad884', 2.6); for (const [x, y, s, k] of [[90, 420, .8, 0], [1110, 410, .8, 0], [240, 430, .5, 1], [980, 420, .5, 1]]) tree(q, x, y, s, k); hill(q, 520, 14, 200, '#79d272', .4); }); sunFace(c, view.r - 190, view.y + 110, 40, t); clouds(c, t, 4, 40, 170, .9, 7); },
  round({ m, s }, done) {
    // m 0: drag animals to their homes. m 1: drag food to hungry animals.
    const n = s.length, gx = Math.min(270, 1000 / n), top = shuffle(s).map((q, i) => ({ a: q[0], b: q[1], x: W / 2 + (i - (n - 1) / 2) * gx, y: 330, full: 0, happy: 0 })); let left = n;
    const D = dragger(shuffle(s).map((q, i) => ({ a: q[0], b: q[1], x: W / 2 + (i - (n - 1) / 2) * gx, y: 628, r: 74, draw(c, t, held) { const w = m ? q[1] : q[0]; pic(c, w, 0, 0, m ? 110 : 124, { t, mood: held ? 'surprised' : 'happy' }); } })), (q, x, y) => {
      const h = top.find(k => !k.full && Math.hypot(k.x - x, k.y - y) < 118); if (!h) return false;
      if ((m ? h.b === q.b : h.a === q.a)) { h.full = 1; q.gone = 1; if (m) { sfx.crunch(); after(.35, () => cry(h.a)); } else { sfx.good(); cry(isBeast(q.a) ? q.a : q.a === 'bee' ? 'bee' : q.a === 'bird' ? 'bird' : 'mouse'); } h.u = 0; tween(h, { u: 1 }, .6, 'elastic'); fx.hearts(h.x, h.y - 60, 5); if (--left === 0) wait(.7).then(() => done(m ? 'Yum yum! Nobody is hungry now!' : 'Everybody is home!')); return true; }
      h.no = 1; tween(h, { no: 0 }, .6, 'lin'); sfx.no(); say(m ? 'No thank you! I do not eat that.' : 'Hmm, that is not my home.'); return false;
    });
    return {
      say: m ? 'Who eats what? Bring everyone some food.' : 'Who lives where? Take everyone home.',
      draw(c, t) {
        for (const h of top) { const x = h.x + Math.sin((h.no || 0) * 22) * (h.no || 0) * 12; shade(c, x, 432, 96, 18, .28); circ(c, x, 330, 112, 'rgba(255,255,255,.55)'); if (D.held && !h.full) { c.lineWidth = 6; c.setLineDash([12, 12]); c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, 330, 106, 0, TAU); c.stroke(); c.setLineDash([]); }
          if (m) { const near = D.held && Math.hypot(D.held.x - h.x, D.held.y - h.y) < 170 && !h.full; pic(c, h.a, x, 330, 160, { t, mood: h.full ? 'yum' : near ? 'surprised' : 'happy' }); if (!h.full) { const by = 232 + Math.sin(t * 3 + h.x) * 4; circ(c, x + 80, by, 34, '#fff'); circ(c, x + 52, by + 36, 8, '#fff'); text(c, '?', x + 80, by, 34, { col: '#ff8f1f' }); } }
          else { pic(c, h.b, x, 322, 186, { t }); if (h.full) pic(c, h.a, x, 330 + (1 - h.u) * 40, 104 * Math.max(.1, h.u), { t, mood: 'joy' }); } }
        rr(c, 120, 540, 960, 176, 60, 'rgba(255,255,255,.45)'); D.draw(c, t);
      },
      down: D.down, move: D.move, up: D.up, step() { const q = D.items.find(k => !k.gone); if (!q) return null; const h = top.find(k => !k.full && (m ? k.b === q.b : k.a === q.a)); return { drag: [q.x, q.y, h.x, h.y + 20] }; }
    };
  }
};

// ================================================================ 4. Weather wardrobe
const WEA = [
  { k: 'rain', who: 'frog', say: 'Look, it is raining! What does Frog need?', ok: ['raincap', 'boots', 'umbrella'], no: ['sunglasses', 'mittens', 'sunhat'], sky: ['#6f8fc0', '#9fb8d8'] },
  { k: 'snow', who: 'bunny', say: 'Brr! It is snowing. What does Bunny need?', ok: ['beanie', 'scarf', 'mittens'], no: ['sunhat', 'sunglasses', 'umbrella'], sky: ['#9fc3ea', '#e0effb'] },
  { k: 'sun', who: 'bear', say: 'It is sunny and hot! What does Bear need?', ok: ['sunhat', 'sunglasses', 'juice'], no: ['scarf', 'mittens', 'boots'], sky: ['#4fc0ff', '#c9f0ff'] },
  { k: 'party', who: 'cat', say: 'Cat is going to a birthday party! What does Cat need?', ok: ['partyhat', 'gift', 'balloon'], no: ['boots', 'bucket', 'mittens'], sky: ['#ffb3d1', '#ffe6f0'] },
  { k: 'night', who: 'panda', say: 'It is bedtime. What does Panda need?', ok: ['toothbrush', 'teddy', 'book'], no: ['drum', 'sunglasses', 'ball'], sky: ['#2b2a70', '#5a4aa8'] }
];
const NOPE4 = { rain: 'That will not keep you dry!', snow: 'That will not keep you warm!', sun: 'Phew! That is much too hot!', party: 'That is not for a party!', night: 'That is not for bedtime! Panda is sleepy.' };
const wear = {
  name: 'Weather wardrobe', col: '#ff9b38', who: 'bear', hat: 'sunhat', hi: 'Look out of the window. What should we wear?', bye: 'Everyone is ready to go. Great helping!',
  icon: (c, s) => { prop(c, 'umbrella', 0, 0, s * .9); }, deal: () => { const [a, b, d, e, f] = WEA; return shuffle([a, b, d]).concat(shuffle([e, f])); },
  back(c, t, S) { room(c, 'wear', '#ffe3b8', '#c98d58'); },
  round(w, done) {
    const on = {}, cs = shuffle(w.ok.concat(w.no)).map((k, i) => ({ k, x: 812 + (i % 3 - 1) * 148 + 60, y: 330 + Math.floor(i / 3) * 176, r: 70, draw(c) { cardBox(c, 132); pic(c, k, 0, 0, 104); } })), st = { x: 0, h: 0, no: 0, out: 0 }; let left = 3, drops = Array.from({ length: 34 }, () => [Math.random(), Math.random(), rnd(.7, 1.3)]);
    const give = q => { if (q.gone) return true; if (w.ok.indexOf(q.k) >= 0) { q.gone = 1; on[q.k] = 1; sfx.good(); fx.stars(330, 440, 10); st.h = 26; tween(st, { h: 0 }, .5, 'bounce'); if (--left === 0) wait(.5).then(async () => { st.out = 1; cry(w.who); fx.hearts(330, 330, 6); await done(w.k === 'night' ? 'Good night, Panda! Sleep well.' : w.k === 'party' ? 'Happy birthday! Have fun!' : 'All ready! Have fun outside!', 1.1); }); return true; } st.no = 1; tween(st, { no: 0 }, .7, 'lin'); sfx.no(); say(NOPE4[w.k]); return false; };
    const D = dragger(cs, (q, x) => (x < 560 ? give(q) : false), { tap: q => { if (!give(q)) q.sc = 1; } });
    return {
      say: w.say,
      draw(c, t) {
        // window with the weather
        const X = 330, Y = 372; rr(c, X - 208, Y - 238, 416, 418, 40, '#a56b3c'); c.save(); c.beginPath(); c.rect(X - 190, Y - 220, 380, 382); c.clip(); c.fillStyle = vgrad(c, Y - 220, Y + 160, ...w.sky); c.fillRect(X - 200, Y - 230, 400, 420);
        if (w.k === 'sun') sunFace(c, X + 110, Y - 130, 42, t); if (w.k === 'night') { circ(c, X + 110, Y - 140, 34, '#fff2c4'); for (const d of drops) circ(c, X - 190 + d[0] * 380, Y - 220 + d[1] * 240, 1.6 * d[2], '#fff'); }
        c.fillStyle = w.k === 'snow' ? '#fff' : w.k === 'night' ? '#3f3a8f' : '#8ad884'; c.beginPath(); c.ellipse(X, Y + 190, 320, 110, 0, 0, TAU); c.fill();
        if (w.k === 'rain') { for (const d of drops) { const y = ((d[1] + t * 1.5 * d[2]) % 1) * 400; c.strokeStyle = 'rgba(210,235,255,.8)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X - 190 + d[0] * 380, Y - 230 + y); c.lineTo(X - 194 + d[0] * 380, Y - 212 + y); c.stroke(); } } if (w.k === 'snow') for (const d of drops) { const y = ((d[1] + t * .22 * d[2]) % 1) * 400; circ(c, X - 190 + d[0] * 380 + Math.sin(t * 2 + d[0] * 9) * 10, Y - 230 + y, 5 * d[2], '#fff'); } if (w.k === 'party') ['#ff5d73', '#ffc42e', '#46a6f5', '#8f6cf5'].forEach((k, i) => { oval(c, X - 140 + i * 92, Y - 120 + Math.sin(t * 1.4 + i) * 12, 26, 32, k); }); c.restore();
        rr(c, X - 226, Y + 168, 452, 26, 12, '#c98d58');
        // the friend
        const s = 1.62, x = X + Math.sin(st.no * 26) * st.no * 14, y = 742 - st.h, pose = st.out ? (w.k === 'night' ? 'stand' : 'dance') : 'stand', aL = .5, aR = on.umbrella || on.balloon ? 1.9 : .5, hand = (k, a) => [x + k * (31 + Math.sin(a) * 36) * s, y + (-68 + Math.cos(a) * 36) * s];
        if (on.balloon) { const [hx, hy] = hand(1, aR); prop(c, 'balloon', hx + 26, hy - 96 + Math.sin(t * 2) * 5, 150); }
        critter(c, w.who, x, y, s, { t, mood: st.no ? 'sad' : st.out ? (w.k === 'night' ? 'sleepy' : 'joy') : 'happy', hat: on.raincap ? 'raincap' : on.beanie ? 'beanie' : on.sunhat ? 'sunhat' : on.partyhat ? 'partyhat' : '', glasses: on.sunglasses ? 'sunglasses' : '', scarf: on.scarf ? '#ff5d73' : '', armL: st.out && !on.umbrella ? undefined : aL, armR: st.out && !on.umbrella && !on.balloon ? undefined : aR, pose, headRot: Math.sin(st.no * 26) * st.no * .2 });
        if (on.boots) prop(c, 'boots', x, y - 22, 116); if (on.mittens && !st.out) for (const k of [-1, 1]) { const [hx, hy] = hand(k, .5); circ(c, hx, hy, 19, '#46a6f5'); circ(c, hx - k * 14, hy - 6, 8, '#46a6f5'); }
        if (on.umbrella) { const [hx, hy] = hand(1, aR); prop(c, 'umbrella', hx + 8, hy - 58, 190, .1); } if (on.juice) prop(c, 'juice', x - 92, y - 74, 74); if (on.gift) prop(c, 'gift', x - 100, y - 60, 90); if (on.teddy) prop(c, 'teddy', x - 104, y - 62, 104); if (on.toothbrush) prop(c, 'toothbrush', x + 96, y - 98, 84); if (on.book) prop(c, 'book', x + 104, y - 34, 78);
        if (st.out && w.k === 'night') zzz(c, x + 60, y - 260, t, 1.6);
        panel(c, 872, 418, 480, 392, '#fff6e2', 44); D.draw(c, t); for (let i = 0; i < 3; i++) { circ(c, 872 + (i - 1) * 46, 640, 15, i < 3 - left ? '#4ecb71' : '#e2d3b8'); }
      },
      down: D.down, move: D.move, up: D.up, step() { const q = cs.find(k => !k.gone && w.ok.indexOf(k.k) >= 0); return q ? { tap: [q.x, q.y] } : null; }
    };
  }
};

// ================================================================ 5. Feelings
const FEEL = [
  { who: 'bunny', pic: 'icecream', rot: 2.6, q: 'Oh no! Bunny dropped the ice cream. How does Bunny feel?', mood: 'sad', no: ['joy', 'sleepy'], h: 'What could help Bunny?', yes: 'heart', bad: ['rock', 'bin'], end: 'Yes! A big hug always helps.' },
  { who: 'bear', pic: 'gift', q: 'Bear got a present! How does Bear feel?', mood: 'joy', no: ['angry', 'sad'], end: 'Yes, Bear is so happy!' },
  { who: 'fox', pic: 'towerdown', q: 'Somebody knocked over the tower. How does Fox feel?', mood: 'angry', no: ['joy', 'sleepy'], h: 'What could help Fox calm down?', yes: 'wind', bad: ['fire', 'drum'], end: 'Yes! Let us breathe slowly together. In... and out.', breathe: 1 },
  { who: 'cat', pic: 'bat', q: 'It is dark, and Cat hears a strange sound. How does Cat feel?', mood: 'scared', no: ['joy', 'silly'], h: 'What could help Cat?', yes: 'lamp', bad: ['spider', 'umbrella'], end: 'Yes! A little light makes it better.' },
  { who: 'panda', pic: 'moon', q: 'It is very late. Panda played all day. How does Panda feel?', mood: 'sleepy', no: ['angry', 'surprised'], h: 'What does Panda need?', yes: 'bed', bad: ['trumpet', 'ball'], end: 'Good night, Panda! Sleep well.' },
  { who: 'chick', pic: 'box', q: 'Boo! Something jumped out of the box! How does Chick feel?', mood: 'surprised', no: ['sleepy', 'sad'], end: 'Yes, what a surprise!' },
  { who: 'mouse', pic: 'ball', q: 'Mouse has nobody to play with. How does Mouse feel?', mood: 'sad', no: ['joy', 'silly'], h: 'What could we do?', yes: 'two', bad: ['lock', 'cactus'], end: 'Yes! Come and play with us!' },
  { who: 'pig', pic: 'cake', q: 'It is time for birthday cake! How does Pig feel?', mood: 'joy', no: ['scared', 'sad'], end: 'Yes, Pig is so happy! Yum yum!' }
];
const feel = {
  name: 'Feelings', col: '#ff6f91', who: 'bear', hi: 'Let us talk about feelings.', bye: 'You are a very kind friend!',
  icon: (c, s) => { circ(c, 0, 0, s * .44, '#ffd43b'); miniFace(c, 0, -s * .04, s * .15, 'joy'); prop(c, 'heart', s * .32, s * .3, s * .38); },
  deal() { const h = shuffle(FEEL.filter(q => q.h)), e = shuffle(FEEL.filter(q => !q.h)); return shuffle([h[0], h[1], h[2], e[0], e[1]]); },
  back(c) { room(c, 'feel', '#d9ccff', '#c08a5c', q => { for (const [x, h] of [[70, 1], [1130, -1]]) { const g = pen(q); for (let i = 0; i < 4; i++) g.p('M ' + (x + h * (i * 34 - 90)) + ' 100 C ' + (x + h * (i * 34 - 70)) + ' 300 ' + (x + h * (i * 26 - 90)) + ' 480 ' + (x + h * (i * 20 - 80)) + ' 640 L ' + (x + h * (i * 20 - 120)) + ' 640 C ' + (x + h * (i * 26 - 130)) + ' 480 ' + (x + h * (i * 34 - 110)) + ' 300 ' + (x + h * (i * 34 - 124)) + ' 100 Z', i % 2 ? '#ff7f9f' : '#ff6f91'); } }); },
  round(f, done) {
    let mood = '', phase = 0, ch, gone = 0; const u = { s: 1, br: 0 };
    ch = choose(shuffle([f.mood].concat(f.no)).map(m => ({ ok: m === f.mood, draw: (c, s, t) => head(c, f.who, 0, s * (f.who === 'bunny' ? .16 : .05), s / 128, { t, mood: m }) })), 632, 158, 34, async () => {
      mood = f.mood; const L = { sad: 'Yes, sad.', joy: 'Yes, happy!', angry: 'Yes, angry.', scared: 'Yes, scared.', sleepy: 'Yes, sleepy.', surprised: 'Yes, surprised!' }; u.s = 1.12; tween(u, { s: 1 }, .5, 'elastic');
      if (!f.h) { cry(f.who); fx.hearts(W / 2, 260, 5); done(f.end, .7); return; } await say(L[f.mood]); await wait(.3); phase = 1;
      ch = choose(shuffle([f.yes].concat(f.bad)).map(k => ({ ok: k === f.yes, draw: (c, s, t) => (k === 'two' ? (head(c, 'bunny', -s * .2, s * .14, s / 210, { t, mood: 'joy' }), head(c, 'frog', s * .22, s * .1, s / 200, { t, mood: 'joy' })) : pic(c, k, 0, 0, s, { t })) })), 632, 158, 34, async () => { gone = 1; mood = f.mood === 'sleepy' ? 'sleepy' : 'joy'; fx.hearts(W / 2, 260, 7); if (f.breathe) { say(f.end); for (let i = 0; i < 2; i++) { sfx.blow(); await tween(u, { br: 1 }, 1.7, 'io'); sfx.blow(); await tween(u, { br: 0 }, 1.7, 'io'); } done('Now Fox feels better!', .5); } else done(f.end, .7); }); say(f.h);
    });
    return {
      say: f.q, again: f.q,
      draw(c, t) {
        oval(c, W / 2, 520, 300, 34, 'rgba(255,255,255,.45)'); glow(c, W / 2, 330, 330, '#fff6d0', .7); if (u.br) circ(c, W / 2, 330, 120 + u.br * 130, 'rgba(120,200,255,.3)');
        critter(c, f.who, W / 2 - 70, 524, 1.75 * u.s * (1 + u.br * .08), { t, mood: mood || 'happy', pose: gone ? (f.mood === 'sleepy' ? 'sit' : 'cheer') : mood === 'joy' ? 'dance' : 'stand', hat: f.pic === 'cake' ? 'partyhat' : '' });
        if (gone && f.yes === 'two') { critter(c, 'bunny', W / 2 - 290, 520, 1.2, { t, mood: 'joy', pose: 'dance' }); critter(c, 'frog', W / 2 + 270, 520, 1.2, { t: t + 1, mood: 'joy', pose: 'dance' }); } else if (gone) pic(c, f.yes, W / 2 + 180, 404 + Math.sin(t * 3) * 6, 176); else prop(c, f.pic, W / 2 + 170, f.pic === 'bat' || f.pic === 'moon' ? 260 + Math.sin(t * 2) * 10 : 450, 150, f.rot || 0); if (f.pic === 'box' && !gone) prop(c, 'spider', W / 2 + 170, 360 - Math.abs(Math.sin(t * 4)) * 34, 74); if (mood === 'sleepy') zzz(c, W / 2 + 10, 250, t, 1.6);
        ch.draw(c, t);
      },
      down(p) { ch.tap(p); }, step: () => { const s = ch.step(); return s && !gone ? { tap: s } : null; }
    };
  }
};

// ================================================================ 6. Story order
const TALE = [
  [['seed', 'First, we plant a seed.'], ['sprout', 'Then, a little sprout comes up.'], ['bud', 'Next, there is a bud.'], ['sunflower', 'And at last, a big flower!']], [['egg', 'First, there is an egg.'], ['chick', 'Then, out comes a chick.'], ['hen', 'And the chick grows into a hen!']],
  [['dough', 'First, we make the dough.'], ['bread', 'Then, we bake the bread.'], ['toast', 'And at last, yummy toast!']], [['snowcloud', 'First, it snows.'], ['snowman', 'Then, we build a snowman.'], ['drop', 'And when the sun comes, it melts!']],
  [['log', 'First, we find some wood.'], ['fire', 'Then, we make a camp fire.'], ['marshgold', 'And then, we toast marshmallows!']], [['strawberry', 'First, we pick strawberries.'], ['pot', 'Then, we cook them in a pot.'], ['jam', 'And at last, sweet jam!']],
  [['sock', 'First, the socks.'], ['shoe', 'Then, the shoes.'], ['bike', 'And off we go on the bike!']], [['acorn', 'First, there is an acorn.'], ['sprout', 'Then, a little sprout comes up.'], ['tree', 'It grows into a big tree.'], ['nest', 'And a bird builds a nest in it!']], [['corn', 'First, we pick some corn.'], ['pan', 'Then, it goes into the hot pan.'], ['popcorn', 'Pop, pop, pop! Popcorn!']]
];
const tale = {
  name: 'Story order', col: '#8f6cf5', who: 'mouse', hi: 'What happens first? And what comes next?', bye: 'What lovely stories! You are a great storyteller!',
  icon: (c, s) => { prop(c, 'book', 0, 0, s * .92); }, deal: () => { const a = TALE.filter(q => q.length === 3), b = TALE.filter(q => q.length === 4); return shuffle(a).slice(0, 2).concat(shuffle(b).slice(0, 1), shuffle(a).slice(2, 3)).filter((q, i, l) => l.indexOf(q) === i); },
  back(c) { room(c, 'tale', '#c9d6ff', '#b98a63'); },
  round(s, done) {
    const n = s.length, gx = n === 4 ? 232 : 270, size = 178, sl = s.map((q, i) => ({ x: W / 2 + (i - (n - 1) / 2) * gx, y: 318, k: '', sc: 1 })), order = (() => { let a; do a = shuffle(s.map((_, i) => i)); while (a.every((v, i) => v === i)); return a; })(); let left = n;
    const cs = order.map((v, i) => ({ v, k: s[v][0], x: W / 2 + (i - (n - 1) / 2) * 196, y: 612, r: 84, draw(c) { cardBox(c, 158); pic(c, this.k, 0, 0, 124); } }));
    const place = (q, j) => { if (sl[j].k) return false; if (q.v === j) { q.gone = 1; sl[j].k = q.k; sl[j].sc = .5; tween(sl[j], { sc: 1 }, .5, 'elastic'); sfx.snap(); sfx.note(j * 2); if (--left === 0) wait(.4).then(play); return true; } sfx.no(); sl[j].no = 1; tween(sl[j], { no: 0 }, .5, 'lin'); say(j === 0 ? 'Hmm. What happens first?' : 'Hmm. What happens next?'); return false; };
    const D = dragger(cs, (q, x, y) => { const j = sl.findIndex(k => Math.abs(k.x - x) < gx / 2 && Math.abs(k.y - y) < 140); return j >= 0 && place(q, j); }, { tap: q => { const j = sl.findIndex(k => !k.k); place(q, j); } });
    async function play() { for (let j = 0; j < n; j++) { sl[j].on = 1; sl[j].sc = 1.16; tween(sl[j], { sc: 1.06 }, .4, 'elastic'); fx.stars(sl[j].x, sl[j].y, 6); await say(s[j][1]); await wait(.15); sl[j].on = 0; tween(sl[j], { sc: 1 }, .2); } done(undefined, .4); }
    return {
      say: 'Put the story in order. What happens first?',
      draw(c, t) { panel(c, W / 2, 322, n * gx + 60, 262, '#fffaf0', 44); for (let i = 0; i < n - 1; i++) icon(c, 'next', (sl[i].x + sl[i + 1].x) / 2, 318, 34, '#8f6cf5'); sl.forEach((q, i) => { const x = q.x + Math.sin((q.no || 0) * 22) * (q.no || 0) * 10; if (q.k) { c.save(); c.translate(x, q.y); c.scale(q.sc, q.sc); if (q.on) glow(c, 0, 0, 150, '#ffe45c', .9); cardBox(c, size, q.on ? '#fff2a8' : '#dff7d8'); pic(c, q.k, 0, 0, size * .8); c.restore(); } else { rr(c, x - size / 2, q.y - size / 2, size, size, 34, 'rgba(143,108,245,.14)'); c.setLineDash([11, 11]); c.lineWidth = 5; c.strokeStyle = '#b8a4f2'; c.stroke(rrPath(x - size / 2 + 3, q.y - size / 2 + 3, size - 6, size - 6, 32)); c.setLineDash([]); text(c, i + 1, x, q.y, 74, { col: '#c9b9f7' }); } circ(c, x - size / 2 + 12, q.y - size / 2 + 12, 20, '#8f6cf5'); text(c, i + 1, x - size / 2 + 12, q.y - size / 2 + 12, 21, { col: '#fff' }); }); D.draw(c, t); },
      down: D.down, move: D.move, up: D.up, step() { const j = sl.findIndex(k => !k.k); if (j < 0) return null; const q = cs.find(k => k.v === j); return j % 2 ? { tap: [q.x, q.y] } : { drag: [q.x, q.y, sl[j].x, sl[j].y + 16] }; }
    };
  }
};

// ================================================================ 7. Shape builder
const SH = {
  circle: [100, 100, 'M 0 -50 C 28 -50 50 -28 50 0 C 50 28 28 50 0 50 C -28 50 -50 28 -50 0 C -50 -28 -28 -50 0 -50 Z', 'Circle!'], square: [100, 100, 'M -50 -50 L 50 -50 L 50 50 L -50 50 Z', 'Square!'], triangle: [100, 100, 'M 0 -50 L 50 50 L -50 50 Z', 'Triangle!'], rectangle: [100, 100, 'M -50 -50 L 50 -50 L 50 50 L -50 50 Z', 'Rectangle!'],
  half: [100, 100, 'M -50 -50 L 50 -50 C 50 10 28 50 0 50 C -28 50 -50 10 -50 -50 Z', 'Half circle!'], diamond: [100, 100, 'M 0 -50 L 50 0 L 0 50 L -50 0 Z', 'Diamond!'], star: [100, 100, '', 'Star!'], heart: [100, 100, 'M 0 50 C -70 4 -52 -46 -24 -46 C -8 -46 0 -34 0 -26 C 0 -34 8 -46 24 -46 C 52 -46 70 4 0 50 Z', 'Heart!'], oval: [100, 100, 'M 0 -50 C 28 -50 50 -28 50 0 C 50 28 28 50 0 50 C -28 50 -50 28 -50 0 C -50 -28 -28 -50 0 -50 Z', 'Oval!']
};
// picture parts: kind, x, y, w, h, colour, rotation (quarter turns)
const BUILD = [
  { n: 'house', f: [0, 60, 24], p: [['square', 0, 60, 210, 210, '#ffd86a'], ['triangle', 0, -115, 270, 140, '#ff5d73'], ['rectangle', 0, 112, 62, 106, '#a56b3c'], ['circle', 170, -150, 82, 82, '#ffc42e']], end: 'You built a house!' },
  { n: 'boat', f: [0, 104, 20], p: [['half', 0, 110, 300, 110, '#ff7a59'], ['rectangle', 0, -40, 20, 190, '#a56b3c'], ['triangle', 72, -52, 116, 160, '#46a6f5'], ['circle', -150, -130, 84, 84, '#ffc42e']], end: 'You built a boat!' },
  { n: 'rocket', f: [0, 60, 18], p: [['rectangle', 0, 26, 116, 210, '#e9eefb'], ['triangle', 0, -134, 116, 110, '#ff5d73'], ['triangle', -96, 100, 76, 90, '#46a6f5'], ['triangle', 96, 100, 76, 90, '#46a6f5'], ['circle', 0, -20, 62, 62, '#8fd8ff']], end: 'You built a rocket! Three, two, one, go!' },
  { n: 'cat', f: [0, 40, 40], p: [['circle', 0, 40, 236, 236, '#ff9b38'], ['triangle', -76, -96, 92, 100, '#ff7a2e'], ['triangle', 76, -96, 92, 100, '#ff7a2e'], ['heart', 0, 150, 50, 44, '#ff83bd']], end: 'You built a cat! Meow!' },
  { n: 'truck', f: [130, 10, 16], p: [['rectangle', -56, 0, 246, 156, '#4ecb71'], ['square', 134, 26, 108, 108, '#ff5d73'], ['circle', -110, 104, 88, 88, '#4a5080'], ['circle', 108, 104, 88, 88, '#4a5080']], end: 'You built a truck! Beep beep!' },
  { n: 'fish', f: [54, -10, 20], p: [['oval', 20, 0, 260, 170, '#46a6f5'], ['triangle', -156, 0, 130, 100, '#ff9b38', 1], ['triangle', 24, -100, 110, 62, '#ff9b38'], ['diamond', 0, 40, 60, 44, '#ffc42e']], end: 'You built a fish! Blub blub!' },
  { n: 'snowman', f: [0, -92, 15], p: [['circle', 0, 88, 176, 176, '#eaf4ff'], ['circle', 0, -62, 126, 126, '#eaf4ff'], ['square', 0, -166, 82, 82, '#4a5080'], ['rectangle', 0, -124, 140, 18, '#4a5080'], ['star', 0, 88, 60, 60, '#ff5d73']], end: 'You built a snowman!' },
  { n: 'castle', f: [0, 40, 24], p: [['rectangle', 0, 80, 190, 150, '#c3b2ff'], ['rectangle', -128, 40, 76, 230, '#a78cf5'], ['rectangle', 128, 40, 76, 230, '#a78cf5'], ['triangle', -128, -122, 100, 94, '#ff6f91'], ['triangle', 128, -122, 100, 94, '#ff6f91'], ['half', 0, 122, 70, 66, '#7a4a2c', 2]], end: 'You built a castle!' }
];
function shapeDraw(c, k, w, h, col, rot, ghost) {
  c.save(); if (rot) c.rotate(rot * Math.PI / 2); const s = sprite('shb' + k + w + 'x' + h + col + (ghost ? 'g' : ''), w + 24, h + 24, q => { const p = k === 'star' ? starPath(0, 0, w / 2, 5, .5) : new Path2D(); if (k !== 'star') { const m = new DOMMatrix([w / 100, 0, 0, h / 100, 0, 0]); p.addPath(svg(SH[k][2]), m); } q.lineJoin = 'round'; if (ghost) { q.fillStyle = 'rgba(255,255,255,.12)'; q.fill(p); q.setLineDash([12, 10]); q.lineWidth = 5; q.strokeStyle = 'rgba(255,255,255,.85)'; q.stroke(p); } else { q.lineWidth = 8; q.strokeStyle = col; q.stroke(p); clay(q, p, col, [-w / 2, -h / 2, w, h], { d: 6 }); } }, 1); put(c, s, 0, 0); c.restore();
}
const build = {
  name: 'Shape builder', col: '#26bdb0', who: 'monkey', hat: 'helmet', hi: 'Let us build pictures with shapes!', bye: 'Amazing building! You know your shapes!',
  icon: (c, s) => { shapeDraw(c, 'square', 46, 46, '#ffd86a'); c.save(); c.translate(0, -42); shapeDraw(c, 'triangle', 62, 36, '#ff5d73'); c.restore(); c.save(); c.translate(26, 24); shapeDraw(c, 'circle', 34, 34, '#46a6f5'); c.restore(); }, deal: () => shuffle(BUILD).slice(0, 4),
  back(c) { room(c, 'build', '#bfeee4', '#c08a5c'); },
  round(b, done) {
    const X = 410, Y = 390, slots = b.p.map(q => ({ k: q[0], x: X + q[1], y: Y + q[2], w: q[3], h: q[4], col: q[5], rot: q[6] || 0, full: 0 })), n = slots.length, end = { u: 0, y: 0 }; let left = n;
    const D = dragger(shuffle(slots.map((q, i) => i)).map((i, j) => { const q = slots[i], m = Math.max(q.w, q.h), s = Math.min(1, 124 / m); return { i, x: 878 + (j % 2) * 160, y: 232 + Math.floor(j / 2) * 158 + (n < 5 ? 40 : 0), r: 74, s, draw(c, t, held) { const z = held ? .9 : s; c.scale(z, z); shapeDraw(c, q.k, q.w, q.h, q.col, q.rot); } }; }), (it, x, y) => {
      const a = slots[it.i], q = slots.filter(k => !k.full && k.k === a.k && k.w === a.w && k.h === a.h).sort((u, v) => Math.hypot(u.x - x, u.y - y) - Math.hypot(v.x - x, v.y - y))[0]; if (!q || Math.hypot(q.x - x, q.y - y) > 95) { if (x < 740) { sfx.no(); } return false; }
      q.full = 1; q.pop = .8; tween(q, { pop: 1 }, .4, 'elastic'); it.gone = 1; sfx.snap(); fx.puff(q.x, q.y, 6); left--; if (left) say(SH[a.k][3]); else { say(SH[a.k][3]).then(async () => { sfx.win(); fx.stars(X, Y, 20); if (b.n === 'rocket') { sfx.rocket(); tween(end, { y: -760 }, 1.6, 'in', .9); } else if (b.n === 'truck') sfx.horn(); else if (b.n === 'cat') cry('cat'); else if (b.n === 'fish') sfx.bubble(); tween(end, { u: 1 }, .4); done(b.end, 1.1); }); } return true;
    });
    return {
      say: 'Drag the shapes to build a ' + b.n + '.',
      draw(c, t) {
        rr(c, 100, 128, 620, 560, 40, '#a56b3c'); rr(c, 116, 144, 588, 528, 30, '#2f7d6b'); c.save(); c.beginPath(); c.rect(116, 144, 588, 528); c.clip(); for (const [x, y] of [[170, 200], [650, 620], [640, 190]]) prop(c, 'star', x, y, 26); c.translate(0, end.y); if (end.u) { c.translate(X, Y); c.rotate(Math.sin(t * 6) * .04 * end.u); c.translate(-X, -Y + Math.sin(t * 8) * 5 * end.u); }
        for (const q of slots) { c.save(); c.translate(q.x, q.y); if (q.full) { c.scale(q.pop, q.pop); shapeDraw(c, q.k, q.w, q.h, q.col, q.rot); } else shapeDraw(c, q.k, q.w, q.h, '#ffffff', q.rot, true); c.restore(); }
        if (end.u) miniFace(c, X + b.f[0], Y + b.f[1], b.f[2], 'joy'); if (end.y < -8) for (let i = 0; i < 3; i++) prop(c, 'fire', X + (i - 1) * 34, Y + 190 + Math.sin(t * 30 + i) * 6, 70, Math.PI); c.restore();
        panel(c, 958, 408, 372, 560, '#fffaf0', 40); D.draw(c, t);
      },
      down: D.down, move: D.move, up: D.up, step() { const it = D.items.find(k => !k.gone); if (!it) return null; const a = slots[it.i], q = slots.find(k => !k.full && k.k === a.k && k.w === a.w && k.h === a.h); return { drag: [it.x, it.y, q.x, q.y + 16] }; }
    };
  }
};

// ================================================================ 8. Songbirds
const SONGS = [['star', 'Twinkle, twinkle, little star!', '1 1 5 5 6 6 5- 4 4 3 3 2 2 1-'], ['sheep', 'Mary had a little lamb!', '3 2 1 2 3 3 3- 2 2 2- 3 5 5- 3 2 1 2 3 3 3 3 2 2 3 2 1-'], ['cow', 'Old MacDonald had a farm!', '4 4 4 1 2 2 1- 6 6 5 5 4-'], ['bell', 'Jingle bells!', '3 3 3- 3 3 3- 3 5 1 2 3-- 4 4 4 4 4 3 3 3 3 2 2 3 2- 5-'], ['boat', 'Row, row, row your boat!', '1- 1- 1 2 3- 3 2 3 4 5-- 8 8 8 5 5 5 3 3 3 1 1 1 5 4 3 2 1--']].map(([k, s, n]) => ({ k, s, n: n.split(' ').map(q => [+q[0], q.length]) }));
const BIRD = ['#ff5d73', '#ff9b38', '#ffc42e', '#6fcb5a', '#26bdb0', '#46a6f5', '#8f6cf5', '#ff83bd'], MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
function bird(c, x, y, s, col, o) {
  c.save(); c.translate(x, y - (o.h || 0)); c.scale(s * (1 + (o.sq || 0) * .4), s * (1 - (o.sq || 0)));
  put(c, sprite('sbird' + col, 150, 150, q => { const P = pen(q); P.p('M 26 14 L 66 -6 L 62 20 Z', dark(col, .16)).l('M -10 44 L -10 58', 5, '#ff9b2f').l('M 10 44 L 10 58', 5, '#ff9b2f').e(0, 6, 42, 42, col).fe(-4, 20, 25, 23, light(col, .6)).p('M -6 -36 C -14 -58 2 -60 0 -40 C 8 -58 20 -50 6 -34 Z', dark(col, .1)); }, s), 0, 0);
  c.save(); c.translate(16, 6); c.rotate(o.wing || 0); put(c, sprite('swing' + col, 70, 60, q => pen(q).p('M -20 -10 C 0 -22 26 -8 28 10 C 10 22 -14 18 -20 -10 Z', dark(col, .14)), s), 8, 4); c.restore();
  const op = o.sing || 0; for (const k of [-1, 1]) { circ(c, -8 + k * 13, -10, 8, '#fff'); if (op > .3) { c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.arc(-8 + k * 13, -8, 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else circ(c, -9 + k * 13, -9, 4.6, INK); }
  c.fillStyle = '#ff9b2f'; c.beginPath(); c.moveTo(-19, 2 - op * 5); c.lineTo(4, 2 - op * 5); c.lineTo(-8, -8 - op * 9 + 8); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-19, 3 + op * 2); c.lineTo(4, 3 + op * 2); c.lineTo(-8, 14 + op * 10); c.closePath(); c.fillStyle = '#e97f1a'; c.fill(); c.restore();
}
const birds = {
  name: 'Songbirds', col: '#46a6f5', who: 'owl', hi: 'The songbirds want to sing! Pick a song.', bye: 'Bravo! What beautiful music!', deal: () => [0],
  icon: (c, s) => { bird(c, 0, s * .04, s / 118, '#ffc42e', {}); }, back(c, t) { backdrop(c, 'sch-song', q => { sky(q, '#8fd8ff', '#d9f3ff', '#fff3d9'); hill(q, 560, 30, 230, '#a9e2a0', 1); hill(q, 640, 24, 170, '#8ad884', 2.6); }); clouds(c, t, 5, 40, 260, .9, 7); },
  round(_, done) {
    const bs = BIRD.map((col, i) => ({ col, x: 132 + i * 134, a: 0, h: 0 })), yb = i => 440 - i * 17 + Math.sin((132 + i * 134) / 190) * 8; let song = null, at = 0, auto = false, played = 0; const btn = SONGS.map((s, i) => ({ s, x: W / 2 + (i - 2) * 142, y: 664 })); musicLevel(.02);
    const sing = i => { const q = bs[i]; kill(q); q.a = 1; q.h = 20; tween(q, { a: 0 }, .6, 'in'); tween(q, { h: 0 }, .45, 'bounce'); sfx.midi(MIDI[i], .34); fx.notes(q.x, yb(i) - 70); };
    const start1 = async b => { if (auto) return; song = b.s; at = 0; await say(b.s.s); say('Tap the shining bird!'); };
    async function replay() { auto = true; await wait(.7); await say('Listen to your song!'); for (const [n, d] of song.n) { sing(n - 1); await wait(.36 * d + .02); } fx.confetti(50); bs.forEach((q, i) => after(i * .05, () => { q.h = 40; tween(q, { h: 0 }, .6, 'bounce'); })); await wait(.6); played++; auto = false; song = null; done(undefined, .2); }
    return {
      say: '', again: 'Tap the shining bird!',
      draw(c, t) {
        c.save(); c.lineCap = 'round'; const br = sprite('branch', 1300, 280, q => { const P = pen(q); P.p('M -650 74 C -400 40 -100 30 200 -30 C 400 -66 560 -80 650 -84 L 650 -52 C 560 -46 400 -30 200 8 C -80 62 -400 80 -650 122 Z', '#a56b3c'); for (const [x, y, r] of [[-500, 60, .4], [-250, 40, -.3], [60, 0, .3], [330, -52, -.4], [560, -78, .3], [-60, 60, 2.6], [260, 10, 2.9], [-420, 100, 2.7]]) P.at(x, y, r, 1.1, z => z.p('M 0 0 C -24 -20 -20 -56 0 -70 C 20 -56 24 -20 0 0 Z', '#5cc262')); }, 1); put(c, br, 600, 421); c.restore();
        const nx = song && !auto && at < song.n.length ? song.n[at][0] - 1 : -1; bs.forEach((q, i) => { const y = yb(i) - 32; if (i === nx) { glow(c, q.x, y, 100, '#ffe45c', .75 + .25 * Math.sin(t * 7)); } bird(c, q.x, y, 1.02, q.col, { h: q.h + (i === nx ? Math.abs(Math.sin(t * 6)) * 9 : 0), sing: q.a, wing: q.a ? -.8 * q.a : Math.sin(t * 2 + i) * .06, sq: i === nx ? 0 : Math.sin(t * 2.4 + i) * .02 }); text(c, i + 1, q.x, yb(i) + 62, 25, { col: '#fff', out: dark(q.col, .3), ow: 9 }); });
        if (song) { const n = song.n.length, g = Math.min(40, 940 / n); song.n.forEach((q, i) => { const x = W / 2 + (i - (n - 1) / 2) * g, y = 212 - q[0] * 9; if (i < at || auto) circ(c, x, y, 13, BIRD[q[0] - 1]); else { circ(c, x, y, 13, 'rgba(255,255,255,.75)'); circ(c, x, y, 8, alpha(BIRD[q[0] - 1], .5)); } }); }
        for (const b of btn) { const on = song === b.s; c.save(); c.translate(b.x, b.y); if (on) c.scale(1.12, 1.12); cardBox(c, 118, on ? '#fff2a8' : '#ffffff'); pic(c, b.s.k, 0, 0, 92, { t }); c.restore(); }
      },
      down(p) { const b = btn.find(q => Math.abs(q.x - p.x) < 66 && Math.abs(q.y - p.y) < 66); if (b) { start1(b); return; } if (auto) return; let i = -1, d = 78; bs.forEach((q, k) => { const e = Math.hypot(q.x - p.x, (yb(k) - 40 - p.y) * .8); if (e < d) { d = e; i = k; } }); if (i < 0) return; sing(i); if (song && at < song.n.length) { if (song.n[at][0] - 1 === i) { at++; if (at === song.n.length) replay(); } } },
      step: () => (auto ? null : song ? { tap: [bs[song.n[at][0] - 1].x, yb(song.n[at][0] - 1) - 34] } : { tap: [btn[0].x, 664] })
    };
  }
};
const LESSONS = [sink, paint, homes, wear, feel, tale, build, birds];
export function lines() {
  const o = [].concat(YES, 'Hmm, not that one. Try again!', LESSONS.map(l => l.hi), LESSONS.map(l => l.bye), LESSONS.map(l => l.name + '.'), FLOAT.filter(f => f[2]).map(f => f[2]), ['You think it floats. Let us see!', 'You think it sinks. Let us see!', 'It floats! You were right!', 'It sinks! You were right!', 'It floats! Now we know!', 'It sinks! Now we know!', 'Sink or float? What do you think?', 'What do you think? Will it float, or will it sink?', 'Yum yum! Nobody is hungry now!', 'Everybody is home!', 'No thank you! I do not eat that.', 'Hmm, that is not my home.', 'Who eats what? Bring everyone some food.', 'Who lives where? Take everyone home.', 'Good night, Panda! Sleep well.', 'Happy birthday! Have fun!', 'All ready! Have fun outside!', 'Yes, sad.', 'Yes, happy!', 'Yes, angry.', 'Yes, scared.', 'Yes, sleepy.', 'Yes, surprised!', 'Now Fox feels better!', 'Hmm. What happens first?', 'Hmm. What happens next?', 'Put the story in order. What happens first?', 'Tap the shining bird!', 'Listen to your song!', 'Welcome to Treehouse School! Which lesson do you want to play?'], PAINTJOBS.map(p => p[2]), WEA.map(w => w.say), Object.keys(NOPE4).map(k => NOPE4[k]), ...FEEL.map(f => [f.q, f.h, f.end].filter(Boolean)), ...TALE.map(s => s.map(q => q[1])), BUILD.map(b => b.end), BUILD.map(b => 'Drag the shapes to build a ' + b.n + '.'), Object.keys(SH).map(k => SH[k][3]), SONGS.map(s => s.s));
  const K = Object.keys(PAINT); o.push(...K); for (const a of K) for (const b of K) { const r = mixOf(a, b)[0]; if (a === b) o.push('That is still ' + r + '. Try two different colours!'); for (const w of Array.from(new Set(PAINTJOBS.map(p => p[0])))) { if (r === w) o.push('Hooray! ' + cap(a) + ' and ' + b + ' make ' + w + '!'); else if (a !== b) o.push('You made ' + r + '! We need ' + w + '. Try again!'); } }
  return o;
}

// ---------------------------------------------------------------- the treehouse
function hub(home) {
  const P = LESSONS.map((l, i) => ({ l, i, x: [196, 448, 752, 1004][i % 4], y: i < 4 ? 296 : 552, b: 0 })), T = { h: 560, joy: 0, sq: 0, idle: 0 }; let held = null;
  const hop = () => { if (T.h) return; T.joy = 1.5; sfx.jump(); tween(T, { h: 46 }, .2, 'out').then(() => tween(T, { h: 0 }, .22, 'in')).then(() => { T.h = 0; T.sq = .22; tween(T, { sq: 0 }, .5, 'elastic'); }); };
  return {
    enter() { music('school'); ui.corner(home); ui.capY = () => view.y + 136; say('Welcome to Treehouse School! Which lesson do you want to play?'); wait(.4).then(() => tween(T, { h: 0 }, .9, 'out')).then(() => { T.h = 0; T.joy = 1.4; T.sq = .2; tween(T, { sq: 0 }, .5, 'elastic'); sfx.sparkle(); fx.stars(W / 2, 640, 12); }); },
    draw(c) {
      const t = clock.t, ok = progress(ID).done || {};
      backdrop(c, 'schoolhub', q => {
        sky(q, '#69cdf7', '#bfeeff', '#eafbe8'); hill(q, 560, 30, 230, '#a9e2a0', 1); hill(q, 650, 24, 170, '#83d47c', 2.6); const z = pen(q);
        z.p('M 500 830 C 540 640 530 400 548 170 L 652 170 C 670 400 660 640 700 830 Z', '#a8713f').l('M 566 620 C 572 480 562 380 574 260', 6, 'rgba(90,50,25,.3)').l('M 628 700 C 622 560 638 420 626 280', 6, 'rgba(90,50,25,.3)').l('M 598 520 C 594 430 604 360 598 240', 5, 'rgba(90,50,25,.25)');
        for (const [x0, y0, x1, y1] of [[560, 380, 160, 372], [640, 380, 1040, 372], [560, 640, 170, 630], [640, 640, 1030, 630]]) z.l('M ' + x0 + ' ' + (y0 - 30) + ' C ' + (x0 + x1) / 2 + ' ' + y0 + ' ' + (x0 + x1) / 2 + ' ' + (y1 + 20) + ' ' + x1 + ' ' + y1, 30, '#96612f');
        for (const [x, y, r] of [[330, 130, 120], [480, 70, 140], [640, 50, 150], [800, 80, 140], [930, 140, 110], [180, 160, 90], [1060, 170, 90]]) z.e(x, y, r * 1.12, r, y < 90 ? '#62c566' : '#54b85a'); for (let i = 0; i < 26; i++) z.at(150 + (i * 137) % 920, 60 + (i * 61) % 120, i, .5, w => w.fp('M 0 -30 C 22 -10 18 18 0 30 C -18 18 -22 -10 0 -30 Z', 'rgba(255,255,255,.22)')); bush(q, 90, 772, 1.1); bush(q, 1120, 780, 1.2);
      });
      title(c, 'Treehouse School', W / 2, view.y + 66, 58, t);
      for (const p of P) {
        const col = p.l.col, k = 1 + p.b * .08, sw = Math.sin(t * 1.4 + p.i) * .02; c.save(); c.translate(p.x, p.y); c.rotate(sw); c.scale(k, k);
        put(c, sprite('pod' + col, 270, 300, q => { const z = pen(q); q.translate(0, 16); shade(q, 0, 104, 96, 18, .35); z.r(-94, -70, 188, 160, 34, '#e9b777').fr(-94, -20, 188, 5, 0, 'rgba(120,70,30,.16)').fr(-94, 30, 188, 5, 0, 'rgba(120,70,30,.16)').p('M -124 -50 C -80 -84 -30 -128 0 -144 C 30 -128 80 -84 124 -50 C 128 -40 116 -34 106 -38 C 60 -56 -60 -56 -106 -38 C -116 -34 -128 -40 -124 -50 Z', col).e(0, 20, 72, 66, '#fff6e2').r(-108, 82, 216, 20, 10, '#a8713f'); }, 1), 0, 0);
        c.save(); c.translate(0, 34); p.l.icon(c, 108); c.restore(); if (ok[p.i]) { for (let k = 0; k < 9; k++) { const u = k / 4 - 1, on = (Math.floor(t * 2.4) + k + p.i) % 3 === 0, lx = u * 112, ly = -40 - Math.cos(u * 1.5) * 74 + 6, q = ['#ff5d73', '#ffd43b', '#5fce62', '#46a6f5', '#c78bff'][k % 5]; if (on) glow(c, lx, ly, 17, q, .9); circ(c, lx, ly, 5.4, on ? '#fff' : light(q, .2)); } put(c, sprite('podstar', 60, 60, q => pen(q).s(0, 0, 27, '#ffe45c', { inner: .55 })), 84, -52, 1, Math.sin(t * 2 + p.i) * .2); } c.restore();
      }
      const air = T.h > 4; if (air) shade(c, W / 2, 790, 50, 12, .3); teacher(c, W / 2 + (T.h > 60 ? Math.sin(T.h / 60) * 40 : 0), 792 - T.h, 1.2, { t, sq: T.sq, mood: T.joy > 0 ? 'star' : 'happy', noShadow: air, talk: speaking() ? mouth() : 0, pose: air || T.joy > 0 ? 'cheer' : speaking() ? 'wave' : 'stand' });
    },
    update(dt) { T.joy = Math.max(0, T.joy - dt); T.idle += dt; if (T.idle > 8) { T.idle = 0; hop(); } for (const p of P) p.b = Math.max(0, p.b - dt * 3); },
    down(p) { held = P.find(q => Math.abs(q.x - p.x) < 108 && Math.abs(q.y - p.y) < 112); if (held) held.b = 1; else if (Math.hypot(p.x - W / 2, p.y - 710) < 90) { cry('owl'); hop(); fx.hearts(W / 2, 600, 4); } },
    up(p) { const h = held; held = null; if (h && Math.hypot(h.x - p.x, h.y - p.y) < 150) { sfx.good(); fx.stars(h.x, h.y, 8); go(() => lesson(home, h.l), { x: h.x, y: h.y, col: h.l.col, name: ID }); } }, P
  };
}
const openHub = home => go(() => hub(home), { col: '#4eb85c', name: ID });
export const start = home => hub(home);
export { lesson, LESSONS };
export function badge(c, t) { tree(c, 0, 62, .52, 0); teacher(c, 0, 52, .54, { t, pose: 'wave' }); prop(c, 'book', -56, 34, 38, -.2); prop(c, 'pencil', 58, 30, 42, .2); }
export { irnd, water, lerp };
