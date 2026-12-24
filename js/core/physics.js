// A small 2D physics engine: circles, thick lines (capsules) and convex shapes, stacking, friction, bouncing, hinges,
// moving belts, wind and sensors. Sequential impulses with warm starting; fixed small steps, so a level always plays the same way.
const SLOP = .6;
let NEXT = 1;

export class World {
  constructor(o) {
    o = o || {};
    this.g = o.g === undefined ? 1500 : o.g; this.bodies = []; this.hinges = []; this.zones = []; this.old = new Map(); this.contacts = []; this.touch = new Map();
    this.t = 0; this.acc = 0; this.h = o.h || 1 / 120; this.it = o.it || 10; this.onBegin = null; this.onEnd = null; this.vmax = o.vmax || 1700;
  }
  add(b) { b.id = NEXT++; b.world = this; this.bodies.push(b); sync(b, true); return b; }
  remove(b) { const i = this.bodies.indexOf(b); if (i >= 0) this.bodies.splice(i, 1); this.hinges = this.hinges.filter(j => j.a !== b && j.b !== b); b.gone = true; for (const k of Array.from(this.touch.keys())) { const q = this.touch.get(k); if (q[0] === b || q[1] === b) this.touch.delete(k); } }
  circle(x, y, r, o) { return this.add(body({ k: 'c', r, R: r }, x, y, 0, o, Math.PI * r * r, r * r / 2)); }
  poly(x, y, v, o) {
    // centre the shape on its centre of mass
    let A = 0, cx = 0, cy = 0, I = 0; const n = v.length; for (let i = 0; i < n; i++) { const p = v[i], q = v[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; A += c / 2; cx += (p[0] + q[0]) * c / 6; cy += (p[1] + q[1]) * c / 6; } if (A < 0) { v = v.slice().reverse(); A = -A; cx = -cx; cy = -cy; } cx /= A; cy /= A;
    const w = v.map(p => [p[0] - cx, p[1] - cy]); for (let i = 0; i < n; i++) { const p = w[i], q = w[(i + 1) % n], c = Math.abs(p[0] * q[1] - q[0] * p[1]); I += c * (p[0] * p[0] + p[0] * q[0] + q[0] * q[0] + p[1] * p[1] + p[1] * q[1] + q[1] * q[1]) / 12; }
    const a = (o && o.a) || 0, c = Math.cos(a), s = Math.sin(a), N = w.map((p, i) => { const q = w[(i + 1) % n], ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey); return [ey / L, -ex / L]; });
    return this.add(body({ k: 'p', v: w, n: N, R: Math.max(...w.map(p => Math.hypot(p[0], p[1]))) }, x + cx * c - cy * s, y + cx * s + cy * c, a, o, A, I / A));
  }
  box(x, y, w, h, o) { return this.poly(x, y, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], o); }
  // thick line with round ends, always fixed unless moved by hand
  wall(x0, y0, x1, y1, r, o) {
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2, L = Math.hypot(x1 - x0, y1 - y0) / 2, a = Math.atan2(y1 - y0, x1 - x0), v = [[-L, -r], [L, -r], [L, r], [-L, r]];
    return this.add(body({ k: 'l', L, r, v, n: [[0, -1], [1, 0], [0, 1], [-1, 0]], R: L + r }, x, y, a, Object.assign({ fixed: true }, o), 1, 1));
  }
  // hinge: b turns around the point (x, y); a = null pins it to the world. lo / hi limit the angle.
  hinge(a, b, x, y, o) { const l = q => { if (!q) return [x, y]; const dx = x - q.x, dy = y - q.y; return [dx * q.c + dy * q.s, -dx * q.s + dy * q.c]; }; const j = Object.assign({ a, b, la: l(a), lb: l(b), jx: 0, jy: 0, jl: 0, lo: -1e9, hi: 1e9, ref: b.a - (a ? a.a : 0) }, o); this.hinges.push(j); return j; }
  zone(z) { this.zones.push(z); return z; }
  run(dt) { this.acc = Math.min(this.acc + dt, .1); while (this.acc >= this.h - 1e-9) { this.step(); this.acc -= this.h; } }

  step() {
    const h = this.h, B = this.bodies; this.t += h;
    for (const b of B) {
      if (b.kin) { b.vx = b.mx || 0; b.vy = b.my || 0; b.w = b.mw || 0; } if (!b.im) continue;
      b.vy += this.g * b.gs * h; for (const z of this.zones) if (z.on !== false && b.x > z.x && b.x < z.x + z.w && b.y > z.y && b.y < z.y + z.h && !(z.skip && z.skip(b))) { const k = (z.fall ? z.fall(b) : 1) * (b.wind === undefined ? 1 : b.wind); b.vx += (z.fx || 0) * k * h; b.vy += (z.fy || 0) * k * h; if (z.drag) { const d = Math.exp(-z.drag * h); b.vx *= d; b.vy *= d; } }
      if (b.damp) { const d = Math.exp(-b.damp * h); b.vx *= d; b.vy *= d; } b.w *= Math.exp(-(b.rd === undefined ? .25 : b.rd) * h); const v = Math.hypot(b.vx, b.vy); if (v > this.vmax) { b.vx *= this.vmax / v; b.vy *= this.vmax / v; }
    }
    this.collide(); this.solve(h);
    for (const b of B) { if (b.im || b.kin) { b.x += b.vx * h + b.bx; b.y += b.vy * h + b.by; b.a += b.w * h + b.bw; b.bx = b.by = b.bw = 0; sync(b); } }
  }

  collide() {
    const B = this.bodies, C = [], n = B.length, now = new Map();
    for (let i = 0; i < n; i++) {
      const a = B[i]; for (let j = i + 1; j < n; j++) {
        const b = B[j]; if (!a.im && !b.im) continue; if (a.off || b.off) continue; const R = a.sh.R + b.sh.R; if (Math.abs(a.x - b.x) > R || Math.abs(a.y - b.y) > R) continue; if (a.grp && a.grp === b.grp) continue; if ((a.not && a.not(b)) || (b.not && b.not(a))) continue;
        const m = manifold(a, b); if (!m) continue; const key = a.id * 100003 + b.id, sens = a.sensor || b.sensor; now.set(key, [a, b]); if (!this.touch.has(key) && this.onBegin) { const c = m[0], rv = Math.abs((b.vx - a.vx) * c.nx + (b.vy - a.vy) * c.ny); this.onBegin(a, b, rv, c); } if (sens) continue;
        const f = Math.sqrt(a.f * b.f), e = Math.max(a.e, b.e), belt = (a.belt || 0) - (b.belt || 0); for (const c of m) { c.a = a; c.b = b; c.f = f; c.e = e; c.belt = belt; c.key = key * 8 + c.id; const o = this.old.get(c.key); c.pn = o ? o.pn : 0; c.pt = o ? o.pt : 0; C.push(c); }
      }
    }
    for (const [k, q] of this.touch) if (!now.has(k) && this.onEnd) this.onEnd(q[0], q[1]); this.touch = now; this.contacts = C;
  }

  solve(h) {
    const C = this.contacts, J = this.hinges.filter(j => !j.off);
    for (const j of J) {
      const a = j.a, b = j.b; j.ra = a ? [j.la[0] * a.c - j.la[1] * a.s, j.la[0] * a.s + j.la[1] * a.c] : [0, 0]; j.rb = [j.lb[0] * b.c - j.lb[1] * b.s, j.lb[0] * b.s + j.lb[1] * b.c]; const pa = a ? [a.x + j.ra[0], a.y + j.ra[1]] : j.la, pb = [b.x + j.rb[0], b.y + j.rb[1]];
      const ima = a ? a.im : 0, iia = a ? a.ii : 0, k11 = ima + b.im + iia * j.ra[1] * j.ra[1] + b.ii * j.rb[1] * j.rb[1], k12 = -iia * j.ra[0] * j.ra[1] - b.ii * j.rb[0] * j.rb[1], k22 = ima + b.im + iia * j.ra[0] * j.ra[0] + b.ii * j.rb[0] * j.rb[0], d = 1 / (k11 * k22 - k12 * k12); j.k = [k22 * d, -k12 * d, k11 * d]; j.ex = (pb[0] - pa[0]) * .2 / h; j.ey = (pb[1] - pa[1]) * .2 / h;
      const an = b.a - (a ? a.a : 0) - j.ref; j.st = an < j.lo ? -1 : an > j.hi ? 1 : 0; j.eb = j.st < 0 ? (an - j.lo) * .2 / h : j.st > 0 ? (an - j.hi) * .2 / h : 0; j.mw = 1 / (iia + b.ii); if (!j.st) j.jl = 0; imp(a, b, j.jx, j.jy, j.ra, j.rb); if (a) a.w -= iia * j.jl; b.w += b.ii * j.jl;
    }
    for (const c of C) {
      const a = c.a, b = c.b, rax = c.x - a.x, ray = c.y - a.y, rbx = c.x - b.x, rby = c.y - b.y, nx = c.nx, ny = c.ny, tx = -ny, ty = nx; c.rax = rax; c.ray = ray; c.rbx = rbx; c.rby = rby;
      const an = rax * ny - ray * nx, bn = rbx * ny - rby * nx, at = rax * ty - ray * tx, bt = rbx * ty - rby * tx; c.mn = 1 / (a.im + b.im + a.ii * an * an + b.ii * bn * bn); c.mt = 1 / (a.im + b.im + a.ii * at * at + b.ii * bt * bt); c.pb = 0;
      const dv = (b.vx - b.w * rby - a.vx + a.w * ray) * nx + (b.vy + b.w * rbx - a.vy - a.w * rax) * ny; c.v0 = dv < -60 ? -c.e * dv : 0; c.bi = Math.max(0, -c.sep - SLOP) * .18; const px = c.pn * nx + c.pt * tx, py = c.pn * ny + c.pt * ty; hit(a, b, c, px, py);
    }
    for (let i = 0; i < this.it; i++) {
      for (const j of J) {
        const a = j.a, b = j.b; if (j.motor) { const dw = b.w - (a ? a.w : 0) - j.motor; let p = -dw * j.mw; const m = (j.torque || 1e9) * h, o = j.jm || 0; j.jm = Math.max(-m, Math.min(m, o + p)); p = j.jm - o; if (a) a.w -= a.ii * p; b.w += b.ii * p; }
        if (j.st) { const dw = b.w - (a ? a.w : 0) + j.eb; let p = -dw * j.mw; const o = j.jl; j.jl = j.st < 0 ? Math.max(0, o + p) : Math.min(0, o + p); p = j.jl - o; if (a) a.w -= a.ii * p; b.w += b.ii * p; }
        const vx = b.vx - b.w * j.rb[1] - (a ? a.vx - a.w * j.ra[1] : 0) + j.ex, vy = b.vy + b.w * j.rb[0] - (a ? a.vy + a.w * j.ra[0] : 0) + j.ey, px = -(j.k[0] * vx + j.k[1] * vy), py = -(j.k[1] * vx + j.k[2] * vy); j.jx += px; j.jy += py; imp(a, b, px, py, j.ra, j.rb);
      }
      for (const c of C) {
        const a = c.a, b = c.b, nx = c.nx, ny = c.ny, tx = -ny, ty = nx; let vx = b.vx - b.w * c.rby - a.vx + a.w * c.ray, vy = b.vy + b.w * c.rbx - a.vy - a.w * c.rax;
        let pt = -(vx * tx + vy * ty + c.belt) * c.mt; const mx = c.f * c.pn, ot = c.pt; c.pt = Math.max(-mx, Math.min(mx, ot + pt)); pt = c.pt - ot; hit(a, b, c, pt * tx, pt * ty);
        vx = b.vx - b.w * c.rby - a.vx + a.w * c.ray; vy = b.vy + b.w * c.rbx - a.vy - a.w * c.rax; let pn = -(vx * nx + vy * ny - c.v0) * c.mn; const on = c.pn; c.pn = Math.max(0, on + pn); pn = c.pn - on; hit(a, b, c, pn * nx, pn * ny);
        if (c.bi > 0) { const bv = (b.bx - b.bw * c.rby - a.bx + a.bw * c.ray) * nx + (b.by + b.bw * c.rbx - a.by - a.bw * c.rax) * ny; let p = (c.bi - bv) * c.mn; const o = c.pb; c.pb = Math.max(0, o + p); p = c.pb - o; const X = p * nx, Y = p * ny; a.bx -= X * a.im; a.by -= Y * a.im; a.bw -= (c.rax * Y - c.ray * X) * a.ii; b.bx += X * b.im; b.by += Y * b.im; b.bw += (c.rbx * Y - c.rby * X) * b.ii; }
      }
    }
    this.old = new Map(); for (const c of C) this.old.set(c.key, c);
  }
}
function imp(a, b, px, py, ra, rb) { if (a) { a.vx -= px * a.im; a.vy -= py * a.im; a.w -= (ra[0] * py - ra[1] * px) * a.ii; } b.vx += px * b.im; b.vy += py * b.im; b.w += (rb[0] * py - rb[1] * px) * b.ii; }
function hit(a, b, c, px, py) { a.vx -= px * a.im; a.vy -= py * a.im; a.w -= (c.rax * py - c.ray * px) * a.ii; b.vx += px * b.im; b.vy += py * b.im; b.w += (c.rbx * py - c.rby * px) * b.ii; }

