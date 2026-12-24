// Penguin Plop - a turn-based strategy board game.
// Hop to a neighbouring ice tile; the tile you leave sinks. If you cannot hop, plop! Last penguin standing wins.
import { TAU, INK, clamp, lerp, rnd, pick, clay, pen, sprite, put, shade, glow, circ, oval, light, dark, text, rr, svg, vgrad } from '../core/draw.js';
import { W, H, view, clock, tween, wait, after, go } from '../core/engine.js';
import { ui, fx, pips } from '../core/ui.js';
import { critter, head } from '../core/critters.js';
import { prop } from '../core/props.js';
import { sfx, say, music, mouth, speaking } from '../core/audio.js';
import { sky, clouds, stars, backdrop, water } from '../core/scenery.js';
import { levelMap, markDone } from '../core/levels.js';
import { gearOf } from '../core/gear.js';

export const ID = 'ice';
// o = ice, # = snow rock, T = thick ice (sinks after two hops), f = fish (hop again), P = you, A B C = rivals
// (difficulty lives in LEVELS: ai = [moves looked ahead, careless hops, helpful hops], tuned by simulated games)
const FOES = {
  pebble: { name: 'Pebble', scarf: '#46a6f5', hat: 'beanie', hi: "Hi! I'm Pebble. Let's play!" },
  flip: { name: 'Captain Flip', scarf: '#4ecb71', hat: 'piratehat', hi: 'Ahoy! I am Captain Flip!' },
  granny: { name: 'Granny Snow', scarf: '#c78bff', hat: 'bow', glasses: 'glasses', hi: 'Hello, little one! Granny Snow loves this game.' },
  prof: { name: 'Professor Frost', scarf: '#ffb52e', hat: 'tophat', glasses: 'glasses', hi: 'I am Professor Frost. I think ahead. Do you?' },
  king: { name: 'King Icicle', scarf: '#8f6cf5', hat: 'crown', hi: 'I am King Icicle, the best hopper of all!' }
};
const LEVELS = [
  { ai: [1, .5, .8], foes: ['pebble'], map: [' ooo ', 'oooo ', 'PoooA', 'oooo ', ' ooo '], tip: 'If you cannot hop, you go plop!' },
  { ai: [1, .5, .8], foes: ['pebble'], map: ['oooooo', 'Pooo#', 'oo#ooo', 'oo#oA', 'oooooo'], tip: 'Snow rocks are in the way. Hop around them!' },
  { ai: [1, 0, .8], foes: ['flip'], map: [' oooo ', 'Poooo', 'oooooo', 'ooooA', ' oooo '], tip: 'Look for the side with the most ice.' },
  { ai: [1, 0, .95], foes: ['flip'], map: ['oofooo', 'Poooo', 'oo#ofo', 'ooooA', 'oofooo'], tip: 'Yummy fish! Eat a fish and hop again!' },
  { ai: [2, .5, .5], foes: ['granny'], map: [' ooooo', 'P#ooo', 'oofooo', 'ooo#A', ' ooooo'], tip: 'Try to leave less ice for your friend.' },
  { ai: [1, .5, .6], foes: ['pebble', 'flip'], map: ['  oooo ', ' Aoooo ', ' oo#ooo', 'ooofooo', ' oo#ooo', ' ooooB ', '  Pooo '], tip: 'Two friends want to play! Be the last one standing.' },
  { ai: [2, .5, .4], foes: ['flip'], map: ['oToTo', 'PooT', 'oT#To', 'TooA', 'oToTo'], tip: 'Blue ice is thick. It needs two hops to sink.' },
  { ai: [2, 0, .5], foes: ['granny'], map: [' oooo ', 'Pooooo', 'oo  oo', 'oo oo ', 'ooooAo', ' oooo '], tip: 'Look, a big hole in the middle!' },
  { ai: [2, .25, .3], foes: ['prof'], map: ['oo  oo', 'Po oo', 'ooToo ', 'oo oA', 'oo  oo'], tip: 'Who will get to the bridge first?' },
  { ai: [2, .25, .8], foes: ['pebble', 'flip', 'granny'], map: ['  oooA ', ' ooofo ', 'ooooooo', 'Poo#ooB', 'ooooooo', ' ofooo ', '  oooC '], tip: 'Four penguins! What a party!' },
  { ai: [3, 0, .4], foes: ['prof'], map: [' oTooo', 'PoofT', 'oo##oo', 'TfooA', ' oooTo'], tip: 'Thick ice and fish. Think first, then hop!' },
  { ai: [3, .25, .2], foes: ['king'], map: ['  oooo ', ' oofoo ', ' PooTo ', 'ooT#Too', ' oToooA', ' oofoo ', '  oooo '], tip: 'This is the big one. Good luck!' }
];
const LOST = {};
const DUO = [LEVELS[2].map, LEVELS[3].map, LEVELS[7].map, LEVELS[10].map, ['  oooo ', ' ooooo ', ' oooooo', 'Poo#ooA', ' oooooo', ' ooooo ', '  oooo ']];

