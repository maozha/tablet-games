// A small 3D engine for toy bricks: rounded shapes with studs, one sun with soft shadows, shiny plastic. Plain WebGL 1, no libraries.
import { view } from './engine.js';
import { rgb } from './draw.js';

// ================================================================ matrices (column-major, like WebGL wants them)
export const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  move: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  scale: (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]),
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  // turn around the point (x, y, z)
  about(m, x, y, z) { return M4.mul(M4.mul(M4.move(x, y, z), m), M4.move(-x, -y, -z)); },
  chain(...l) { return l.reduce((a, b) => M4.mul(a, b)); },
  look(e, t) { let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l; let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l; const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx; return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]); },
  persp(f, asp, n, r, ox, oy) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, -(ox || 0), -(oy || 0), (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); },
  ortho(s, n, r) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]); }
};

// ================================================================ shapes
const NO = [0, 0, 0, 0];
export class Geo {
  constructor() { this.v = []; this.i = []; this.n = 0; }
  p(x, y, z, a, b, c, k) { k = k || NO; this.v.push(x, y, z, a, b, c, k[0], k[1], k[2], k[3]); return this.n++; }
  t(a, b, c) { this.i.push(a, b, c); return this; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); return this; }
  // a flat outline in (z, y), pulled out from x0 to x1, with softly rounded edges
  prism(poly, x0, x1, b, k) {
    const n = poly.length, E = poly.map((p, i) => { const q = poly[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }); let cz = 0, cy = 0; poly.forEach(p => { cz += p[0] / n; cy += p[1] / n; });
    const N = E.map((e, i) => { let nz = e[1], ny = -e[0]; const p = poly[i]; if (nz * (p[0] - cz) + ny * (p[1] - cy) < 0) { nz = -nz; ny = -ny; } return [nz, ny]; }), S = [], C = [[], []];
    for (let i = 0; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n], e = E[i], m = N[i], P = [p[0] + e[0] * b, p[1] + e[1] * b], Q = [q[0] - e[0] * b, q[1] - e[1] * b]; S.push([this.p(x0 + b, P[1], P[0], 0, m[1], m[0], k), this.p(x0 + b, Q[1], Q[0], 0, m[1], m[0], k), this.p(x1 - b, P[1], P[0], 0, m[1], m[0], k), this.p(x1 - b, Q[1], Q[0], 0, m[1], m[0], k)]); const f = E[(i + n - 1) % n], cp = [p[0] + (e[0] - f[0]) * b, p[1] + (e[1] - f[1]) * b]; C[0].push(this.p(x0, cp[1], cp[0], -1, 0, 0, k)); C[1].push(this.p(x1, cp[1], cp[0], 1, 0, 0, k)); }
    for (let i = 0; i < n; i++) { const s = S[i], r = S[(i + n - 1) % n], j = (i + 1) % n; this.q(s[0], s[1], s[3], s[2]); this.q(r[1], s[0], s[2], r[3]); this.q(s[0], s[1], C[0][j], C[0][i]); this.q(s[2], s[3], C[1][j], C[1][i]); this.t(r[1], s[0], C[0][i]); this.t(r[3], s[2], C[1][i]); if (i > 1) { this.t(C[0][0], C[0][i - 1], C[0][i]); this.t(C[1][0], C[1][i - 1], C[1][i]); } } return this;
  }
  box(x0, y0, z0, x1, y1, z1, b, k) { return this.prism([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], x0, x1, b, k); }
  // upright round shape made of rings [radius, height]; neighbours blend smoothly, a repeated ring makes an edge
  lathe(x, z, rings, seg, k, cap) {
    const R = []; rings.forEach((r, i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)]; let nr = 0, ny = 0; for (const [p, q] of [[a, r], [r, b]]) { const dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy); if (l) { nr += dy / l; ny += -dr / l; } } const l = Math.hypot(nr, ny) || 1, ids = []; for (let j = 0; j < seg; j++) { const u = j / seg * Math.PI * 2, c = Math.cos(u), s = Math.sin(u); ids.push(this.p(x + c * r[0], r[1], z + s * r[0], c * nr / l, ny / l, s * nr / l, k)); } R.push(ids); });
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < seg; j++) { const m = (j + 1) % seg; this.q(R[i][j], R[i][m], R[i + 1][m], R[i + 1][j]); }
    if (cap !== false) { const top = rings[rings.length - 1], c = this.p(x, top[1], z, 0, 1, 0, k), ids = []; for (let j = 0; j < seg; j++) { const u = j / seg * Math.PI * 2; ids.push(this.p(x + Math.cos(u) * top[0], top[1], z + Math.sin(u) * top[0], 0, 1, 0, k)); } for (let j = 0; j < seg; j++) this.t(c, ids[j], ids[(j + 1) % seg]); } return this;
  }
  stud(x, y, z, k, r, seg) { r = r || .3; return this.lathe(x, z, [[r, y - .02], [r, y + .15], [r - .045, y + .195]], seg || 20, k); }
  ball(x, y, z, rx, ry, rz, k, seg) { seg = seg || 14; const H = Math.round(seg * .6), R = []; for (let i = 0; i <= H; i++) { const a = -Math.PI / 2 + i / H * Math.PI, ids = []; for (let j = 0; j < seg; j++) { const u = j / seg * Math.PI * 2, nx = Math.cos(a) * Math.cos(u), ny = Math.sin(a), nz = Math.cos(a) * Math.sin(u), l = Math.hypot(nx / rx, ny / ry, nz / rz); ids.push(this.p(x + nx * rx, y + ny * ry, z + nz * rz, nx / rx / l, ny / ry / l, nz / rz / l, k)); } R.push(ids); } for (let i = 0; i < H; i++) for (let j = 0; j < seg; j++) this.q(R[i][j], R[i][(j + 1) % seg], R[i + 1][(j + 1) % seg], R[i + 1][j]); return this; }
  // run fn over the points added since `from` (used to turn a shape on its side)
  turn(from, fn) { for (let i = from; i < this.n; i++) { const o = i * 10, p = fn(this.v[o], this.v[o + 1], this.v[o + 2]), q = fn(this.v[o + 3], this.v[o + 4], this.v[o + 5]); for (let j = 0; j < 3; j++) { this.v[o + j] = p[j]; this.v[o + 3 + j] = q[j]; } } return this; }
}
const cc = (h, a) => { const c = rgb(h); return [c[0] / 255, c[1] / 255, c[2] / 255, a === undefined ? 1 : a]; };
export { cc as colour };