function body(sh, x, y, a, o, area, k2) {
  o = o || {}; const b = Object.assign({ sh, x, y, a: a || 0, vx: 0, vy: 0, w: 0, bx: 0, by: 0, bw: 0, f: .5, e: .05, gs: 1, tag: '', d: 1 }, o); if (a !== undefined && !o.a) b.a = a; b.im = o.fixed || o.kin ? 0 : 1 / (area * b.d * .001); b.ii = b.im && !o.noSpin ? b.im / k2 : 0; b.mass = b.im ? 1 / b.im : 0; return b;
}
export function freeze(b) { b.im0 = b.im; b.ii0 = b.ii; b.im = b.ii = 0; b.vx = b.vy = b.w = 0; } export function thaw(b) { if (b.im0) { b.im = b.im0; b.ii = b.ii0; } }
export function sync(b, all) { if (!all && !b.im && !b.kin && !b.moved) return; b.c = Math.cos(b.a); b.s = Math.sin(b.a); const S = b.sh; if (S.v) { if (!b.wv) { b.wv = S.v.map(() => [0, 0]); b.wn = S.n.map(() => [0, 0]); } for (let i = 0; i < S.v.length; i++) { const p = S.v[i], q = S.n[i]; b.wv[i][0] = b.x + p[0] * b.c - p[1] * b.s; b.wv[i][1] = b.y + p[0] * b.s + p[1] * b.c; b.wn[i][0] = q[0] * b.c - q[1] * b.s; b.wn[i][1] = q[0] * b.s + q[1] * b.c; } } }
export function place(b, x, y, a) { b.x = x; b.y = y; if (a !== undefined) b.a = a; sync(b, true); }