// ---------------------------------------------------------------- rules (plain data, shared with the thinking rival)
export function setup(map) {
  const cells = [], at = {}, pos = [];
  map.forEach((row, r) => Array.from(row).forEach((ch, c) => { if (ch === ' ') return; const i = cells.length; at[c + ',' + r] = i; cells.push({ c, r }); }));
  const S = { ice: [], fish: [], rock: [], pos, nb: [], cells };
  map.forEach((row, r) => Array.from(row).forEach((ch, c) => { if (ch === ' ') return; S.ice.push(ch === 'T' ? 2 : 1); S.fish.push(ch === 'f' ? 1 : 0); S.rock.push(ch === '#' ? 1 : 0); const k = 'PABC'.indexOf(ch); if (k >= 0) pos[k] = at[c + ',' + r]; }));
  cells.forEach(({ c, r }) => { const o = r % 2 ? 0 : -1; S.nb.push([[c - 1, r], [c + 1, r], [c + o, r - 1], [c + o + 1, r - 1], [c + o, r + 1], [c + o + 1, r + 1]].map(q => at[q[0] + ',' + q[1]]).filter(q => q !== undefined)); });
  return S;
}
export const movesOf = (S, k) => (S.pos[k] < 0 ? [] : S.nb[S.pos[k]].filter(n => S.ice[n] > 0 && !S.rock[n] && S.pos.indexOf(n) < 0));
export function hop(S, k, n) { const T = { ice: S.ice.slice(), fish: S.fish.slice(), rock: S.rock, nb: S.nb, cells: S.cells, pos: S.pos.slice(), again: false }; T.ice[S.pos[k]]--; T.pos[k] = n; if (T.fish[n]) { T.fish[n] = 0; T.again = true; } return T; }
// Who can reach which free tile first?
function land(S) {
  const own = S.ice.map(() => -1), d = S.ice.map(() => 99), score = S.pos.map(() => 0); let edge = [];
  S.pos.forEach((p, k) => { if (p >= 0) { d[p] = 0; own[p] = k; edge.push(p); } });
  while (edge.length) { const nx = []; for (const p of edge) for (const n of S.nb[p]) { if (S.ice[n] <= 0 || S.rock[n]) continue; if (d[n] > d[p] + 1) { d[n] = d[p] + 1; own[n] = own[p]; nx.push(n); } else if (d[n] === d[p] + 1 && own[n] !== own[p]) own[n] = -2; } edge = nx; }
  own.forEach((k, i) => { if (k >= 0 && S.pos.indexOf(i) < 0) score[k] += S.ice[i] + S.fish[i] * .6; });
  return score;
}
function nextUp(S, k) { for (let i = 1; i <= S.pos.length; i++) { const q = (k + i) % S.pos.length; if (S.pos[q] >= 0) return q; } return k; }
function judge(S, me) { const s = land(S); let other = 0, n = 0; s.forEach((v, k) => { if (k !== me && S.pos[k] >= 0) { other += v; n++; } }); return s[me] - other / Math.max(1, n) + movesOf(S, me).length * .15; }
function search(S, k, me, depth, a, b) {
  const alive = S.pos.filter(p => p >= 0).length;
  if (S.pos[me] < 0) return -60 - depth; if (alive === 1) return 60 + depth;
  const ms = movesOf(S, k);
  if (!ms.length) { const T = { ice: S.ice, fish: S.fish, rock: S.rock, nb: S.nb, cells: S.cells, pos: S.pos.slice() }; T.ice = S.ice.slice(); T.ice[S.pos[k]] = 0; T.pos[k] = -1; return search(T, nextUp(T, k), me, depth, a, b); }
  if (depth <= 0) return judge(S, me);
  let best = k === me ? -1e9 : 1e9;
  for (const n of ms) { const T = hop(S, k, n), v = search(T, T.again && movesOf(T, k).length ? k : nextUp(T, k), me, depth - 1, a, b); if (k === me) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); b = Math.min(b, v); } if (a >= b) break; }
  return best;
}
// slip = chance of a careless hop, silly = chance of a really daft one (gentle rivals for beginners)
export function think(S, k, depth, slip, silly) {
  const ms = movesOf(S, k); if (!ms.length) return -1;
  // daft = the hop that leaves the child (player 0) best off
  if (Math.random() < (silly || 0)) { let top = -1e9, best = ms[0]; for (const n of ms) { const T = hop(S, k, n), v = search(T, T.again && movesOf(T, k).length ? k : nextUp(T, k), 0, 2, -1e9, 1e9) + Math.random() * .2; if (v > top) { top = v; best = n; } } return best; }
  if (Math.random() < slip) return pick(ms);
  let top = -1e9, best = ms[0];
  for (const n of ms) { const T = hop(S, k, n), v = search(T, T.again && movesOf(T, k).length ? k : nextUp(T, k), k, depth - 1, -1e9, 1e9) + Math.random() * .2; if (v > top) { top = v; best = n; } }
  return best;
}
// A hop into a corner with no way out, when a better hop exists: worth a second thought.
export function risky(S, k, n) { const dead = q => { const T = hop(S, k, q); return !T.again && !movesOf(T, k).length; }; if (!dead(n)) return false; return movesOf(S, k).some(q => !dead(q)); }
export { LEVELS };

