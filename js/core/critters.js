// The animal cast. Every animal is a little puppet: cached body parts plus a live, expressive face.
// critter(c, kind, x, y, scale, options) draws a whole animal with its feet at (x, y); about 170 units tall at scale 1.
// head(c, kind, x, y, scale, options) draws just the head, centred.
import { TAU, INK, pen, sprite, put, oval, circ, light, dark, svg, shade } from './draw.js';
import { prop } from './props.js';

const HEAD = 'M 0 -46 C 35 -46 57 -25 57 2 C 57 31 33 45 0 45 C -33 45 -57 31 -57 2 C -57 -25 -35 -46 0 -46 Z';
const BODY = 'M 0 -90 C 25 -90 37 -64 41 -38 C 44 -13 27 -4 0 -4 C -27 -4 -44 -13 -41 -38 C -37 -64 -25 -90 0 -90 Z';
const MASK = 'M 0 -15 C 13 -34 47 -30 47 3 C 47 31 25 41 0 41 C -25 41 -47 31 -47 3 C -47 -30 -13 -34 0 -15 Z';

// col = fur, belly, ear shape, inner ear colour, muzzle colour ('' = none), nose, tail
export const SPECIES = {
  bear: { col: '#b97b4c', belly: '#ebc296', ear: 'round', inn: '#ebc296', muz: '#f5d8b4', tail: 'puff' },
  cat: { col: '#9a98cf', belly: '#e9e6fb', ear: 'cat', inn: '#ffb3cb', muz: '#e9e6fb', nose: '#ff7d9c', tail: 'long', whisk: 1 },
  bunny: { col: '#fdeef3', belly: '#ffffff', ear: 'bunny', inn: '#ffb0c8', muz: '#ffffff', nose: '#ff7d9c', tail: 'puff' },
  fox: { col: '#ff8b3d', belly: '#fff3e2', ear: 'fox', inn: '#4b2d3f', muz: '', tail: 'fox' },
  frog: { col: '#6fd05c', belly: '#d9f7b0', ear: 'frog', muz: '', noNose: 1, ex: 27, ey: -42, wide: 1, tail: '' },
  chick: { col: '#ffd440', belly: '#fff0a8', ear: 'tuft', beak: '#ff8f2b', wing: 1, tail: '', feet: '#ff9d3a' },
  elephant: { col: '#90b4de', belly: '#c5dbf3', ear: 'elephant', inn: '#f7bfd2', muz: '', trunk: 1, tail: 'thin' },
  panda: { col: '#ffffff', belly: '#ffffff', ear: 'round', earCol: '#443d5e', inn: '#5b5378', muz: '#ffffff', limb: '#443d5e', patch: '#443d5e', tail: 'puff' },
  pig: { col: '#ffabc2', belly: '#ffd0dd', ear: 'pig', inn: '#ff86a6', muz: '', snout: '#ff89a8', tail: 'curl' },
  cow: { col: '#fffaf2', belly: '#ffffff', ear: 'cow', inn: '#ffc0b5', muz: '', snout: '#ffc4b4', wideSnout: 1, spots: '#8b5c43', tail: 'tuft' },
  lion: { col: '#fbc552', belly: '#ffe7ad', ear: 'lion', inn: '#ffe7ad', mane: '#d9742c', muz: '#ffefc9', tail: 'tuft' },
  monkey: { col: '#9b6546', belly: '#f3cfa4', ear: 'monkey', inn: '#f3cfa4', muz: '', mask: '#f7d6ae', noNose: 1, tail: 'long' },
  mouse: { col: '#bfc5dc', belly: '#eef0fa', ear: 'mouse', inn: '#ffb6cb', muz: '#eef0fa', nose: '#ff7d9c', tail: 'thin', whisk: 1 },
  dog: { col: '#efc288', belly: '#fff0d8', ear: 'dog', earCol: '#9c653d', muz: '#fff0d8', eyeSpot: '#9c653d', tail: 'wag' },
  owl: { col: '#9a79dc', belly: '#ddcdfb', ear: 'owl', beak: '#ffb02e', wing: 1, discs: 1, ex: 22, ey: -3, tail: '', feet: '#ffb02e' },
  penguin: { col: '#41518c', belly: '#ffffff', ear: 'none', beak: '#ff9f2e', mask: '#ffffff', wing: 1, tail: '', feet: '#ff9f2e' },
  sheep: { col: '#fff4e3', belly: '#fff9ee', ear: 'sheep', earCol: '#7a6880', muz: '', wool: 1, faceCol: '#7a6880', limb: '#7a6880', pale: 1, tail: 'puff' },
  tiger: { col: '#ff9f3f', belly: '#fff1dc', ear: 'round', inn: '#fff1dc', muz: '#fff1dc', nose: '#ff7d9c', stripes: '#5a3344', tail: 'long' },
  koala: { col: '#a9b4c9', belly: '#e8edf7', ear: 'koala', inn: '#f5cbd8', muz: '', bigNose: 1, tail: '' },
  duck: { col: '#ffffff', belly: '#ffffff', ear: 'tuft', bill: '#ffab2e', wing: 1, tail: 'duck', feet: '#ffab2e' },
  zebra: { col: '#ffffff', belly: '#ffffff', ear: 'cat', inn: '#ffc0d0', muz: '#6b6386', maneTop: '#443d5e', stripes: '#443d5e', pale: 1, tail: 'tuft' },
  giraffe: { col: '#ffd45e', belly: '#fff0bf', ear: 'giraffe', inn: '#fff0bf', muz: '#fff0bf', spots: '#c98336', tail: 'tuft' },
  raccoon: { col: '#9aa3b8', belly: '#e3e7f1', ear: 'round', inn: '#e3e7f1', muz: '#ffffff', patch: '#4b4a66', tail: 'ring' },
  alien: { col: '#9be36d', belly: '#dbf8bd', ear: 'alien', muz: '', noNose: 1, third: 1, tail: '' }
};
export const FRIENDS = ['bear', 'cat', 'bunny', 'fox', 'chick', 'elephant', 'frog', 'panda', 'pig', 'monkey'];