// ================================================================ drawing
const VS = 'attribute vec3 p;attribute vec3 n;attribute vec4 k;uniform mat4 M,V,L;varying vec3 vN,vP;varying vec4 vK,vS;void main(){vec4 w=M*vec4(p,1.);vP=w.xyz;vN=mat3(M[0].xyz,M[1].xyz,M[2].xyz)*n;vK=k;vS=L*(w+vec4(normalize(vN)*.05,0.));gl_Position=V*w;}';
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN,vP;varying vec4 vK,vS;uniform vec4 C;uniform vec3 E,D;uniform float G,S;uniform sampler2D T;
float dep(vec2 u){return dot(texture2D(T,u),vec4(1.,1./255.,1./65025.,1./16581375.));}
float shade(float nl){vec3 s=vS.xyz/vS.w*.5+.5;if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.)return 1.;const float k=1./1024.;float z=s.z-.0005-.0012*(1.-nl);vec2 q=s.xy*1024.,f=fract(q),o=(floor(q)+.5)*k;vec3 w=vec3(1.-f.x,1.,f.x);
return (dot(w,vec3(step(z,dep(o+vec2(-k,-k))),step(z,dep(o+vec2(0.,-k))),step(z,dep(o+vec2(k,-k)))))*(1.-f.y)
+dot(w,vec3(step(z,dep(o+vec2(-k,0.))),step(z,dep(o)),step(z,dep(o+vec2(k,0.)))))+dot(w,vec3(step(z,dep(o+vec2(-k,k))),step(z,dep(o+vec2(0.,k))),step(z,dep(o+vec2(k,k)))))*f.y)*.25;}
void main(){vec3 N=normalize(vN),W=normalize(E-vP);if(dot(N,W)<0.)N=-N;float nl=max(dot(N,D),0.);float s=S>.5&&(nl>0.||G<-.5)?shade(nl):1.;
if(G<-.5){gl_FragColor=vec4(vec3(.13,.07,.32)*(1.-s)*.34,(1.-s)*.34);return;}
vec3 b=mix(C.rgb,vK.rgb,vK.a);b*=b;vec3 am=mix(vec3(.40,.34,.46),vec3(.62,.68,.80),N.y*.5+.5);vec3 c=b*(am*.78+vec3(1.02,.96,.84)*nl*(.18+.82*s)*.92);
vec3 H=normalize(D+W);float hh=max(dot(N,H),0.),sp=(pow(hh,80.)*.46+pow(hh,14.)*.09)*(.2+.8*s);float fr=pow(1.-max(dot(N,W),0.),4.);c+=vec3(sp)+vec3(.55,.68,.95)*fr*.16;c=sqrt(c);c=mix(c,vec3(1.),G);gl_FragColor=vec4(c*C.a,C.a);}`;
const VD = 'attribute vec3 p;uniform mat4 M,V;varying float z;void main(){gl_Position=V*M*vec4(p,1.);z=gl_Position.z*.5+.5;}';
const FD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying float z;void main(){vec4 e=fract(z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const VB = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,.9999,1.);}', FB = 'precision mediump float;varying vec2 u;uniform sampler2D T;void main(){gl_FragColor=texture2D(T,vec2(u.x,1.-u.y));}';

const SUN = (() => { const d = [-.42, .82, .5], l = Math.hypot(...d); return d.map(v => v / l); })();
export const three = { ok: true, canvas: null, gl: null, meshes: new Map(), prog: {}, q: 2, bg: null, bgSrc: null, born: 0, gone: 0 }; // born: counts how often the 3D memory was set up
function program(gl, v, f) { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); } return { p, u, a }; }
export const ready3d = () => !!three.gl && !three.gl.isContextLost();
export function init3d(again) {
  if (ready3d() && !again) return three.ok;
  let cv = document.getElementById('gl'); if (three.gl && three.canvas === cv && !ready3d()) { const n = cv.cloneNode(false); cv.parentNode.replaceChild(n, cv); cv = n; } three.canvas = cv; // its memory is gone: start with a fresh canvas
  try {
    const at = { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false }, gl = three.gl = cv.getContext('webgl', at) || cv.getContext('experimental-webgl', at); if (!gl) { three.ok = false; return false; }
    three.meshes = new Map(); three.prog = { main: program(gl, VS, FS), dep: program(gl, VD, FD), bg: program(gl, VB, FB) }; three.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, three.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    three.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, three.st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    three.fb = gl.createFramebuffer(); const rb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, three.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, three.st, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1024, 1024); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null); three.bgTex = null; three.ok = true;
    three.born++; three.gone = 0; if (!cv.watched) { cv.watched = true; cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { if (three.canvas === cv) renew(); }); }
  } catch (e) { three.ok = false; three.err = String(e); } return three.ok;
}
// A tablet may take the 3D memory away while the app is in the background. Build everything again when it comes back, or after two seconds without it.
function renew() { if (!init3d(true)) return; size3d(); if (three.bgSrc) setBack(three.bgSrc); }
function check3d() { if (ready3d()) return true; const now = performance.now(); if (!three.gone) three.gone = now; else if (now - three.gone > 2000) { three.gone = 0; renew(); } return ready3d(); }
export function size3d() { const cv = three.canvas; if (!cv) return; const k = Math.min(window.devicePixelRatio || 1, three.q), w = Math.max(2, Math.round(view.cw * k)), h = Math.max(2, Math.round(view.ch * k)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
export function mesh(key, build) { let m = three.meshes.get(key); if (m) return m; const gl = three.gl, g = new Geo(); build(g); m = { n: g.i.length, v: gl.createBuffer(), i: gl.createBuffer() }; gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW); three.meshes.set(key, m); return m; }
export function setBack(cv) { const gl = three.gl; three.bgSrc = cv; if (!gl) return; if (!three.bgTex) three.bgTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, three.bgTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, cv); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }

// cam: {t: target, az, el, d: distance, ox, oy: picture offset}
export function camera(cam, asp) { const ce = Math.cos(cam.el), e = [cam.t[0] + Math.sin(cam.az) * ce * cam.d, cam.t[1] + Math.sin(cam.el) * cam.d, cam.t[2] + Math.cos(cam.az) * ce * cam.d], f = cam.f || .5, P = M4.persp(f, asp, 1, 120, cam.ox || 0, cam.oy || 0), V = M4.look(e, cam.t); return { e, V, P, VP: M4.mul(P, V), f, asp, ox: cam.ox || 0, oy: cam.oy || 0 }; }
const one = new Float32Array(16);
function bind(gl, P, m) { gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.enableVertexAttribArray(P.a.p); gl.vertexAttribPointer(P.a.p, 3, gl.FLOAT, false, 40, 0); if (P.a.n !== undefined) { gl.enableVertexAttribArray(P.a.n); gl.vertexAttribPointer(P.a.n, 3, gl.FLOAT, false, 40, 12); } if (P.a.k !== undefined) { gl.enableVertexAttribArray(P.a.k); gl.vertexAttribPointer(P.a.k, 4, gl.FLOAT, false, 40, 24); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); }
function off(gl) { for (let i = 0; i < 4; i++) gl.disableVertexAttribArray(i); }
// items: {m: mesh, M: matrix, col: '#rrggbb', a: alpha, glow, flat (no shadow cast), floor (only catches shadows)}
export function render3d(items, C, o) {
  if (!check3d()) return; const gl = three.gl; o = o || {}; const s = o.size || 13, t = o.at || [0, 0, 0], L = M4.mul(M4.ortho(s, 10, 70), M4.look([t[0] + SUN[0] * 40, t[1] + SUN[1] * 40, t[2] + SUN[2] * 40], t));
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); off(gl);
  let P = three.prog.dep; gl.bindFramebuffer(gl.FRAMEBUFFER, three.fb); gl.viewport(0, 0, 1024, 1024); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.V, false, L); let last = null; for (const q of items) { if (q.flat || q.floor || (q.a !== undefined && q.a < 1)) continue; if (q.m !== last) { bind(gl, P, q.m); last = q.m; } gl.uniformMatrix4fv(P.u.M, false, q.M); gl.drawElements(gl.TRIANGLES, q.m.n, gl.UNSIGNED_SHORT, 0); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); const vp = o.vp || [0, 0, three.canvas.width, three.canvas.height]; gl.viewport(vp[0], vp[1], vp[2], vp[3]); if (o.vp) { gl.enable(gl.SCISSOR_TEST); gl.scissor(vp[0], vp[1], vp[2], vp[3]); } gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); off(gl);
  if (o.back && three.bgTex) { P = three.prog.bg; gl.useProgram(P.p); gl.depthMask(false); gl.bindBuffer(gl.ARRAY_BUFFER, three.quad); gl.enableVertexAttribArray(P.a.p); gl.vertexAttribPointer(P.a.p, 2, gl.FLOAT, false, 0, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, three.bgTex); gl.uniform1i(P.u.T, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); off(gl); }
  P = three.prog.main; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.V, false, C.VP); gl.uniformMatrix4fv(P.u.L, false, L); gl.uniform3fv(P.u.E, C.e); gl.uniform3fv(P.u.D, SUN); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, three.st); gl.uniform1i(P.u.T, 0); last = null; let blend = false;
  const draw = q => { if (q.m !== last) { bind(gl, P, q.m); last = q.m; } const c = q.rgb || (q.rgb = cc(q.col || '#ffffff')), a = q.a === undefined ? 1 : q.a; gl.uniformMatrix4fv(P.u.M, false, q.M); gl.uniform4f(P.u.C, c[0], c[1], c[2], a); gl.uniform1f(P.u.G, q.floor ? -1 : q.glow || 0); gl.uniform1f(P.u.S, q.noShade ? 0 : 1); gl.drawElements(gl.TRIANGLES, q.m.n, gl.UNSIGNED_SHORT, 0); };
  for (const q of items) if (!q.floor && !(q.a !== undefined && q.a < 1)) draw(q); for (const q of items) if (q.floor || (q.a !== undefined && q.a < 1)) { if (!blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); blend = true; } gl.depthMask(false); draw(q); gl.depthMask(true); } gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
}
// a still picture on its own canvas (for buttons, plans and the shelf)
// moves the camera so that all these points are in the picture, centred, filling this much of it; `min`: come no closer than this
export function fit(cam, pts, asp, fill, min) {
  const q = Object.assign({}, cam, { ox: 0, oy: 0 });
  for (let n = 0; n < 8; n++) {
    const m = camera(q, asp).VP; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], x = (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, y = (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    q.ox -= (x0 + x1) / 2; q.oy -= (y0 + y1) / 2; q.d = Math.max(min || 2, q.d * Math.max(x1 - x0, y1 - y0) / 2 / fill);
  }
  return q;
}
const EMPTY = document.createElement('canvas'); EMPTY.width = EMPTY.height = 2; EMPTY.born = 0;
export function photo(items, cam, w, h, o) {
  if (!check3d()) return EMPTY; size3d(); const k = Math.min(1, three.canvas.width / w, three.canvas.height / h), pw = Math.floor(w * k), ph = Math.floor(h * k), C = camera(cam, w / h); render3d(items, C, Object.assign({ vp: [0, 0, pw, ph] }, o)); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(three.canvas, 0, three.canvas.height - ph, pw, ph, 0, 0, w, h); cv.born = three.born; return cv;
} // born 0: there is no 3D memory right now, so do not keep the picture
// 3D point -> stage point, and stage point -> ray into the scene
export function project(C, p) { const m = C.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], x = (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, y = (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w; return [view.x + (x + 1) / 2 * view.w, view.y + (1 - y) / 2 * view.h, w]; }
export function ray(C, sx, sy) { const x = (sx - view.x) / view.w * 2 - 1, y = 1 - (sy - view.y) / view.h * 2, t = Math.tan(C.f / 2), vx = (x - C.ox) * t * C.asp, vy = (y - C.oy) * t, V = C.V, d = [V[0] * vx + V[1] * vy - V[2], V[4] * vx + V[5] * vy - V[6], V[8] * vx + V[9] * vy - V[10]], l = Math.hypot(d[0], d[1], d[2]); return { o: C.e, d: d.map(v => v / l) }; }
export { SUN, one };