// ---------------------------------------------------------------- pictures
const DX = 118, DY = 78, HEX = 'M 0 -46 C 6 -46 48 -26 53 -21 C 57 -17 57 17 53 21 C 48 26 6 46 0 46 C -6 46 -48 26 -53 21 C -57 17 -57 -17 -53 -21 C -48 -26 -6 -46 0 -46 Z';
function tileSprite(kind) {
  return sprite('ice-' + kind, 130, 150, c => {
    const thick = kind === 'thick', side = thick ? 34 : 20, p = svg(HEX);
    c.translate(0, -12);
    c.fillStyle = 'rgba(20,70,140,.25)'; c.save(); c.translate(0, side + 12); c.scale(1.05, 1); c.fill(p); c.restore();
    c.fillStyle = vgrad(c, 0, 46 + side, thick ? '#5bb4ea' : '#8ed3f4', thick ? '#2f7fc4' : '#4fa5dc');
    for (let i = side; i > 0; i -= 3) { c.save(); c.translate(0, i); c.fill(p); c.restore(); }
    if (thick) { c.save(); c.translate(0, 15); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-54, 20); c.quadraticCurveTo(0, 52, 54, 20); c.stroke(); c.restore(); }
    clay(c, p, thick ? '#b9e6ff' : '#f3fbff', [-56, -46, 112, 92], { d: 4.5, k: .7 });
    c.save(); c.clip(p); c.fillStyle = thick ? 'rgba(80,170,230,.25)' : 'rgba(150,215,245,.4)'; oval(c, 16, 18, 30, 9, c.fillStyle, -.2); oval(c, -22, -14, 18, 5, c.fillStyle, -.25);
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, 6); c.lineTo(-20, -4); c.moveTo(-26, 11); c.lineTo(-19, 6); c.stroke(); c.restore();
  }, 1);
}
function rock(c, x, y) { put(c, sprite('snowrock', 120, 110, q => { const P = pen(q); shade(q, 0, 30, 44, 12, .3); P.p('M -42 30 C -46 6 -30 -30 -4 -34 C 24 -36 44 0 42 30 C 28 38 -28 38 -42 30 Z', '#8fa6cf').p('M -36 4 C -28 -26 -16 -34 -4 -34 C 14 -36 28 -18 36 2 C 28 12 22 -2 14 8 C 6 16 0 0 -10 8 C -20 16 -26 2 -36 4 Z', '#ffffff'); }, 1), x, y - 16); }
function cracks(c, x, y, u) { c.save(); c.translate(x, y); c.strokeStyle = 'rgba(40,110,180,' + (.35 + u * .5) + ')'; c.lineWidth = 2 + u * 2.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); for (const L of [[0, 0, -18, -8, -30, -20, -44, -18], [0, 0, 12, -14, 10, -28, 22, -36], [0, 0, 20, 6, 32, 2, 50, 10], [0, 0, -6, 14, -20, 18, -24, 32], [0, 0, 8, 16, 18, 22, 20, 34]]) { const n = Math.max(1, Math.ceil(u * 3)); c.moveTo(L[0], L[1]); for (let i = 1; i <= n; i++) c.lineTo(L[i * 2], L[i * 2 + 1]); } c.stroke(); c.restore(); }
export function icePlace(c, t, far) {
  backdrop(c, 'ice-bg' + (far || 0), q => {
    sky(q, '#4fb6ef', '#a5e0fb', '#e8f9ff');
    for (const [x, y, s, k] of [[90, 268, 1.25, 0], [330, 258, .8, 1], [960, 262, 1.35, 1], [700, 262, .7, 0], [1160, 262, .95, 0]]) { q.save(); q.translate(x, y); q.scale(k ? -s : s, s); const P = pen(q); P.p('M -130 0 L -84 -86 L -50 -66 L -14 -142 L 34 -78 L 62 -100 L 118 0 Z', '#dff4ff', { k: .8 }).fp('M -14 -142 L 34 -78 L 20 0 L -10 0 Z', 'rgba(120,190,235,.35)').fp('M 62 -100 L 118 0 L 74 0 Z', 'rgba(120,190,235,.35)'); q.restore(); }
  });
  clouds(c, t, 4, 40, 130, .85, 6);
  water(c, 262, t, '#38a4e4', { rows: 5, gap: 118, amp: 5 });
}
// A penguin friend with its own outfit.
// The child's own penguin wears flying goggles and the presents (not in a game for two, where the scarves tell who is who).
const YOU = { scarf: '#ff5d73', hat: 'goggles' };
export function peng(c, who, x, y, s, o) { const f = FOES[who] || YOU; if (f === YOU && !(o && o.gear)) o = Object.assign({}, o, { gear: gearOf(ID) }); critter(c, 'penguin', x, y, s, Object.assign({ scarf: f.scarf, hat: f.hat, glasses: f.glasses }, o)); }