// ---------------------------------------------------------------- touching shapes: a list of contact points, normal from a to b
function manifold(a, b) {
  const p = a.sh.k, q = b.sh.k; if (p === 'c' && q === 'c') return cc(a.x, a.y, a.sh.r, b.x, b.y, b.sh.r); if (p === 'c') return flip(q === 'l' ? lc(b, a) : pc(b, a)); if (q === 'c') return p === 'l' ? lc(a, b) : pc(a, b); return pp(a, b);
}
function flip(m) { if (m) for (const c of m) { c.nx = -c.nx; c.ny = -c.ny; } return m; }
function cc(ax, ay, ar, bx, by, br) { const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy, R = ar + br; if (d2 > R * R) return null; const d = Math.sqrt(d2) || .001, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : -1; return [{ x: ax + nx * (ar + (d - R) / 2), y: ay + ny * (ar + (d - R) / 2), nx, ny, sep: d - R, id: 0 }]; }
function lc(l, b) { const L = l.sh.L, dx = b.x - l.x, dy = b.y - l.y, u = Math.max(-L, Math.min(L, dx * l.c + dy * l.s)); return cc(l.x + u * l.c, l.y + u * l.s, l.sh.r, b.x, b.y, b.sh.r); }
function pc(p, b) {
  const V = p.wv, N = p.wn, n = V.length, r = b.sh.r; let k = 0, m = -1e9; for (let i = 0; i < n; i++) { const s = N[i][0] * (b.x - V[i][0]) + N[i][1] * (b.y - V[i][1]); if (s > r) return null; if (s > m) { m = s; k = i; } } const v = V[k], w = V[(k + 1) % n]; if (m < .0001) return [{ x: b.x - N[k][0] * (r + m) / 2, y: b.y - N[k][1] * (r + m) / 2, nx: N[k][0], ny: N[k][1], sep: m - r, id: 0 }];
  const ex = w[0] - v[0], ey = w[1] - v[1], u = ((b.x - v[0]) * ex + (b.y - v[1]) * ey) / (ex * ex + ey * ey); if (u > 0 && u < 1) return [{ x: b.x - N[k][0] * m, y: b.y - N[k][1] * m, nx: N[k][0], ny: N[k][1], sep: m - r, id: 0 }]; const q = u <= 0 ? v : w, dx = b.x - q[0], dy = b.y - q[1], d = Math.hypot(dx, dy); if (d > r || !d) return null; return [{ x: q[0], y: q[1], nx: dx / d, ny: dy / d, sep: d - r, id: 0 }];
}
function axis(A, B) { let m = -1e9, k = 0; for (let i = 0; i < A.wv.length; i++) { const n = A.wn[i], v = A.wv[i]; let s = 1e9; for (const q of B.wv) { const d = n[0] * (q[0] - v[0]) + n[1] * (q[1] - v[1]); if (d < s) s = d; } if (s > m) { m = s; k = i; } } return [m, k]; }
function pp(a, b) {
  const [sa, ka] = axis(a, b); if (sa > 0) return null; const [sb, kb] = axis(b, a); if (sb > 0) return null; const fl = sb > sa * .95 + .2, R = fl ? b : a, I = fl ? a : b, k = fl ? kb : ka, n = R.wn[k], v1 = R.wv[k], v2 = R.wv[(k + 1) % R.wv.length]; let bi = 0, bd = 1e9; for (let i = 0; i < I.wn.length; i++) { const d = I.wn[i][0] * n[0] + I.wn[i][1] * n[1]; if (d < bd) { bd = d; bi = i; } }
  let P = [I.wv[bi].slice(), I.wv[(bi + 1) % I.wv.length].slice()]; const tx = v2[0] - v1[0], ty = v2[1] - v1[1], L = Math.hypot(tx, ty), T = [tx / L, ty / L]; const clip = (P0, nx, ny, o) => { const d0 = nx * P0[0][0] + ny * P0[0][1] - o, d1 = nx * P0[1][0] + ny * P0[1][1] - o, out = []; if (d0 <= 0) out.push(P0[0]); if (d1 <= 0) out.push(P0[1]); if (d0 * d1 < 0) { const u = d0 / (d0 - d1); out.push([P0[0][0] + (P0[1][0] - P0[0][0]) * u, P0[0][1] + (P0[1][1] - P0[0][1]) * u]); } return out; };
  P = clip(P, -T[0], -T[1], -(T[0] * v1[0] + T[1] * v1[1])); if (P.length < 2) return null; P = clip(P, T[0], T[1], T[0] * v2[0] + T[1] * v2[1]); if (P.length < 2) return null; const out = []; P.forEach((q, i) => { const s = n[0] * (q[0] - v1[0]) + n[1] * (q[1] - v1[1]); if (s <= 0) out.push({ x: q[0] - n[0] * s / 2, y: q[1] - n[1] * s / 2, nx: fl ? -n[0] : n[0], ny: fl ? -n[1] : n[1], sep: s, id: i + (fl ? 2 : 0) }); }); return out.length ? out : null;
}