function mirrored(c, fn) { fn(1); c.save(); c.scale(-1, 1); fn(-1); c.restore(); }

function drawEars(P, sp) {
  const c = P.c, col = sp.earCol || sp.col, inn = sp.inn || light(col, .5);
  mirrored(c, () => {
    switch (sp.ear) {
      case 'round': P.e(-39, -37, 20, 20, col).fe(-38, -35, 11, 11, inn); break;
      case 'mouse': P.e(-46, -38, 31, 31, col).fe(-45, -36, 20, 20, inn); break;
      case 'koala': P.e(-54, -20, 31, 28, col).fe(-55, -18, 18, 16, inn); break;
      case 'cat': P.p('M -52 -8 C -60 -40 -56 -70 -46 -72 C -34 -72 -14 -52 -8 -42 Z', col).fp('M -46 -28 C -50 -44 -49 -58 -45 -60 C -38 -59 -28 -49 -24 -43 Z', inn); break;
      case 'fox': P.p('M -54 -6 C -68 -42 -66 -80 -54 -84 C -38 -80 -14 -56 -8 -42 Z', col).fp('M -52 -34 C -58 -54 -58 -70 -53 -73 C -44 -70 -32 -56 -27 -48 Z', inn); break;
      case 'bunny': P.e(-21, -78, 14, 42, col, { rot: -.13 }).fe(-21, -76, 7.5, 31, inn, -.13); break;
      case 'dog': P.p('M -36 -40 C -62 -48 -80 -14 -72 18 C -68 36 -50 32 -47 12 Z', col); break;
      case 'elephant': P.e(-64, -2, 37, 43, col).fe(-66, 1, 25, 31, inn); break;
      case 'pig': P.p('M -46 -28 C -58 -52 -50 -64 -40 -62 C -26 -58 -16 -48 -14 -42 Z', col).fp('M -43 -36 C -48 -48 -44 -54 -39 -53 C -32 -51 -27 -46 -25 -43 Z', inn); break;
      case 'cow': P.e(-25, -50, 8, 15, '#f4e2c4', { rot: -.35 }).e(-62, -14, 19, 11, sp.spots, { rot: .35 }).fe(-62, -13, 11, 6, inn, .35); break;
      case 'giraffe': P.l('M -18 -42 L -22 -66', 9, '#e0a53e').e(-22, -68, 9, 9, '#a5652c').e(-58, -20, 18, 10, col, { rot: .45 }).fe(-58, -19, 10, 5, inn, .45); break;
      case 'sheep': P.e(-58, -4, 18, 10, col, { rot: -.3 }); break;
      case 'monkey': P.e(-55, 0, 18, 20, col).fe(-55, 1, 11, 13, inn); break;
      case 'owl': P.p('M -50 -18 C -62 -48 -58 -64 -52 -64 C -38 -60 -24 -50 -14 -42 Z', col); break;
      case 'frog': P.e(-27, -39, 20, 19, col); break;
      case 'lion': P.e(-40, -40, 17, 17, sp.col).fe(-40, -39, 9, 9, inn); break;
      case 'alien': P.l('M -20 -40 C -24 -58 -34 -62 -36 -70', 6, dark(sp.col, .15)).e(-37, -74, 9, 9, '#ffd84a'); break;
      default: break;
    }
  });
}