// ---------------------------------------------------------------- the game
function match(home, idx, duo) {
  const L = duo ? { foes: [], map: DUO[idx % DUO.length], tip: 'Last penguin standing wins!' } : LEVELS[idx];
  let S = setup(L.map);
  const cols = Math.max(...L.map.map((r, i) => r.length + (i % 2 ? .5 : 0))), zoom = Math.min(1.12, 900 / (cols * DX), 540 / (L.map.length * DY + 60));
  const ox = W / 2 - (cols - 1) / 2 * DX * zoom, oy = 452 - (L.map.length - 1) / 2 * DY * zoom;
  const XY = i => { const q = S.cells[i]; return [ox + (q.c + (q.r % 2 ? .5 : 0)) * DX * zoom, oy + q.r * DY * zoom]; };
  const tiles = S.cells.map((q, i) => ({ dy: 700, a: 1, crack: 0, bob: rnd(0, 9), i, tilt: 0 }));
  const who = duo ? ['you', 'pebble'] : ['you'].concat(L.foes);
  const pens = S.pos.map((p, k) => { const [x, y] = XY(p); return { k, x, y, h: 420, sq: 0, mood: 'happy', flip: k ? -1 : 1, pose: 'stand', a: 1, wet: 0, seed: k + 1.3 }; });
  let warned = -1, turn = 0, busy = true, over = false, open = [], hint = -1, turns = 0, thinking = false, cheer = '';
  const human = k => k === 0 || duo;
  const names = ['Red', 'Blue'];

  async function begin() {
    tiles.forEach(t => { const q = S.cells[t.i]; tween(t, { dy: 0 }, .7, 'back', .1 + q.r * .06 + q.c * .03); });
    sfx.whoosh(); await wait(.75);
    pens.forEach((p, k) => { tween(p, { h: 0 }, .55, 'bounce', k * .16); after(.35 + k * .16, () => sfx.land()); });
    await wait(.7 + pens.length * .14);
    if (duo) await say('Two players! Red scarf, blue scarf. Last penguin standing wins!');
    else { pens.slice(1).forEach(p => { p.pose = 'wave'; }); cheer = who[1]; await say(FOES[who[1]].hi); cheer = ''; pens.forEach(p => { p.pose = 'stand'; }); await say(L.tip); }
    play();
  }
  function play() {
    if (over) return;
    if (S.pos[turn] < 0) { turn = (turn + 1) % pens.length; return play(); }
    const ms = movesOf(S, turn); hint = -1;
    if (!ms.length) return splash(turn);
    if (human(turn)) {
      open = ms; busy = false; turns++;
      if (duo) say(turn ? 'Blue scarf, your turn!' : 'Red scarf, your turn!', { quiet: turns > 4 });
      else if (idx === 0 && turns === 1) { say('Your turn! Hop to a shiny tile.'); ui.point([() => XY(open[Math.floor(open.length / 2)])], 'tap', 1); }
      else if (idx === 0 && turns === 2) say('See? The ice you left went plop!');
    } else {
      thinking = true;
      wait(rnd(.55, .95)).then(() => { thinking = false; const [dp, sl, sy] = L.ai, n = think(S, turn, dp, sl, Math.min(.95, sy + (LOST[idx] || 0) * .25)); leap(turn, n); });
    }
  }
  async function leap(k, n) {
    busy = true; open = []; hint = -1; ui.unpoint();
    const p = pens[k], from = S.pos[k], [x, y] = XY(n), x0 = p.x, y0 = p.y;
    if (x !== x0) p.flip = x > x0 ? 1 : -1;
    p.sq = .22; await wait(.08);
    p.sq = -.12; sfx.jump();
    const jump = { u: 0 };
    p.fly = true;
    tween(jump, { u: 1 }, .36, 'lin'); p.jump = jump; p.from = [x0, y0]; p.to = [x, y];
    await wait(.37);
    p.fly = false; p.x = x; p.y = y; p.h = 0; p.jump = null; p.sq = .28; sfx.land(); tween(p, { sq: 0 }, .35, 'elastic');
    fx.puff(x, y + 6, 5, '#ffffff'); tiles[n].dy = 9; tween(tiles[n], { dy: 0 }, .5, 'elastic');
    S = hop(S, k, n);
    sink(from);
    if (S.again) {
      sfx.crunch(); p.mood = 'yum'; fx.hearts(x, y - 90, 3); await wait(.35);
      if (!duo && k === 0) say('Yum! Hop again!'); else sfx.yum();
      after(.8, () => { p.mood = 'happy'; });
      if (movesOf(S, k).length) { await wait(.4); return play(); }
    }
    await wait(human(k) ? .3 : .22);
    turn = (turn + 1) % pens.length; play();
  }
  function sink(i) {
    const t = tiles[i];
    if (S.ice[i] > 0) { t.flash = 1; tween(t, { flash: 0 }, .5); sfx.crack(); return; }
    sfx.crack(); tween(t, { crack: 1 }, .3, 'lin');
    after(.32, () => { const [x, y] = XY(i); tween(t, { dy: 74, a: 0, tilt: rnd(-.3, .3) }, .6, 'in'); fx.splash(x, y + 16, 9); sfx.plop(); });
  }
  async function splash(k) {
    busy = true; const p = pens[k], i = S.pos[k], [x, y] = XY(i);
    p.mood = 'surprised'; p.pose = 'dangle'; sfx.oh(); tiles[i].crack = .5; await wait(.55);
    S.ice[i] = 0; tween(tiles[i], { crack: 1 }, .12); await wait(.12);
    tween(tiles[i], { dy: 74, a: 0 }, .45, 'in'); tween(p, { h: -46 }, .32, 'in'); await wait(.3);
    fx.splash(x, y, 26); sfx.splash(); p.wet = 1; p.mood = 'joy'; p.pose = 'cheer'; tween(p, { h: -26 }, .5, 'elastic'); after(.4, () => sfx.giggle());
    S.pos[k] = -1; await wait(.9);
    const left = S.pos.map((q, j) => (q >= 0 ? j : -1)).filter(j => j >= 0);
    if (left.length === 1 || (!duo && k === 0)) return finish(left.length === 1 ? left[0] : left[0]);
    turn = (k + 1) % pens.length; play();
  }
  async function finish(w) {
    over = true; const p = pens[w]; p.pose = 'dance'; p.mood = 'joy';
    await wait(.7);
    const again = () => go(() => match(home, idx, duo), { col: '#2f8fd6', name: ID });
    if (duo) return ui.party({ title: w ? 'Blue wins!' : 'Red wins!', say: w ? 'The blue scarf wins! Well played, both of you!' : 'The red scarf wins! Well played, both of you!', noGift: true, draw: (c, t, mood) => { peng(c, w ? 'you' : 'pebble', 172, 146, 1.05, { t: t + 1, mood: 'joy', pose: 'dance', gear: [] }); peng(c, w ? 'pebble' : 'you', -60, 145, 1.6, { t, mood, pose: 'dance', gear: [] }); }, again: () => go(() => match(home, idx + 1, true), { col: '#2f8fd6', name: ID }), map: () => openMap(home) });
    if (w === 0) {
      markDone(ID, idx); LOST[idx] = 0;
      ui.party({ title: 'You win!', say: pick(['You win! What clever hopping!', 'Last penguin standing! Hooray!', 'You planned that so well!']), draw: (c, t, mood) => { LEVELS[idx].foes.forEach((k, i) => peng(c, k, i % 2 ? -205 : 205, 146, 1, { t: t + 1 + i, mood: 'joy', pose: 'dance' })); peng(c, 'you', 0, 145, 1.6, { t, mood, pose: 'dance' }); }, next: idx + 1 < LEVELS.length ? () => go(() => match(home, idx + 1), { col: '#2f8fd6', name: ID }) : null, again, map: () => openMap(home) });
    } else {
      LOST[idx] = (LOST[idx] || 0) + 1;
      await say(pick(['Splash! That was close. Look for the side with more ice!', 'Plop! That is part of the fun. Try a different way!']));
      ui.btn({ x: W / 2 - 70, y: H - 96, r: 56, icon: 'again', col: '#4ecb71', pulse: true, pop: true, fn: again });
      ui.btn({ x: W / 2 + 70, y: H - 96, r: 44, icon: 'map', col: '#ff9b2f', pop: true, fn: () => openMap(home) });
    }
  }
  const bubble = (c, x, y, t) => { rr(c, x - 36, y - 20, 72, 40, 20, '#fff'); circ(c, x - 20, y + 24, 7, '#fff'); circ(c, x - 30, y + 36, 4, '#fff'); for (let i = 0; i < 3; i++) circ(c, x - 17 + i * 17, y + Math.sin(t * 7 - i) * 4, 5, '#8fa6cf'); };
  return {
    enter() {
      music('ice');
      ui.corner(() => openMap(home), { icon: 'back' });
      if (!duo) ui.btn({ x: () => view.r - 54, y: () => view.b - 58, icon: 'hint', col: '#ffb52e', fn: () => { if (busy || over || !open.length) return; hint = think(S, turn, 3, 0); say('How about here? There is lots of ice that way.'); } });
      begin();
    },
    update(dt) {
      for (const p of pens) if (p.fly && p.jump) { const u = p.jump.u; p.x = lerp(p.from[0], p.to[0], u); p.y = lerp(p.from[1], p.to[1], u); p.h = Math.sin(u * Math.PI) * 74; p.sq = u < .5 ? -.12 : -.04; }
      if (Math.random() < dt * 5) fx.add({ x: rnd(view.x, view.r), y: view.y - 10, vx: rnd(-26, 10), vy: rnd(38, 80), life: 12, size: rnd(3, 7), kind: 'dot', col: '#ffffff', a: .8, end: 1 });
    },
    draw(c) {
      const t = clock.t;
      icePlace(c, t);
      const order = tiles.slice().sort((a, b) => S.cells[a.i].r - S.cells[b.i].r);
      for (const q of order) {
        const [x, y] = XY(q.i); if (q.a <= .01) continue;
        const thick = S.ice[q.i] > 1, bob = Math.sin(t * 1.6 + q.bob) * 2.4;
        c.save(); c.globalAlpha = q.a; c.translate(x, y + q.dy + bob + 10); if (q.tilt) c.rotate(q.tilt * (q.dy / 74)); c.scale(zoom, zoom);
        put(c, tileSprite(thick ? 'thick' : 'thin'), 0, 0);
        if (q.flash) { c.globalAlpha = q.flash * .8; c.fillStyle = '#fff'; c.save(); c.translate(0, -12); c.fill(svg(HEX)); c.restore(); c.globalAlpha = q.a; }
        if (open.indexOf(q.i) >= 0 && !busy) { const k = .5 + .5 * Math.sin(t * 5); c.save(); c.translate(0, -12); c.globalAlpha = .28 + k * .3; c.fillStyle = hint === q.i ? '#7dff8a' : '#ffe45c'; c.scale(.95, .95); c.fill(svg(HEX)); c.globalAlpha = 1; c.lineWidth = 5; c.strokeStyle = hint === q.i ? '#2fbf55' : '#ffb400'; c.stroke(svg(HEX)); c.restore(); if (hint === q.i) { c.save(); c.translate(0, -44 - k * 12); c.fillStyle = '#2fbf55'; c.beginPath(); c.moveTo(-16, -18); c.lineTo(16, -18); c.lineTo(0, 6); c.closePath(); c.fill(); c.restore(); } }
        if (q.crack > 0) cracks(c, 0, -12, q.crack);
        if (S.rock[q.i]) rock(c, 0, -10);
        if (S.fish[q.i] && q.dy < 200) prop(c, 'fish', 0, -26 + Math.sin(t * 3 + q.bob) * 4, 52, Math.sin(t * 2) * .12);
        c.restore();
        // penguins standing in this row are drawn with it, so nearer tiles cover far feet correctly
      }
      for (const p of pens.slice().sort((a, b) => a.y - b.y)) {
        const act = p.k === turn && !over && !p.wet, bounce = act && !busy && human(p.k) ? Math.abs(Math.sin(t * 5)) * 8 : 0, s = .66 * zoom, i = S.pos[p.k], tile = i >= 0 && !p.fly ? tiles[i] : null;
        const y = p.y + 6 + (tile ? Math.sin(t * 1.6 + tile.bob) * 2.4 + (tile.dy < 100 ? tile.dy : 0) : 0);
        if (p.h > 4) shade(c, p.x, y, 34 * zoom, 10 * zoom, .3);
        if (act && !busy) { c.globalAlpha = .75; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.ellipse(p.x, y, 44 * zoom, 17 * zoom, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; }
        if (p.wet) { const wy = y + 22 + Math.sin(t * 2.4) * 4; c.save(); c.beginPath(); c.rect(p.x - 120, wy - 260, 240, 248); c.clip(); peng(c, who[p.k], p.x, wy + 26, s, { t, mood: p.mood, pose: p.pose, flip: p.flip, seed: p.seed, noShadow: true, gear: duo ? [] : null }); c.restore(); c.save(); c.translate(p.x, wy - 13); c.scale(zoom, zoom); c.lineWidth = 17; c.strokeStyle = '#ff6f91'; c.beginPath(); c.ellipse(0, 0, 42, 13, 0, 0, Math.PI); c.stroke(); c.lineWidth = 17; c.strokeStyle = '#fff'; for (const a of [.35, 1.35, 2.4]) { c.beginPath(); c.ellipse(0, 0, 42, 13, 0, a, a + .36); c.stroke(); } c.restore(); continue; }
        const talk = cheer && who[p.k] === cheer && speaking() ? mouth() : 0;
        peng(c, who[p.k], p.x, y - p.h - bounce, s, { t, mood: p.mood, pose: p.fly ? 'cheer' : p.pose, flip: p.flip, sq: p.sq, seed: p.seed, noShadow: p.h > 4, talk, gear: duo ? [] : null });
        if (thinking && act) bubble(c, p.x + 46, y - 150 * zoom, t);
      }
      // whose turn
      const seat = (k, x, flip) => { const on = k === turn && !over, r = on ? 46 : 38; c.save(); c.translate(x, view.b - 64); if (on) glow(c, 0, 0, 92, '#ffe45c', .8); circ(c, 0, 4, r + 6, 'rgba(20,70,140,.35)'); circ(c, 0, 0, r + 6, on ? '#ffd23b' : '#ffffff'); circ(c, 0, 0, r, '#a5e0fb'); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip(); peng(c, who[k], 0, r * (FOES[who[k]] ? 2.95 : 2.55), r / 45, { t, flip, noShadow: true, mood: pens[k].wet ? 'joy' : 'happy', seed: k, gear: [] }); c.restore(); };
      seat(0, view.x + 70, 1);
      const rs = who.length - 1; for (let k = 1; k <= rs; k++) seat(k, duo ? view.r - 70 : view.x + 70 + k * 112, duo ? -1 : 1);
      if (duo) for (let k = 0; k < 2; k++) text(c, names[k], k ? view.r - 70 : view.x + 70, view.b - 134, 20, { col: '#fff', out: k ? '#2f78c4' : '#d23a4c', ow: 8 });
    },
    down(p) {
      if (busy || over) return;
      let best = -1, bd = 74 * zoom; for (const i of open) { const [x, y] = XY(i), d = Math.hypot(p.x - x, (p.y - y) * 1.3); if (d < bd) { bd = d; best = i; } }
      if (best >= 0 && !duo && idx < 9 && warned !== best && risky(S, turn, best)) { warned = best; sfx.oh(); tiles[best].flash = 1; tween(tiles[best], { flash: 0 }, .7); pens[turn].mood = 'scared'; after(1.4, () => { pens[turn].mood = 'happy'; }); say('Careful! That corner is a dead end. Are you sure?'); }
      else if (best >= 0) { warned = -1; leap(turn, best); } else { const me = pens[turn]; if (Math.hypot(p.x - me.x, p.y - me.y + 50) < 70) { sfx.squeak(); me.sq = .15; tween(me, { sq: 0 }, .4, 'elastic'); } }
    },
    // for the automated play-tests
    test: { get S() { return S; }, get busy() { return busy; }, get over() { return over; }, get open() { return open; }, get turn() { return turn; }, XY, think }
  };
}
function openMap(home) { go(() => map(home), { col: '#2f8fd6', name: ID }); }
export function map(home) {
  return levelMap({
    id: ID, title: 'Penguin Plop', n: LEVELS.length, per: 6, col: '#3f8fe0', song: 'ice', home, dy: 10,
    hello: 'Penguin Plop! Pick a game, or play with a friend.',
    back(c, t) { icePlace(c, t); },
    play: i => match(home, i),
    extra: [{ x: () => W / 2, y: () => view.b - 66, w: 330, h: 74, icon: 'two', label: 'Two players', col: '#ff6f91', fn: () => go(() => match(home, 0, true), { col: '#ff6f91', name: ID }) }],
    hero: (c, x, y, k, o) => peng(c, 'you', x, y, .43 * k, o),
    over(c, t) { peng(c, 'granny', view.x + 110, view.b - 26, .9, { t, pose: Math.sin(t * .6) > .4 ? 'wave' : 'stand' }); peng(c, 'pebble', view.r - 110, view.b - 26, .9, { t: t + 1, flip: -1, pose: Math.sin(t * .5 + 2) > .5 ? 'wave' : 'stand' }); },
    art(c, i, x, y, ok) { const f = FOES[LEVELS[i].foes[LEVELS[i].foes.length - 1]]; c.save(); c.beginPath(); c.arc(x, y - 1, 35, 0, TAU); c.fillStyle = ok ? '#ffe9b0' : '#cdeeff'; c.fill(); c.clip(); critter(c, 'penguin', x, y + 82, .72, { t: clock.t, hat: f.hat, glasses: f.glasses, scarf: f.scarf, noShadow: true, seed: i }); c.restore(); text(c, i + 1, x - 30, y + 32, 22, { col: '#fff', out: dark(ok ? '#ffb52e' : '#3f8fe0', .45), ow: 9 }); }
  });
}
export const start = home => map(home);
// Everything the narrator says in this game (used to record the voice pack).
export const lines = () => LEVELS.map(l => l.tip).concat(Object.keys(FOES).map(k => FOES[k].hi), ['Two players! Red scarf, blue scarf. Last penguin standing wins!', 'Blue scarf, your turn!', 'Red scarf, your turn!', 'Your turn! Hop to a shiny tile.', 'See? The ice you left went plop!', 'Yum! Hop again!', 'The blue scarf wins! Well played, both of you!', 'The red scarf wins! Well played, both of you!',
  'You win! What clever hopping!', 'Last penguin standing! Hooray!', 'You planned that so well!', 'Splash! That was close. Look for the side with more ice!', 'Plop! That is part of the fun. Try a different way!', 'How about here? There is lots of ice that way.', 'Careful! That corner is a dead end. Are you sure?', 'Penguin Plop! Pick a game, or play with a friend.']);
// Small moving picture for the island on the home screen.
export function badge(c, t) { const u = (t * .6) % 2, a = u < 1 ? u : 2 - u; put(c, tileSprite('thin'), -44, 36, .8); put(c, tileSprite('thin'), 44, 36, .8); const x = lerp(-44, 44, clamp(a * 1.6 - .3, 0, 1)); peng(c, 'you', x, 30 - Math.sin(clamp(a * 1.6 - .3, 0, 1) * Math.PI) * 34, .52, { t, flip: u < 1 ? 1 : -1, mood: 'joy' }); }
export { head, light, INK, pips };
