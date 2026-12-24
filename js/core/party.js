// The party at the end of a level: a stage with lights, fireworks and balloons to pop.
// After some levels a present falls onto the stage: the child opens it and the hero wears it from then on (see gear.js).
import { TAU, INK, clamp, lerp, rnd, pick, light, dark, pen, sprite, put, circ, oval, glow, shade, title, clay, rrPath, rr } from './draw.js';
import { W, H, view, stage, ease } from './engine.js';
import { ui, fx, show, drawBtn } from './ui.js';
import { critter, eyeBall } from './critters.js';
import { sfx, say, speaking } from './audio.js';
import { giftFor, giftArt, unwrap, twinkle } from './gear.js';

const X = W / 2, Y = 400, FLOOR = 146, BOX = 178, COLS = ['#ff5d73', '#ffb52e', '#4ecb71', '#35b4f0', '#a06cf5', '#ff8fc7'];

// ---------------------------------------------------------------- the things on the stage
const rays = () => sprite('p-rays', 1240, 1240, q => { const g = q.createRadialGradient(0, 0, 50, 0, 0, 620); g.addColorStop(0, 'rgba(255,240,160,.6)'); g.addColorStop(.55, 'rgba(255,226,140,.24)'); g.addColorStop(1, 'rgba(255,236,150,0)'); q.fillStyle = g; for (let i = 0; i < 14; i++) { q.rotate(TAU / 14); q.beginPath(); q.moveTo(0, 0); q.lineTo(-74, -620); q.lineTo(74, -620); q.closePath(); q.fill(); } }, .3);
const night = () => sprite('p-night', 300, 240, q => { const g = q.createRadialGradient(0, 0, 10, 0, 0, 190); g.addColorStop(0, 'rgba(128,78,226,.8)'); g.addColorStop(.55, 'rgba(80,46,176,.86)'); g.addColorStop(1, 'rgba(38,20,104,.92)'); q.fillStyle = g; q.fillRect(-150, -120, 300, 240); }, .5);
const beam = () => sprite('p-beam', 360, 760, q => { const g = q.createLinearGradient(0, -380, 0, 380); g.addColorStop(0, 'rgba(255,250,215,.5)'); g.addColorStop(1, 'rgba(255,250,215,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(-14, -380); q.lineTo(14, -380); q.lineTo(170, 380); q.lineTo(-170, 380); q.closePath(); q.fill(); }, .3);
const podium = () => sprite('p-stage', 660, 170, q => {
  const P = pen(q); q.translate(0, -18); shade(q, 0, 58, 320, 34, .5);
  P.p('M -300 0 C -300 66 -130 86 0 86 C 130 86 300 66 300 0 Z', '#7a4fe0', { d: 6 }); P.e(0, 0, 300, 50, '#ffcf33', { d: 2 }).e(0, -3, 288, 45, '#a884ff', { d: 3 }); q.save(); q.beginPath(); q.ellipse(0, -3, 286, 43, 0, 0, TAU); q.clip();
  q.fillStyle = 'rgba(255,255,255,.17)'; for (let i = 0; i < 12; i += 2) { q.beginPath(); q.moveTo(0, -3); q.ellipse(0, -3, 300, 50, 0, i * TAU / 12, (i + 1) * TAU / 12); q.closePath(); q.fill(); } q.restore();
});
function lights(c, t) { for (let i = 0; i < 13; i++) { const a = Math.PI * (.06 + i * .88 / 12), on = (Math.floor(t * 5) + i) % 3 === 0, x = Math.cos(a) * 298, y = Math.sin(a) * 62 + FLOOR + 15; if (on) glow(c, x, y, 26, COLS[i % 6], .9); circ(c, x, y, 7, on ? '#ffffff' : light(COLS[i % 6], .25)); } }
const balloonArt = k => sprite('p-bal' + k, 110, 140, q => { const P = pen(q); P.p('M -7 54 L 7 54 L 0 42 Z', dark(k, .12), { d: 1.4 }).p('M 0 -52 C 30 -52 46 -30 44 -4 C 41 24 18 46 0 47 C -18 46 -41 24 -44 -4 C -46 -30 -30 -52 0 -52 Z', k, { d: 5 }); oval(q, -17, -26, 9, 15, 'rgba(255,255,255,.75)', .5); circ(q, -8, -42, 3.4, 'rgba(255,255,255,.7)'); });
function balloon(c, b, t) { if (b.off > 0) return; const x = b.x + Math.sin(t * 1.2 + b.f) * 14, y = b.y + Math.sin(t * 1.7 + b.f * 2) * 9; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y + 52); c.bezierCurveTo(x + Math.sin(t * 2 + b.f) * 16, y + 100, x - Math.sin(t * 2 + b.f) * 16, y + 140, x, y + 190); c.stroke(); put(c, balloonArt(b.col), x, y, 1, Math.sin(t * 1.2 + b.f) * .1); b.hit = [x, y]; }

// The present. `up` = how far the lid is lifted (0..1 peeking, more = flying away).
export function box(c, x, y, s, t, up, col) {
  const lift = Math.min(1, up) * 26, fly = Math.max(0, up - 1); c.save(); c.translate(x, y); c.scale(s, s); shade(c, 0, 2, 110, 15, .4);
  if (up > 0) { if (fly) { rr(c, -74, -126, 148, 40, 14, '#4a2a86'); rr(c, -64, -120, 128, 20, 9, '#ffe9a0'); } else rr(c, -76, -112 - lift, 152, 40 + lift, 10, '#38215f'); if (!fly && up > .25) for (const k of [-1, 1]) { oval(c, k * 24, -116, 15, 17, '#fff'); put(c, eyeBall('#35b4f0', s), k * 24 + Math.sin(t * 2) * 3, -115, .85); } if (fly) glow(c, 0, -104, 190, '#fff2a8', clamp(fly * 2, 0, 1)); }
  put(c, sprite('p-box' + col, 190, 140, q => { const P = pen(q), p = rrPath(-80, -54, 160, 110, 14); P.r(-80, -54, 160, 110, 14, col, { d: 5 }); q.save(); q.clip(p); for (const [x, y] of [[-60, -32], [-34, -10], [-64, 12], [-36, 34], [-66, 50], [36, -34], [62, -12], [34, 10], [64, 30], [38, 48]]) circ(q, x, y, 7.5, 'rgba(255,255,255,.45)'); q.restore(); P.r(-15, -54, 30, 110, 2, '#ffd84a', { d: 3 }); }, s), 0, -56);
  if (fly < 1) {
    c.save(); c.globalAlpha *= 1 - fly * fly; c.translate(fly * 130, -112 - lift - fly * 300); c.rotate(Math.sin(t * 3) * .03 * Math.min(1, up) + fly * 2.2);
    put(c, sprite('p-lid' + col, 210, 130, q => { q.translate(0, 26); const P = pen(q); for (const k of [-1, 1]) P.at(k * 4, -22, 0, 0, z => { q.scale(k, 1); z.p('M 0 0 C 10 -34 46 -46 56 -28 C 62 -10 34 4 0 2 Z', '#ffd84a', { d: 4 }).fp('M 14 -8 C 20 -24 38 -32 44 -24 C 46 -14 30 -6 14 -8 Z', 'rgba(170,110,10,.35)'); }); P.r(-92, -22, 184, 40, 12, light(col, .14), { d: 4 }).r(-17, -22, 34, 40, 3, '#ffd84a', { d: 3 }).e(0, -25, 14, 12, '#ffc61e', { d: 3 }); }, s), 0, 0); c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------- what happens when
const spots = [-520, -440, 442, 524, -484, 486], floor = p => p.btn.forEach((b, i) => { b.wait = .7 + i * .12; });
function open(p) { p.gs = 2; p.gt = 0; ui.unpoint(); sfx.pop(4); sfx.trumpet(); fx.stars(X + BOX, Y + 40, 18); fx.burst(X + BOX, Y + 40, { n: 26, speed: 560, kind: 'rect', size: 14, dir: -Math.PI / 2, spread: .9 }); fx.firework(X - 380, 170); fx.firework(X + 380, 200); }
Object.assign(show, {
  start(p) {
    p.bal = spots.map((x, i) => ({ x: X + x, y: view.b + 130 + i * 40, to: [300, 470, 330, 480, 610, 620][i], col: COLS[i], f: i * 1.7, off: 0 })); p.fire = .35; p.n = 0; p.hx = 0; p.gs = 0; p.gt = 0;
    p.gift = p.noGift ? null : giftFor(stage.name); if (p.gift) p.btn.forEach(b => { b.wait = 1e9; });
  },
  update(dt, p) {
    const t = p.t, g = p.gift; if (Math.random() < dt * 5 && t < 9) fx.add({ x: rnd(view.x, view.r), y: view.y - 20, vy: rnd(120, 220), vx: rnd(-40, 40), life: 4, size: rnd(9, 15), kind: 'rect', col: pick(COLS), vr: rnd(-6, 6) });
    p.fire -= dt; if (p.fire < 0 && p.n < 9 && p.gs !== 2) { const k = p.n++ % 2 ? 1 : -1; p.fire = p.n < 4 ? .55 : rnd(1.6, 3); fx.firework(X + k * rnd(300, 480), rnd(110, 280)); }
    for (const b of p.bal) { if (b.off > 0) { b.off -= dt; if (b.off <= 0) b.y = view.b + 130; } else b.y += (b.to - b.y) * Math.min(1, dt * 1.5); }
    if (!g) return; p.gt += dt; const aside = p.gs === 1 || p.gs === 2 ? 1 : 0; p.hx += (aside - p.hx) * Math.min(1, dt * 7);
    if (p.gs === 0 && t > 1.5 && (!speaking() || t > 5)) { p.gs = 1; p.gt = 0; sfx.whoosh(); }
    else if (p.gs === 1) { if (!p.down && p.gt > .5) { p.down = 1; sfx.land(); fx.puff(X + BOX, Y + FLOOR, 12, '#ffffff'); fx.shake(4); say(g.look, { once: true }); ui.point([[X + BOX, Y + 84]], 'tap', 1.6); } if (p.gt > 9) open(p); }
    else if (p.gs === 2) { if (!p.told && p.gt > .5) { p.told = 1; say(g.say, { once: true }); } if (p.gt > 2.2 && (!speaking() || p.gt > 4)) { p.gs = 3; p.gt = 0; sfx.whoosh(); } }
    else if (p.gs === 3 && p.gt > .55) { p.gs = 4; p.gt = 0; unwrap(g); sfx.good(); sfx.sparkle(); fx.stars(X, Y + 20, 22); fx.ring(X, Y + 20, '#fff', 210); floor(p); if (g.last) { say(g.all, { once: true }); p.n = 0; p.fire = .2; fx.confetti(90); } }
  },
  dim(c, a) { c.globalAlpha = a === undefined ? 1 : a; c.drawImage(night().cv, view.x - 2, view.y - 2, view.w + 4, view.h + 4); c.globalAlpha = 1; }, // the evening behind the stage
  draw(c, p) {
    const t = p.t, a = clamp(t * 3, 0, 1), k = ease.back(clamp(t * 2.4, 0, 1)), g = p.gift, mood = (p.gs === 4 && p.gt < 3.4) || p.gs === 2 || t % 5.5 < 1.5 ? 'star' : 'joy';
    c.globalAlpha = a; put(c, rays(), X, Y, 1.05, t * .22); for (const q of [-1, 1]) { c.save(); c.translate(X + q * 470, view.y - 30); c.rotate(q * (.52 + Math.sin(t * 1.1 + q) * .13)); put(c, beam(), 0, 380); c.restore(); } c.globalAlpha = 1;
    fx.paint(c, true); for (const b of p.bal) balloon(c, b, t);
    c.save(); c.translate(X, Y); const up = 1 - ease.outC(clamp(t * 2.6, 0, 1)); c.translate(0, up * 420); put(c, podium(), 0, FLOOR + 18 + 14); lights(c, t); c.restore();
    c.save(); c.translate(X - p.hx * 172, Y); glow(c, 0, 10, 290 * k, '#fff2b0', .7 * a); const s = Math.max(.01, k) * (1 - p.hx * .16); c.translate(0, FLOOR); c.scale(s, s); c.translate(0, -FLOOR);
    if (p.draw) p.draw(c, t, mood); else critter(c, p.who, 0, FLOOR, 1.55, Object.assign({ t, mood, pose: 'dance', seed: 1 }, p.look)); c.restore();
    if (g && p.gs > 0 && p.gs < 4) {
      const d = p.gs === 1 ? 1 - ease.bounce(clamp(p.gt / .75, 0, 1)) : 0, peek = p.gs === 1 ? clamp(Math.sin(p.gt * 2.6 - 1.2) * 1.6 - .5, 0, 1) : 1 + clamp(p.gt * 1.6, 0, 1), hop = p.gs === 1 ? Math.max(0, Math.sin(p.gt * 5.2)) * (p.gt > 1 ? 1 : 0) : 0, gone = p.gs === 3 ? 1 - clamp(p.gt * 2.4, 0, 1) : 1;
      c.save(); c.globalAlpha = gone; c.translate(X + BOX, Y + FLOOR - d * 560 - hop * 9); c.scale(1 + hop * -.03, 1 + hop * .04); box(c, 0, 0, 1.02, t, peek, '#ff5d8f'); c.restore();
      if (p.gs > 1) { const u = ease.back(clamp((p.gt - .1) * 1.7, 0, 1)), v = p.gs === 3 ? ease.io(clamp(p.gt / .55, 0, 1)) : 0, w = p.gs === 3 ? 1 : u, x = lerp(lerp(BOX, 70, clamp(w, 0, 1)), 0, v), y = lerp(lerp(60, -70, w), 10, v), z = Math.max(.02, lerp(w, .35, v)); c.save(); c.translate(X + x, Y + y); glow(c, 0, 0, 190 * z, '#fff6c0', .95); put(c, rays(), 0, 0, .3 * z, -t * .6); giftArt(c, g.key, 0, Math.sin(t * 3) * 5, 178 * z, t); for (let i = 0; i < 6; i++) { const q = t * 1.1 + i * TAU / 6; twinkle(c, Math.cos(q) * 128 * z, Math.sin(q) * 104 * z, 15, t * 3 + i * 1.3, '#fff'); } c.restore(); }
    }
    title(c, p.title, X, 124, 84, t, null, t - .12); fx.paint(c, false);
    for (const b of p.btn) if (b.sc > .01) drawBtn(c, b);
  },
  down(q, p) {
    if (p.gift && p.gs === 1 && p.gt > .6 && Math.abs(q.x - X - BOX) < 150 && Math.abs(q.y - Y - 70) < 150) { open(p); return; }
    for (const b of p.bal) if (!(b.off > 0) && b.hit && Math.hypot(q.x - b.hit[0], q.y - b.hit[1]) < 64) { b.off = 1.6; sfx.pop(5); sfx.crack(); fx.burst(b.hit[0], b.hit[1], { n: 18, kind: 'rect', size: 13, speed: 420, cols: [b.col, light(b.col, .4), '#ffffff'] }); fx.ring(b.hit[0], b.hit[1], '#fff', 70); return; }
    if (Math.abs(q.x - X) < 230 && Math.abs(q.y - Y - 40) < 170) { sfx.giggle(); fx.hearts(q.x, q.y - 20, 4); }
  }
});
export { INK, H, clay };