function drawHead(c, sp) {
  const P = pen(c);
  if (sp.mane) { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; P.e(Math.cos(a) * 56, Math.sin(a) * 50, 21, 21, i % 2 ? sp.mane : light(sp.mane, .1)); } }
  drawEars(P, sp);
  if (sp.ear === 'tuft') P.p('M -4 -42 C -22 -54 -22 -66 -16 -66 C -8 -66 -4 -56 -1 -50 C -2 -62 2 -74 9 -73 C 16 -71 11 -56 6 -50 C 12 -58 22 -60 23 -54 C 24 -48 12 -42 6 -40 Z', sp.col === '#ffffff' ? '#f4f4ff' : sp.col);
  const face = sp.faceCol || sp.col;
  P.p(HEAD, face);
  c.save(); c.clip(svg(HEAD));
  if (sp.ear === 'fox') P.fp('M -58 6 C -40 -8 -20 0 0 24 C 20 0 40 -8 58 6 C 60 40 30 52 0 50 C -30 52 -60 40 -58 6 Z', '#fff6ea');
  if (sp.mask) P.fp(MASK, sp.mask);
  if (sp.patch) { P.fe(-23, 0, 15, 19, sp.patch, .45); P.fe(23, 0, 15, 19, sp.patch, -.45); }
  if (sp.eyeSpot) P.fe(-24, -6, 20, 22, sp.eyeSpot, .2);
  if (sp.spots) { P.fe(-30, -20, 24, 20, sp.spots, .3); P.fe(34, -34, 15, 12, sp.spots, .2); if (sp.ear === 'giraffe') { P.fe(48, 6, 11, 13, sp.spots); P.fe(-50, 14, 9, 11, sp.spots); P.fe(4, -40, 10, 7, sp.spots); } }
  if (sp.stripes) for (const k of [-1, 1]) { P.l('M ' + k * 58 + ' -12 L ' + k * 40 + ' -8', 7, sp.stripes); P.l('M ' + k * 60 + ' 6 L ' + k * 43 + ' 8', 7, sp.stripes); P.l('M ' + k * 58 + ' 24 L ' + k * 42 + ' 22', 6, sp.stripes); P.l('M ' + k * 14 + ' -48 L ' + k * 11 + ' -32', 6, sp.stripes); }
  if (sp.stripes) P.l('M 0 -50 L 0 -29', 7, sp.stripes);
  if (sp.whisk && sp.ear === 'cat') { P.l('M -11 -47 L -8 -33', 5, dark(sp.col, .22)); P.l('M 11 -47 L 8 -33', 5, dark(sp.col, .22)); P.l('M 0 -48 L 0 -30', 5, dark(sp.col, .22)); }
  c.restore();
  if (sp.maneTop) P.p('M -9 -44 C -18 -66 -8 -78 0 -76 C 10 -78 18 -64 10 -42 C 8 -30 -6 -30 -9 -44 Z', sp.maneTop);
  if (sp.wool) { const w = [[-44, -26, 18], [-26, -42, 20], [0, -48, 22], [26, -42, 20], [44, -26, 18], [-13, -33, 16], [13, -33, 16]]; for (const q of w) P.e(q[0], q[1], q[2], q[2] * .92, sp.col); }
  if (sp.discs) { P.e(-22, -2, 24, 25, '#ffffff', { k: .35 }); P.e(22, -2, 24, 25, '#ffffff', { k: .35 }); }
  if (sp.muz) P.e(0, 21, 26, 18, sp.muz, { k: .45 });
  if (sp.snout) { if (sp.wideSnout) { P.e(0, 23, 37, 20, sp.snout); P.fe(-13, 18, 4, 5.5, '#c9776c'); P.fe(13, 18, 4, 5.5, '#c9776c'); } else { P.e(0, 14, 21, 15, sp.snout); P.fe(-7.5, 14, 3.6, 5.5, '#c74d70'); P.fe(7.5, 14, 3.6, 5.5, '#c74d70'); } }
  if (sp.trunk) { P.l('M 0 6 C 0 30 0 52 16 55 C 27 56 32 48 30 41', 25, dark(sp.col, .16)); P.l('M 0 5 C 0 29 0 50 16 53 C 26 54 31 47 29 40', 21, sp.col); P.l('M -7 22 L 6 21', 2.5, dark(sp.col, .22)); P.l('M -7 33 L 6 31', 2.5, dark(sp.col, .22)); P.l('M -4 7 C -5 20 -5 30 -3 40', 4, light(sp.col, .3)); }
  else if (sp.bigNose) P.e(0, 9, 12, 17, '#443d5e');
  else if (!sp.noNose && !sp.beak && !sp.bill && !sp.snout) { P.e(0, sp.ear === 'fox' ? 12 : 11, 8.5, 6.3, sp.nose || '#3c3152', { d: 1.8 }); }
  if (sp.ear === 'frog') { P.fe(-5, 3, 2, 2.6, dark(sp.col, .4)); P.fe(5, 3, 2, 2.6, dark(sp.col, .4)); }
  if (sp.whisk) for (const k of [-1, 1]) { P.l('M ' + k * 32 + ' 16 L ' + k * 56 + ' 11', 2.2, 'rgba(255,255,255,.85)'); P.l('M ' + k * 32 + ' 23 L ' + k * 55 + ' 25', 2.2, 'rgba(255,255,255,.85)'); }
}

