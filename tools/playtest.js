// Plays every level of every game by itself, with the same taps and drags a child would make.
// Start the development server, open http://localhost:8377/ and run in the browser console:
//   const T = await import('/tools/playtest.js'); T.run();   // or T.run(['roly', 'leaf'])
//   PT                                                       // results while it runs
// It reports levels that cannot be finished, spoken lines that are missing from the voice pack, errors and drawing time.
const W = () => window.WI, E = () => W().engine, scene = () => E().stage.scene, mod = id => import('/js/games/' + id + '.js');
const F = 1 / 30, party = () => W().ui.partying, run = s => W().run(s, F), show = (s, id) => E().setScene(s, id);
const state = window.PT = { rows: [], missing: {}, draw: {}, now: '', done: false };
let shots = null; // set to a function(name) to take pictures on the way
const snap = async name => { if (shots) await shots(name); };
const nop = () => {};

export const games = {
  penguins: { n: 12, async open(i) { show((await mod('penguins')).map(nop), 'ice'); await run(.3); const P = scene().pos; await W().tap(P[i][0], P[i][1]); await run(1.2); }, async tidy() { for (let k = 0; k < 24 && !party() && scene().test && scene().test.over; k++) await run(.5); }, async play(i, keep) {
    let tries = 0;
    while (tries++ < 12) {
      if (!keep || tries > 1) await this.open(i); let g = 0; const T = () => scene().test;
      while (g++ < 900 && T() && !T().over) { if (!T().busy && T().turn === 0 && T().open.length) { const n = T().think(T().S, 0, 3, 0), q = T().XY(n); await W().tap(q[0], q[1]); if (g > 30) await snap('mid'); } await run(.15); }
      await run(4); if (party()) return tries > 1 ? 'won at try ' + tries : ''; for (let k = 0; k < 20 && T() && T().over; k++) await run(.5);
    } throw new Error('lost 12 times'); } },
  robot: { n: 30, async open(i) { show((await mod('robot')).level(nop, i), 'robot'); await run(1.6); }, async tidy() { for (let k = 0; k < 200 && scene().test.running; k++) await run(.2); await run(4); }, async play(i, keep) {
    if (!keep) await this.open(i); const T = scene().test, sol = T.solve();
    for (let g = 0; g < T.segs.length; g++) { let k = 0; while (sol.counts && T.segs[g].n !== sol.counts[g] && k++ < 6) { await W().tap(T.segs[g].x0 + 24, T.slots[0].y - 4); await run(.2); } }
    for (let k = 0; k < T.slots.length; k++) { if (T.slots[k].cmd === (sol[k] || '')) continue; const p = T.pal.find(q => q.cmd === sol[k]); if (!p) { await W().tap(T.slots[k].x, T.slots[k].y); await run(.1); continue; } await W().drag(p.x(), T.yP(), T.slots[k].x, T.slots[k].y + 14); await run(.1); }
    await snap('ready'); await W().tap(T.go.x(), T.go.y()); let g = 0; while (!T.done && g++ < 300) { await run(.1); if (!T.running && g > 12) break; } await run(3); if (!party()) throw new Error('no party'); } },
  train: { n: 24, async open(i) { show((await mod('train')).station(nop, i), 'train'); }, async play(i, keep) {
    if (!keep) await this.open(i); const T = scene().test; let g = 0, last = -1; while (!T.done && g++ < 900) { if (T.step()) { if (T.n !== last) { last = T.n; await run(.5); await snap(String(T.n)); } const q = T.step(); if (q) await W().tap(q[0], q[1]); } await run(.1); }
    for (let k = 0; k < 30 && !party(); k++) await run(.4); if (!T.done || !party()) throw new Error('stuck at riddle ' + T.n); } },
  school: { n: 8, async open(i) { const M = await mod('school'); show(M.lesson(nop, M.LESSONS[i]), 'school'); }, async play(i, keep) {
    if (!keep) await this.open(i); const T = scene().test; let g = 0, last = -1; while (!party() && g++ < 2200) { const s = T.step; if (s) { if (T.k !== last) { last = T.k; await run(.6); await snap(String(T.k)); } const q = T.step; if (q) { if (q.tap) await W().tap(q.tap[0], q.tap[1]); else await W().drag(q.drag[0], q.drag[1], q.drag[2], q.drag[3], { n: 6 }); } } await run(.12); }
    if (!party()) throw new Error('stuck at task ' + T.k); } },
  leaf: { n: 24, async open(i) { show((await mod('leaf')).level(i, nop), 'leaf'); await run(1.2); }, async play(i, keep) {
    if (!keep) await this.open(i); const T = scene().test; let n = 0, joins = 0; const midX = a => a.pts.reduce((s, p) => s + p.x, 0) / a.n;
    while (n++ < 160 && !party()) {
      if (T.busy) { await run(.5); continue; } const w = T.cur, g = w.gaps.find(q => T.used(q) < q.n); if (!g) { await run(.4); continue; }
      const free = g.n - T.used(g), L = w.cats.filter(a => a.state === 'tray' && !a.fixed).sort((a, b) => b.n - a.n), at = [g.x + (g.n - free / 2) * w.U, T.G + 40], grab = async (a, x, y) => { await W().drag(a.pts[0].x, a.ty, x - (a.n - 1) * w.U / 2, y, { n: 6 }); await run(.3); };
      const fit = L.find(a => a.n === free); if (fit) { await grab(fit, at[0], at[1]); await snap(String(n)); continue; } let pair = null; if (joins < 3) for (const a of L) for (const b of L) if (!pair && a !== b && a.n + b.n <= free) pair = [a, b];
      if (pair) { joins++; await grab(pair[0], midX(pair[1]) + pair[1].n * w.U * .5 + pair[0].n * w.U * .5 - 20, pair[1].ty); await run(1); continue; } const sm = L.find(a => a.n < free); if (sm) { await grab(sm, at[0], at[1]); continue; }
      const big = L[L.length - 1]; if (!big) break; const x = big.tx + (free - .5) * w.U; await W().drag(x, big.ty - w.R - 34, x + 4, big.ty + w.R + 40, { n: 5 }); await run(.6);
    } if (!party()) throw new Error('stuck in round ' + T.round); } },
  monster: { n: 24, async open(i) { show((await mod('monster')).stop(i, nop), 'monster'); await run(1.5); }, async play(i, keep) {
    if (!keep) await this.open(i); const S = scene().test; let n = 0, k = 0;
    while (n++ < 120 && !party()) {
      const a = S.act; if (S.busy || !a) { await run(.4); continue; }
      if (a.st) { if (a.done) { await run(.4); continue; } const p = a.st[a.s]; if (p.length < 3) await W().tap(p[0][0], p[0][1]); else { p.forEach((q, j) => { const e = { id: 9, x: q[0], y: q[1], moved: j ? 20 : 0 }; if (j) a.move(e); else a.down(e); }); a.up({ id: 9, x: 0, y: 0, moved: 99 }); } await run(.3); await snap('trace' + n); continue; }
      if (a.B) { const b = a.B.find(o => o.g === a.g && o.y > 60 && o.y < 780); if (b) await W().tap(b.x, b.y); await run(.3); continue; }
      if (a.wd) { const j = a.set.findIndex(o => !o); if (j < 0) { await run(.4); continue; } const o = a.T.find(q => q.slot < 0 && q.g === a.wd.t[j]); if (j % 2) await W().tap(o.x, o.y); else await W().drag(o.x, o.y, a.X(j), 470, { n: 5 }); await run(.5); await snap('word' + n); continue; }
      if (a.X) { await run(.8); await W().drag(a.X(0) - 60, 410, a.X(0) + 560, 410, { n: 14 }); await run(.5); await snap('read' + n); const o = a.answer(); await W().tap(o.x, o.y); await run(.5); continue; }
      if (a.answer) { await run(.8); await snap('feed' + n); const o = a.answer(); if (k++ % 2) await W().tap(o.x, o.y); else await W().drag(o.x, o.y, 950, 640, { n: 6 }); await run(.5); continue; } await run(.3);
    } if (!party()) throw new Error('stuck'); } },
  roly: { n: 24, async open(i) { show((await mod('roly')).level(i, nop), 'roly'); await run(1); }, async tidy() { const T = scene().test; for (let k = 0; k < 40 && !party() && T.S.pins.some(q => q.out); k++) { const j = T.S.pins.findIndex(q => !q.out); if (j >= 0 && !T.over) await W().tap(T.L.pins[j][0], T.L.pins[j][1]); await run(1.5); } await run(1); }, async play(i, keep) {
    if (!keep) await this.open(i); const T = scene().test; await snap('start'); for (const k of T.sol) { const q = T.L.pins[k]; await W().tap(q[0], q[1]); await W().run(1.6, 1 / 60); } for (let n = 0; n < 40 && !party(); n++) await run(.3); if (!party()) throw new Error('state ' + T.S.state); } },
  workshop: { n: 20, async open(i) { show((await mod('workshop')).level(i, nop), 'workshop'); await run(1); }, async tidy() { const T = scene().test; for (let k = 0; k < 100 && T.mode !== 'edit' && !party(); k++) await run(.4); if (party()) return; for (const it of T.items) if (it.at >= 0) { const h = T.slot(it.j); await W().drag(it.x, it.y, h[0], h[1] + 26); await run(.4); if (it.at >= 0) throw new Error('part will not come off: ' + it.k); } }, async play(i, keep) {
    const M = await mod('workshop'), L = M.LEVELS[i]; if (!keep) await this.open(i); const T = scene().test; for (let j = 0; j < L.sol.length; j++) { const it = T.items.find(q => q.k === L.sol[j][0] && q.at < 0 && !q.ball); await W().drag(it.x, it.y, L.spots[j][0], L.spots[j][1] + 26); await run(.3); if (it.at !== j) throw new Error('not placed: ' + it.k); if (it.d !== L.sol[j][1]) { await W().tap(it.x, it.y); await run(.2); } }
    if (L.pick) { const it = T.items.find(q => q.k === L.pick); await W().tap(it.x, it.y); await run(.3); } await snap('ready'); const V = E().view; await W().tap(V.r - 84, V.b - 78); let n = 0; while (T.mode !== 'win' && n++ < 220) await W().run(.1, 1 / 60); if (T.mode !== 'win') throw new Error('no win'); await run(6); if (!party()) throw new Error('no party'); } },
  bricks: { n: 12, async open(i) { show((await mod('bricks')).make(i, nop), 'bricks'); await run(1.6); }, async play(i, keep) {
    if (!keep) await this.open(i); const T = scene().test, n = T.m.parts.length; let g = 0, last = -1; while (T.k < n && g++ < 300) { if (T.busy) { await run(.15); continue; } if (last === T.k) throw new Error('stuck at brick ' + T.k); const o = T.opts().find(v => v.ok); await run(.5); const p = T.centre(T.need()); last = T.k; if (T.k === 3) await snap('mid'); await W().drag(o.x, o.y, p[0], p[1] + 40, { n: 8 }); await run(.3); } await run(3); await snap('alive'); await run(6); if (!party()) throw new Error('no party'); } }
};