function drawBody(c, sp) {
  const P = pen(c);
  c.translate(0, 47);
  const col = sp.wool ? sp.col : sp.col;
  P.p(BODY, col);
  c.save(); c.clip(svg(BODY));
  if (sp.spots) { P.fe(-34, -50, 17, 20, sp.spots, .3); P.fe(32, -22, 15, 14, sp.spots); }
  if (sp.stripes) for (const k of [-1, 1]) for (const y of [-62, -44, -26]) P.l('M ' + k * 46 + ' ' + y + ' L ' + k * 29 + ' ' + (y + 3), 6, sp.stripes);
  c.restore();
  if (!sp.wool && sp.belly !== sp.col) P.e(0, -36, sp.mask ? 30 : 25, sp.mask ? 33 : 28, sp.belly, { k: .4 });
  if (sp.wool) for (const q of [[-26, -30, 20], [26, -30, 20], [0, -22, 22], [-16, -58, 19], [16, -58, 19], [0, -44, 20]]) P.e(q[0], q[1], q[2], q[2] * .9, sp.col, { k: .8 });
}

const TAILS = {
  puff: P => P.e(0, 0, 14, 13, P.col), long: P => P.l('M 0 0 C 26 6 36 -14 26 -34 C 22 -44 30 -52 36 -48', 11, dark(P.col, .1)).l('M 0 -1 C 26 5 35 -15 25 -34', 7, P.col),
  fox: P => P.p('M -6 6 C 20 18 50 0 46 -36 C 45 -48 36 -50 30 -42 C 20 -26 4 -22 -6 -8 Z', P.col).p('M 26 -36 C 32 -52 46 -52 46 -36 C 47 -24 42 -16 38 -12 C 36 -22 32 -30 26 -36 Z', '#fff6ea'),
  thin: P => P.l('M 0 0 C 22 4 30 -10 34 -26', 5, dark(P.col, .15)), curl: P => P.l('M 0 0 C 14 2 20 -10 12 -14 C 4 -16 4 -2 18 -4 C 26 -6 28 -14 28 -18', 5, dark(P.col, .12)),
  tuft: P => P.l('M 0 0 C 22 4 30 -12 32 -26', 6, dark(P.col, .12)).e(33, -34, 9, 12, P.col2), wag: P => P.l('M 0 0 C 18 -2 26 -16 30 -34', 14, P.col), duck: P => P.p('M -8 6 C 12 6 26 -6 26 -22 C 14 -16 2 -16 -8 -10 Z', P.col),
  ring: P => { P.l('M 0 0 C 24 6 38 -14 34 -40', 22, P.col); P.l('M 14 4 L 20 -10', 7, '#4b4a66', 'butt'); P.l('M 26 -8 L 40 -16', 7, '#4b4a66', 'butt'); P.l('M 24 -28 L 46 -30', 7, '#4b4a66', 'butt'); return P; }
};

function part(kind, name) {
  const sp = SPECIES[kind], id = 'cr/' + kind + '/' + name;
  switch (name) {
    case 'head': return s => sprite(id, 220, 230, c => drawHead(c, sp), s);
    case 'body': return s => sprite(id, 110, 112, c => drawBody(c, sp), s);
    case 'tail': return s => sprite(id, 130, 130, c => { const P = pen(c); P.col = sp.col; P.col2 = sp.mane || sp.spots || sp.stripes || dark(sp.col, .3); TAILS[sp.tail](P); }, s);
    case 'arm': return s => sprite(id, 60, 110, c => { const P = pen(c), k = sp.limb || sp.col; if (sp.wing) P.p('M -9 -4 C 6 -10 15 8 13 27 C 12 43 2 47 -2 41 C -13 27 -16 6 -9 -4 Z', k); else P.r(-9.5, -5, 19, 45, 9.5, k); }, s);
    case 'leg': return s => sprite(id, 60, 70, c => { const P = pen(c), k = sp.feet || sp.limb || sp.col; if (sp.feet) P.l('M 0 -4 L 0 14', 7, dark(k, .1)).e(3, 17, 15, 7, k); else P.r(-11, -8, 22, 27, 10, k).e(2, 16, 14.5, 8.5, k); }, s);
    case 'sole': return s => sprite(id, 50, 50, c => { const P = pen(c), k = sp.feet || sp.limb || sp.col; P.e(0, 0, 14, 15, k); if (!sp.feet) { P.fe(0, 3, 7, 7, light(k, .5)); P.fe(-6, -6, 2.6, 3, light(k, .5)); P.fe(0, -8, 2.6, 3, light(k, .5)); P.fe(6, -6, 2.6, 3, light(k, .5)); } }, s);
    case 'beak': return s => sprite(id, 60, 40, c => { const P = pen(c); if (sp.bill) P.p('M -23 -4 C -14 -14 14 -14 23 -4 C 26 6 12 9 0 9 C -12 9 -26 6 -23 -4 Z', sp.bill); else P.p('M -14 -6 C -8 -13 8 -13 14 -6 C 10 6 4 11 0 11 C -4 11 -10 6 -14 -6 Z', sp.beak); }, s);
    default: return null;
  }
}
const parts = {};
const get = (kind, name, s) => { const k = kind + name; return (parts[k] || (parts[k] = part(kind, name)))(s); };