let listening = false;
export async function go(ids, only, picture) {
  const w = W(); w.manual(true); w.settings.open = true; shots = picture || null; state.done = false; state.rows = []; state.missing = {};
  if (!listening) { listening = true; w.audio.onSay(t => { if (!w.audio.hasLine(t)) state.missing[t] = (state.missing[t] || 0) + 1; }); }
  for (const id of ids || Object.keys(games)) for (let i = 0; i < games[id].n; i++) {
    if (only && only.indexOf(i) < 0) continue; state.now = id + ' ' + (i + 1); const t0 = performance.now(); let r = 'ok';
    try { const extra = await games[id].play(i); if (extra) r += ' (' + extra + ')'; } catch (e) { r = 'FAILED: ' + e.message; }
    state.rows.push(id + ' ' + (i + 1) + ' ' + r + ' ' + Math.round(performance.now() - t0) + 'ms'); await new Promise(k => setTimeout(k, 0));
  }
  state.now = ''; state.done = true; const o = document.getElementById('oops').textContent; if (o) state.rows.push('PAGE ERRORS: ' + o.slice(0, 900)); return state;
}
export { go as run };
export const summary = () => ({ done: state.done, now: state.now, levels: state.rows.length, bad: state.rows.filter(r => !/ ok/.test(r)), notes: state.rows.filter(r => / ok \(/.test(r)), missing: Object.keys(state.missing) });

// Small children press everything at once. mash() plays with up to three fingers at random and reports errors.
//   await T.mash(40)              40 seconds of play time on every screen
export const screens = {
  home: async () => W().homes.home(), town: async () => (await mod('town')).play(nop, 'home'), park: async () => (await mod('town')).play(nop, 'park'), street: async () => (await mod('town')).play(nop, 'street'), moon: async () => (await mod('town')).play(nop, 'moon'),
  school: async () => (await mod('school')).start(nop), ...[0, 1, 2, 3, 4, 5, 6, 7].reduce((o, i) => { o['lesson' + i] = async () => { const M = await mod('school'); return M.lesson(nop, M.LESSONS[i]); }; return o; }, {}),
  bricksmap: async () => (await mod('bricks')).map(nop), brick: async () => (await mod('bricks')).make(4, nop), bricksfree: async () => (await mod('bricks')).free(nop), icemap: async () => (await mod('penguins')).map(nop),
  train: async () => (await mod('train')).station(nop, 9), train2: async () => (await mod('train')).station(nop, 20), robotmap: async () => (await mod('robot')).map(nop), robot: async () => (await mod('robot')).level(nop, 20),
  monster: async () => (await mod('monster')).stop(1, nop), monster2: async () => (await mod('monster')).stop(3, nop), wall: async () => (await mod('monster')).wall(nop), maker: async () => (await mod('monster')).maker(nop, nop),
  roly: async () => (await mod('roly')).level(12, nop), leaf: async () => (await mod('leaf')).level(14, nop), garden: async () => (await mod('leaf')).gardenScene(nop), workshop: async () => (await mod('workshop')).level(9, nop), workshopfree: async () => (await mod('workshop')).build(nop)
};
let r = 1; const R = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
async function fingers(sec, seen, stay) { // up to three fingers at random; with `stay` the corner buttons are left alone
  const w = W(), e = E(), V = e.view, P = {}; let n = 0;
  for (let t = 0; t < sec; t += F) {
    for (const k of [11, 12, 13]) {
      const p = P[k]; if (!p) { if (R() < .09) { const q = { x: V.x + R() * V.w, y: V.y + R() * V.h, vx: (R() - .5) * 70, vy: (R() - .5) * 70, left: Math.floor(R() * R() * 34) }; if (stay && q.y < V.y + 110 && (q.x < V.x + 110 || q.x > V.r - 110) || e.stage.name === 'home' && q.y < V.y + 110 && q.x > V.r - 110) continue; P[k] = q; const c = w.css(q.x, q.y); e.ptrDown(k, c[0], c[1]); n++; } continue; }
      if (p.left-- > 0) { p.x += p.vx; p.y += p.vy; if (R() < .2) { p.vx = (R() - .5) * 90; p.vy = (R() - .5) * 90; } const c = w.css(p.x, p.y); e.ptrMove(k, c[0], c[1]); } else { e.ptrUp(k); delete P[k]; }
    }
    e.tick(F); if (Math.floor(t * 4) !== Math.floor((t + F) * 4)) e.render(); for (let k = 0; k < 3; k++) await 0; if (seen) seen[e.stage.name] = 1; if (Math.floor(t) !== Math.floor(t + F) && Math.floor(t) % 6 === 0) await new Promise(k => setTimeout(k, 0));
    if (stay && party()) break;
  } for (const k in P) e.ptrUp(+k); return n;
}
export async function mash(sec, ids, seed) {
  const out = [], oops = document.getElementById('oops'); W().manual(true); W().settings.open = true; r = (seed || 7) * 7919;
  for (const id of ids || Object.keys(screens)) { oops.textContent = ''; show(await screens[id](), id); await run(1); const seen = {}, t0 = performance.now(), n = await fingers(sec, seen); await run(.5); out.push(id + ': ' + n + ' touches, visited ' + Object.keys(seen).join('/') + (oops.textContent ? ' ERRORS ' + oops.textContent.slice(0, 400) : ' ok') + ' ' + Math.round(performance.now() - t0) + 'ms'); }
  return out;
}
// First a mess, then the auto-player has to finish the level from there.
export async function messy(id, only, sec, seed) {
  const out = [], g = games[id]; W().manual(true); W().settings.open = true; r = (seed || 3) * 104729;
  for (let i = 0; i < g.n; i++) { if (only && only.indexOf(i) < 0) continue; let q = 'ok'; try { await g.open(i); const n = await fingers(sec || 12, null, true); if (party()) q = 'finished by mashing'; else { await run(3); if (g.tidy) await g.tidy(); if (party()) q = 'finished by mashing'; else await g.play(i, true); } q += ' after ' + n; } catch (e) { q = 'FAILED: ' + e.message; } out.push(id + ' ' + (i + 1) + ' ' + q); await new Promise(k => setTimeout(k, 0)); }
  return out;
}