// ---------------------------------------------------------------- faces
export const MOODS = ['happy', 'joy', 'surprised', 'sad', 'sleepy', 'silly', 'angry', 'scared', 'yum'];
function drawFace(c, kind, sp, o, sc) {
  const m = o.mood || 'happy', t = o.t || 0, ex = sp.ex || 21, ey = sp.ey === undefined ? -5 : sp.ey;
  const lx = (o.look ? o.look[0] : 0) * 3.4, ly = (o.look ? o.look[1] : 0) * 3;
  const seed = (o.seed || kind.length * 1.37 + kind.charCodeAt(1) * .31);
  const b = (t + seed) % 3.9, blink = o.blink === undefined ? (b < .13 || (seed % 2 > 1 && b > .26 && b < .37)) : o.blink;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pale = sp.pale && !sp.maneTop, line = pale ? '#fff' : INK;
  // cheeks
  if (!sp.patch && !pale) { const a = m === 'joy' || m === 'yum' ? .62 : .42; oval(c, -ex - 17, ey + 21, 9, 6, 'rgba(255,95,130,' + a + ')'); oval(c, ex + 17, ey + 21, 9, 6, 'rgba(255,95,130,' + a + ')'); }
  const arc = (x, y, r, up) => { c.beginPath(); if (up) c.arc(x, y + 4, r, Math.PI * 1.12, Math.PI * 1.88); else c.arc(x, y - 3, r, Math.PI * .15, Math.PI * .85); c.lineWidth = 4; c.strokeStyle = sp.patch || pale ? '#fff' : INK; c.stroke(); };
  const eye = x => {
    if (m === 'joy' || m === 'yum') return arc(x, ey, 8.5, true);
    if (m === 'sleepy' || blink) return arc(x, ey, 8, false);
    if (m === 'silly' && x > 0) return arc(x, ey, 8.5, true);
    if (m === 'surprised' || m === 'scared') { circ(c, x, ey, 13, '#fff'); c.lineWidth = 2; c.strokeStyle = 'rgba(43,37,80,.25)'; c.stroke(); const j = m === 'scared' ? Math.sin(t * 30) * .8 : 0; circ(c, x + lx + j, ey + ly, m === 'scared' ? 4.6 : 7, INK); circ(c, x + lx + 2 + j, ey + ly - 2.4, 1.9, '#fff'); return; }
    if (sp.patch || pale) circ(c, x, ey, 10.5, '#fff');
    oval(c, x + lx, ey + ly, 7.6, 9.4, INK);
    circ(c, x + lx + 2.6, ey + ly - 3.6, 3, '#fff'); circ(c, x + lx - 2.4, ey + ly + 3.4, 1.5, 'rgba(255,255,255,.75)');
  };
  eye(-ex); eye(ex);
  if (sp.third) eye(0);
  if (m === 'sad' || m === 'scared' || m === 'angry') { const q = m === 'angry' ? -5 : 5; c.lineWidth = 4; c.strokeStyle = line; c.beginPath(); c.moveTo(-ex - 9, ey - 17 + q * .8); c.lineTo(-ex + 8, ey - 17 - q * .8); c.moveTo(ex + 9, ey - 17 + q * .8); c.lineTo(ex - 8, ey - 17 - q * .8); c.stroke(); }
  if (m === 'sad') { const f = (t * .8 + seed) % 1; c.globalAlpha *= 1 - f * .7; oval(c, -ex - 4, ey + 13 + f * 16, 4, 6, '#6cc4ff'); c.globalAlpha /= 1 - f * .7; }
  // mouth
  const talk = o.talk || 0, open = m === 'joy' || talk > .15;
  if (sp.beak || sp.bill) {
    const w = sp.bill ? 17 : 10, by = sp.bill ? 17 : 15;
    const gape = m === 'joy' ? 11 : m === 'surprised' ? 13 : m === 'yum' ? 5 + Math.sin(t * 16) * 4 : talk * 13;
    if (gape > 1) { c.beginPath(); c.moveTo(-w, by); c.quadraticCurveTo(0, by + gape * 2.2, w, by); c.closePath(); c.fillStyle = dark(sp.beak || sp.bill, .25); c.fill(); }
    put(c, get(kind, 'beak', sc), 0, sp.bill ? 14 : 14);
    if (m === 'sad') { c.beginPath(); c.arc(0, by + 17, 6, Math.PI * 1.2, Math.PI * 1.8); c.lineWidth = 3; c.strokeStyle = line; c.stroke(); }
    return;
  }
  const mx = sp.trunk ? -19 : 0, my = sp.snout ? (sp.wideSnout ? 30 : 34) : sp.trunk ? 29 : sp.wide ? 15 : sp.third ? 20 : sp.mask ? 20 : sp.bigNose ? 31 : 23;
  const mw = sp.wide ? 23 : sp.wideSnout ? 14 : sp.trunk ? 8 : 10;
  c.save(); c.translate(mx, my);
  if (open) {
    const h = talk > .15 && m !== 'joy' ? 5 + talk * 11 : 15;
    c.beginPath(); c.moveTo(-mw, 0); c.quadraticCurveTo(0, 3, mw, 0); c.quadraticCurveTo(mw * .85, h, 0, h); c.quadraticCurveTo(-mw * .85, h, -mw, 0); c.closePath();
    c.fillStyle = '#8a2c4b'; c.fill(); c.save(); c.clip(); oval(c, 0, h + 1, mw * .7, h * .5, '#ff7f9f'); c.restore();
  } else if (m === 'surprised') oval(c, 0, 6, 5.5, 7, '#8a2c4b');
  else if (m === 'sleepy') oval(c, 0, 4, 4 + Math.sin(t * 1.6), 4.5 + Math.sin(t * 1.6) * 1.4, '#8a2c4b');
  else if (m === 'yum') { const q = Math.sin(t * 15) * 3; oval(c, 0, 4, 8, 3.6 + q * .6, '#8a2c4b'); }
  else {
    c.lineWidth = 3.4; c.strokeStyle = line; c.beginPath();
    if (m === 'sad') c.arc(0, 11, 8, Math.PI * 1.2, Math.PI * 1.8);
    else if (m === 'angry') { c.moveTo(-8, 6); c.lineTo(8, 6); }
    else if (m === 'scared') { c.moveTo(-10, 5); c.quadraticCurveTo(-6, 0, -3, 5); c.quadraticCurveTo(0, 9, 3, 5); c.quadraticCurveTo(6, 0, 10, 5); }
    else if (sp.wide) c.arc(0, -11, 24, Math.PI * .2, Math.PI * .8);
    else if (sp.muz || sp.ear === 'fox') { c.moveTo(-mw, 0); c.quadraticCurveTo(-mw * .5, 7, 0, 0); c.quadraticCurveTo(mw * .5, 7, mw, 0); c.moveTo(0, 0); c.lineTo(0, -5); }
    else c.arc(0, -5, 10, Math.PI * .16, Math.PI * .84);
    c.stroke();
    if (m === 'silly') { c.beginPath(); c.moveTo(-6, 5); c.quadraticCurveTo(-7, 17, 0, 17); c.quadraticCurveTo(7, 17, 6, 5); c.closePath(); c.fillStyle = '#ff7f9f'; c.fill(); }
  }
  c.restore();
}

// Where hats and glasses sit: [size, x, y] measured from the centre of the head.
export const WEAR = {
  crown: [70, 0, -62], partyhat: [82, 0, -76], chefhat: [90, 0, -76], piratehat: [118, 0, -60], wizardhat: [120, 0, -78], beanie: [104, 0, -46], cap: [106, 6, -46],
  sunhat: [138, 0, -48], bow: [58, 28, -44], flower: [50, 30, -42], helmet: [150, 0, 0], sunglasses: [98, 0, -4], glasses: [92, 0, -4], tophat: [96, 0, -74], raincap: [108, 0, -46]
};
export function head(c, kind, x, y, s, o) {
  o = o || {};
  const sp = SPECIES[kind];
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip || 1) * s, s);
  put(c, get(kind, 'head', s), 0, 0);
  drawFace(c, kind, sp, o, s);
  wear(c, o, s);
  c.restore();
}
function wear(c, o, s) {
  if (o.glasses) { const g = WEAR[o.glasses]; prop(c, o.glasses, g[1], g[2], g[0], 0, s); }
  if (o.hat) { const h = WEAR[o.hat] || [80, 0, -66]; prop(c, o.hat, h[1], h[2], h[0], 0, s); }
}

// Whole animal. Options: t, mood, look:[x,y], flip, rot, sq (squash), pose, armL/armR (radians), talk, hat, glasses, scarf, noShadow
export function critter(c, kind, x, y, s, o) {
  o = o || {};
  const sp = SPECIES[kind], t = o.t || 0, pose = o.pose || 'stand', sq = o.sq || 0;
  const seed = o.seed || kind.charCodeAt(0) * .37, br = Math.sin(t * 2.2 + seed) * .012;
  let aL = .38, aR = .38, legL = 0, legR = 0, lift = 0, tiltH = Math.sin(t * 1.1 + seed) * .025, headY = 0;
  if (pose === 'walk') { const w = Math.sin(t * 11); legL = w * .6; legR = -w * .6; aL = .3 + w * .5; aR = .3 - w * .5; lift = Math.abs(Math.cos(t * 11)) * 5; }
  else if (pose === 'cheer') { aL = 2.02 + Math.sin(t * 13) * .24; aR = 2.02 + Math.cos(t * 13) * .24; }
  else if (pose === 'dance') { const w = Math.sin(t * 7); aL = 1.3 + w * 1.1; aR = 1.3 - w * 1.1; tiltH = w * .14; legL = Math.max(0, w) * .5; legR = Math.max(0, -w) * .5; lift = Math.abs(w) * 9; }
  else if (pose === 'wave') { aR = 2.02 + Math.sin(t * 11) * .34; }
  else if (pose === 'dangle') { aL = 1.9 + Math.sin(t * 9) * .15; aR = 1.9 - Math.sin(t * 9) * .15; legL = Math.sin(t * 7) * .35; legR = -Math.sin(t * 7) * .35; }
  else if (pose === 'hold') { aL = .95; aR = .95; }
  else if (pose === 'think') { aR = 2.0; tiltH = .09; }
  else { aL += Math.sin(t * 2.2 + seed) * .04; aR += Math.sin(t * 2.2 + seed + .4) * .04; }
  if (o.armL !== undefined) aL = o.armL; if (o.armR !== undefined) aR = o.armR;
  if (!o.noShadow) shade(c, x, y, 50 * s, 13 * s, .3);
  c.save();
  c.translate(x, y - lift * s); if (o.rot) c.rotate(o.rot);
  c.scale((o.flip || 1) * s * (1 + sq * .55), s * (1 - sq + br));
  const sit = pose === 'sit';
  if (sit) c.translate(0, 10);
  if (sp.tail) { c.save(); c.translate(sp.tail === 'puff' ? 34 : 28, sp.tail === 'puff' ? -24 : -20); c.rotate(Math.sin(t * (o.mood === 'joy' || sp.tail === 'wag' ? 10 : 3) + seed) * .13); put(c, get(kind, 'tail', s), 0, 0); c.restore(); }
  if (!sit) for (const k of [-1, 1]) { c.save(); c.translate(k * 17, -19); c.rotate(k < 0 ? legL : legR); c.scale(k, 1); put(c, get(kind, 'leg', s), 0, 0); c.restore(); }
  put(c, get(kind, 'body', s), 0, -47);
  if (sit) for (const k of [-1, 1]) { c.save(); c.translate(k * 25, -11); c.rotate(k * .25); put(c, get(kind, 'sole', s), 0, 0); c.restore(); }
  for (const k of [-1, 1]) { c.save(); c.translate(k * 31, -68); c.scale(k, 1); c.rotate(-(k < 0 ? aL : aR)); put(c, get(kind, 'arm', s), 0, 0); c.restore(); }
  if (o.scarf) { const P = sprite('scarf' + o.scarf, 100, 80, k => pen(k).p('M 8 -4 C 26 0 28 22 24 34 C 20 38 10 36 8 32 C 10 18 6 8 2 2 Z', o.scarf).r(-38, -15, 76, 20, 10, o.scarf), s); put(c, P, 0, -78); }
  c.translate(0, -120 + headY); c.rotate(tiltH + (o.headRot || 0));
  put(c, get(kind, 'head', s), 0, 0);
  drawFace(c, kind, sp, o, s);
  wear(c, o, s);
  c.restore();
}
// Snoring Zs for sleepers.
export function zzz(c, x, y, t, s) {
  c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const u = (t * .45 + i / 3) % 1, k = (s || 1) * (8 + u * 12); c.globalAlpha = Math.sin(u * Math.PI); c.lineWidth = k * .28; const px = x + u * 34 * (s || 1) + Math.sin(u * 6) * 5, py = y - u * 58 * (s || 1); c.beginPath(); c.moveTo(px - k / 2, py - k / 2); c.lineTo(px + k / 2, py - k / 2); c.lineTo(px - k / 2, py + k / 2); c.lineTo(px + k / 2, py + k / 2); c.stroke(); }
  c.restore();
}
