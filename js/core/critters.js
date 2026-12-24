// The animal cast. Every animal is a little puppet: cached body parts plus a live, expressive face.
// critter(c, kind, x, y, scale, options) draws a whole animal with its feet at (x, y); about 170 units tall at scale 1.
// head(c, kind, x, y, scale, options) draws just the head, centred.
import { TAU, INK, pen, sprite, put, oval, circ, light, dark, svg, shade, clay, rrPath, ellPath, alpha, vgrad, rr, starPath, clamp, lerp } from './draw.js';
import { prop } from './props.js';
import { cape, wings, jet, crown, tool, isTool, rainbowScarf } from './gear.js';
import { view, clock, finger, pointers, ctx2d } from './engine.js';

const HEAD = 'M 0 -46 C 35 -46 57 -25 57 2 C 57 31 33 45 0 45 C -33 45 -57 31 -57 2 C -57 -25 -35 -46 0 -46 Z';
const BODY = 'M 0 -90 C 25 -90 37 -64 41 -38 C 44 -13 27 -4 0 -4 C -27 -4 -44 -13 -41 -38 C -37 -64 -25 -90 0 -90 Z';
const MASK = 'M 0 -15 C 13 -34 47 -30 47 3 C 47 31 25 41 0 41 C -25 41 -47 31 -47 3 C -47 -30 -13 -34 0 -15 Z';

// col = fur, belly, ear shape, inner ear colour, muzzle colour ('' = none), nose, tail, iris = eye colour, hair and fluff = tufts of fur, fit = clothes (name#colour)
export const SPECIES = {
  bear: { col: '#b97b4c', belly: '#ebc296', ear: 'round', inn: '#ebc296', muz: '#f5d8b4', tail: 'puff', iris: '#b8661f', hair: 1, fit: 'overalls#3f86e0' },
  cat: { col: '#9a98cf', belly: '#e9e6fb', ear: 'cat', inn: '#ffb3cb', muz: '#e9e6fb', nose: '#ff7d9c', tail: 'long', whisk: 1, iris: '#3fd08c', fluff: 1, fit: 'collar#ff5d73' },
  bunny: { col: '#fdeef3', belly: '#ffffff', ear: 'bunny', inn: '#ffb0c8', muz: '#ffffff', nose: '#ff7d9c', tail: 'puff', iris: '#c06be8', teeth: 1, fit: 'dress#ff8fbd' },
  fox: { col: '#ff8b3d', belly: '#fff3e2', ear: 'fox', inn: '#4b2d3f', muz: '', tail: 'fox', iris: '#ef9a22', fluff: 1, hair: 1, fit: 'bandana#2fae7a' },
  frog: { col: '#6fd05c', belly: '#d9f7b0', ear: 'frog', muz: '', noNose: 1, ex: 27, ey: -42, wide: 1, tail: '', iris: '#f0b52a', fit: 'cape#ff5d73' },
  chick: { col: '#ffd440', belly: '#fff0a8', ear: 'tuft', beak: '#ff8f2b', wing: 1, tail: '', feet: '#ff9d3a', iris: '#a5602a', fit: 'bowtie#46a6f5' },
  elephant: { col: '#90b4de', belly: '#c5dbf3', ear: 'elephant', inn: '#f7bfd2', muz: '', trunk: 1, ex: 24, ey: -7, tail: 'thin', iris: '#4f8ff0', hair: 2, fit: 'vest#ffb52e' },
  panda: { col: '#ffffff', belly: '#ffffff', ear: 'round', earCol: '#443d5e', inn: '#5b5378', muz: '#ffffff', limb: '#443d5e', patch: '#443d5e', tail: 'puff', iris: '#5f8df5', fit: 'shirt#ff5d73' },
  pig: { col: '#ffabc2', belly: '#ffd0dd', ear: 'pig', inn: '#ff86a6', muz: '', snout: '#ff89a8', ex: 24, ey: -9, tail: 'curl', iris: '#d0588a', hair: 2, fit: 'overalls#2fb5a8' },
  cow: { col: '#fffaf2', belly: '#ffffff', ear: 'cow', inn: '#ffc0b5', muz: '', snout: '#ffc4b4', wideSnout: 1, spots: '#8b5c43', ey: -12, ex: 23, tail: 'tuft', iris: '#a5683a', fit: 'collar#46a6f5' },
  lion: { col: '#fbc552', belly: '#ffe7ad', ear: 'lion', inn: '#ffe7ad', mane: '#d9742c', muz: '#ffefc9', tail: 'tuft', iris: '#e08a1e', fit: 'bowtie#4ecb71' },
  monkey: { col: '#9b6546', belly: '#f3cfa4', ear: 'monkey', inn: '#f3cfa4', muz: '', mask: '#f7d6ae', noNose: 1, tail: 'long', iris: '#a8602c', hair: 1, fit: 'vest#46a6f5' },
  mouse: { col: '#bfc5dc', belly: '#eef0fa', ear: 'mouse', inn: '#ffb6cb', muz: '#eef0fa', nose: '#ff7d9c', tail: 'thin', whisk: 1, iris: '#8f7cf0', teeth: 1, fit: 'bowtie#ff5d73' },
  dog: { col: '#efc288', belly: '#fff0d8', ear: 'dog', earCol: '#9c653d', muz: '#fff0d8', eyeSpot: '#9c653d', tail: 'wag', iris: '#a5683a', hair: 1, fit: 'collar#46a6f5' },
  owl: { col: '#9a79dc', belly: '#ddcdfb', ear: 'owl', beak: '#ffb02e', wing: 1, discs: 1, ex: 22, ey: -3, tail: '', feet: '#ffb02e', iris: '#ffa51f', big: 1.22, fluff: 1 },
  inventor: { col: '#e58a45', belly: '#ffe3bf', ear: 'owl', beak: '#ffc52e', wing: 1, discs: 1, ex: 22, ey: -3, tail: '', feet: '#ffc52e', iris: '#22b8a4', big: 1.22, fluff: 1, hair: 1 },
  penguin: { col: '#41518c', belly: '#ffffff', ear: 'none', beak: '#ff9f2e', mask: '#ffffff', wing: 1, tail: '', feet: '#ff9f2e', iris: '#3f9af0', crest: 1 },
  sheep: { col: '#fff4e3', belly: '#fff9ee', ear: 'sheep', earCol: '#7a6880', muz: '', wool: 1, faceCol: '#7a6880', limb: '#7a6880', pale: 1, tail: 'puff', iris: '#5f8df5' },
  tiger: { col: '#ff9f3f', belly: '#fff1dc', ear: 'round', inn: '#fff1dc', muz: '#fff1dc', nose: '#ff7d9c', stripes: '#5a3344', tail: 'long', iris: '#4fc070', fluff: 1, fit: 'bandana#46a6f5' },
  koala: { col: '#a9b4c9', belly: '#e8edf7', ear: 'koala', inn: '#f5cbd8', muz: '', bigNose: 1, tail: '', iris: '#6f7ff0', hair: 1, fit: 'bandana#c077f0' },
  duck: { col: '#ffffff', belly: '#ffffff', ear: 'tuft', bill: '#ffab2e', wing: 1, tail: 'duck', feet: '#ffab2e', iris: '#3f9af0', fit: 'bowtie#ff5d73' },
  zebra: { col: '#ffffff', belly: '#ffffff', ear: 'cat', inn: '#ffc0d0', muz: '#6b6386', maneTop: '#443d5e', stripes: '#443d5e', pale: 1, tail: 'tuft', iris: '#8f6cf5', fit: 'bowtie#ff83bd' },
  giraffe: { col: '#ffd45e', belly: '#fff0bf', ear: 'giraffe', inn: '#fff0bf', muz: '#fff0bf', spots: '#c98336', tail: 'tuft', iris: '#b8761f', fit: 'bowtie#46a6f5' },
  raccoon: { col: '#9aa3b8', belly: '#e3e7f1', ear: 'round', inn: '#e3e7f1', muz: '#ffffff', patch: '#4b4a66', tail: 'ring', iris: '#4fa0f0', fluff: 1, fit: 'bandana#ff9b38' },
  alien: { col: '#9be36d', belly: '#dbf8bd', ear: 'alien', muz: '', noNose: 1, third: 1, tail: '', iris: '#a24ff0' }
};
export const FRIENDS = ['bear', 'cat', 'bunny', 'fox', 'chick', 'elephant', 'frog', 'panda', 'pig', 'monkey'];

// The left ear; the right one is its mirror image.
function drawEar(P, sp) {
  const col = sp.earCol || sp.col, inn = sp.inn || light(col, .5);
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
}

const FLUFF = 'M 36 -6 C 54 -4 64 3 71 13 C 63 11 60 12 57 14 C 63 19 67 25 68 32 C 60 28 56 28 52 30 C 55 35 56 40 55 46 C 46 41 36 40 26 42 Z';
const HAIR = 'M -13 -41 C -20 -52 -14 -63 -3 -63 C -7 -58 -4 -54 -1 -52 C -1 -61 7 -69 17 -66 C 11 -62 12 -55 13 -51 C 17 -56 24 -56 27 -52 C 20 -50 17 -44 13 -40 Z';
// A soft spot of light, used for shiny foreheads and round tummies.
function gleam(c, x, y, r, col, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, alpha(col, a)); g.addColorStop(1, alpha(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
// Ears wiggle on their own: where they are fixed, the middle of the picture, its size, how much they swing.
const EARS = {
  round: [-34, -30, -39, -37, 48, 48, .07], mouse: [-34, -26, -46, -38, 70, 70, .08], koala: [-40, -14, -54, -20, 72, 66, .08], cat: [-30, -36, -34, -40, 66, 78, .07], fox: [-30, -36, -38, -46, 74, 92, .08], bunny: [-17, -42, -22, -78, 60, 100, .11], dog: [-42, -34, -57, -8, 66, 100, .16],
  elephant: [-40, -4, -64, -2, 86, 98, .17], pig: [-28, -40, -35, -46, 60, 50, .09], cow: [-44, -18, -50, -36, 80, 74, .1], giraffe: [-20, -40, -46, -46, 84, 84, .05], sheep: [-44, -8, -58, -4, 50, 40, .12], monkey: [-42, 0, -55, 0, 46, 50, .07], owl: [-30, -36, -38, -42, 64, 60, .09],
  frog: [-27, -39, -27, -39, 50, 50, 0], lion: [-34, -34, -40, -40, 44, 44, .08], alien: [-20, -40, -32, -60, 56, 76, .13]
};
const drawMane = (c, sp) => { const P = pen(c); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; P.at(Math.cos(a) * 52, Math.sin(a) * 47, a + 1.57, 0, q => q.p('M -17 14 C -21 -8 -8 -26 6 -31 C 14 -20 21 -4 17 14 Z', i % 2 ? sp.mane : light(sp.mane, .12))); } };

function drawHead(c, sp) {
  const P = pen(c);
  if (sp.fluff) for (const k of [-1, 1]) { c.save(); c.scale(k, 1); P.p(FLUFF, sp.ear === 'fox' ? '#fff6ea' : light(sp.col, .08), { d: 3 }); c.restore(); }
  if (sp.ear === 'tuft') P.p('M -4 -42 C -22 -54 -22 -66 -16 -66 C -8 -66 -4 -56 -1 -50 C -2 -62 2 -74 9 -73 C 16 -71 11 -56 6 -50 C 12 -58 22 -60 23 -54 C 24 -48 12 -42 6 -40 Z', sp.col === '#ffffff' ? '#f4f4ff' : sp.col);
  const face = sp.faceCol || sp.col;
  P.p(HEAD, face);
  c.save(); c.clip(svg(HEAD));
  gleam(c, -14, -44, 62, '#ffffff', .34); gleam(c, 14, 62, 52, light(face, .6), .5);
  if (sp.ear === 'fox') P.fp('M -58 6 C -40 -8 -20 0 0 24 C 20 0 40 -8 58 6 C 60 40 30 52 0 50 C -30 52 -60 40 -58 6 Z', '#fff6ea');
  if (sp.mask) P.fp(MASK, sp.mask);
  if (sp.patch) { P.fe(-23, 0, 15, 19, sp.patch, .45); P.fe(23, 0, 15, 19, sp.patch, -.45); }
  if (sp.eyeSpot) P.fe(-24, -6, 20, 22, sp.eyeSpot, .2);
  if (sp.spots) { P.fe(-30, -20, 24, 20, sp.spots, .3); P.fe(34, -34, 15, 12, sp.spots, .2); if (sp.ear === 'giraffe') { P.fe(48, 6, 11, 13, sp.spots); P.fe(-50, 14, 9, 11, sp.spots); P.fe(4, -40, 10, 7, sp.spots); } }
  if (sp.stripes) for (const k of [-1, 1]) { P.l('M ' + k * 58 + ' -12 L ' + k * 40 + ' -8', 7, sp.stripes); P.l('M ' + k * 60 + ' 6 L ' + k * 43 + ' 8', 7, sp.stripes); P.l('M ' + k * 58 + ' 24 L ' + k * 42 + ' 22', 6, sp.stripes); P.l('M ' + k * 14 + ' -48 L ' + k * 11 + ' -32', 6, sp.stripes); }
  if (sp.stripes) P.l('M 0 -50 L 0 -29', 7, sp.stripes);
  if (sp.whisk && sp.ear === 'cat') { P.l('M -11 -47 L -8 -33', 5, dark(sp.col, .22)); P.l('M 11 -47 L 8 -33', 5, dark(sp.col, .22)); P.l('M 0 -48 L 0 -30', 5, dark(sp.col, .22)); }
  c.restore();
  if (sp.hair === 1) P.p(HAIR, light(face, .1), { d: 2.4 });
  if (sp.hair === 2) for (const [x, r] of [[-7, -.35], [0, 0], [7, .35]]) P.at(x, -43, r, 0, q => q.l('M 0 2 C -2 -6 2 -10 0 -17', 4, dark(face, .14)));
  if (sp.crest) { P.p('M -9 -40 C -18 -56 -8 -68 4 -66 C -2 -60 2 -56 7 -56 C 10 -64 20 -66 26 -60 C 18 -58 17 -52 12 -42 Z', light(face, .1), { d: 2.4 }); for (const k of [-1, 1]) { c.save(); c.scale(k, 1); P.fp('M 15 -30 C 26 -40 44 -36 52 -22 C 44 -29 32 -31 22 -25 Z', '#ffcf4a'); c.restore(); } }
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

function drawBody(c, sp, fit) {
  const P = pen(c);
  c.translate(0, 47);
  const col = sp.col;
  P.p(BODY, col);
  c.save(); c.clip(svg(BODY));
  gleam(c, -12, -66, 44, '#ffffff', .22);
  if (sp.spots) { P.fe(-34, -50, 17, 20, sp.spots, .3); P.fe(32, -22, 15, 14, sp.spots); }
  if (sp.stripes) for (const k of [-1, 1]) for (const y of [-62, -44, -26]) P.l('M ' + k * 46 + ' ' + y + ' L ' + k * 29 + ' ' + (y + 3), 6, sp.stripes);
  c.restore();
  if (!sp.wool && sp.belly !== sp.col) { P.e(0, -36, sp.mask ? 30 : 25, sp.mask ? 33 : 28, sp.belly, { k: .4 }); if (sp.ear === 'owl') for (const [x, y] of [[-10, -46], [0, -46], [10, -46], [-5, -36], [5, -36], [-10, -26], [0, -26], [10, -26]]) P.l('M ' + (x - 4) + ' ' + y + ' Q ' + x + ' ' + (y + 6) + ' ' + (x + 4) + ' ' + y, 2.4, dark(sp.belly, .22)); else if (!sp.wing && sp.ear !== 'frog' && sp.ear !== 'alien') P.p('M -17 -66 C -8 -72 8 -72 17 -66 C 15 -58 12 -56 9 -56 C 9 -50 5 -47 3 -52 C 1 -45 -3 -45 -4 -52 C -8 -48 -10 -52 -9 -56 C -13 -56 -16 -60 -17 -66 Z', light(sp.belly, .4), { k: .5, d: 2 }); }
  if (sp.wool) for (const q of [[-26, -30, 20], [26, -30, 20], [0, -22, 22], [-16, -58, 19], [16, -58, 19], [0, -44, 20]]) P.e(q[0], q[1], q[2], q[2] * .9, sp.col, { k: .8 });
  if (fit) { c.save(); fit.draw(P, c, fit.col, sp); c.restore(); }
}

// ---------------------------------------------------------------- clothes. A fit is a name and a colour: 'overalls#3f86e0'
const inBody = c => c.clip(svg(BODY));
const dots = (P, list, r, col) => { for (const [x, y] of list) P.fe(x, y, r, r, col); };
const FITS = {
  overalls: { pants: 1, draw(P, c, k) { c.save(); inBody(c); P.l('M -17 -58 L -29 -92', 8, dark(k, .1)).l('M 17 -58 L 29 -92', 8, dark(k, .1)); clay(c, rrPath(-54, -41, 108, 52, 4), k, [-54, -41, 108, 40], { d: 4 }); c.restore(); P.r(-22, -65, 44, 36, 9, k, { d: 3 }); P.r(-12, -52, 24, 19, 6, light(k, .22), { d: 2 }).s(0, -43, 7, '#ffd84a', { d: 1.4 }); for (const x of [-17, 17]) P.e(x, -59, 4.2, 4.2, '#ffd84a', { d: 1.2 }); } },
  vest: { draw(P, c, k) { c.save(); inBody(c); for (const q of [-1, 1]) { c.save(); c.scale(q, 1); P.p('M 13 -96 C 15 -62 20 -34 25 -20 C 34 -10 46 -14 56 -18 L 56 -96 Z', k, { d: 3 }); P.l('M 13 -96 C 15 -62 20 -34 25 -20', 3, light(k, .5)); c.restore(); } c.restore(); for (const y of [-56, -42]) P.fe(24, y, 2.8, 2.8, '#fff7d8'); } },
  shirt: { sleeve: 1, draw(P, c, k) { c.save(); inBody(c); clay(c, rrPath(-54, -96, 108, 66, 4), '#ffffff', [-54, -96, 108, 64], { d: 3, k: .6 }); for (const y of [-70, -56, -42]) P.l('M -56 ' + y + ' Q 0 ' + (y + 9) + ' 56 ' + y, 7, k, 'butt'); P.l('M -56 -30 Q 0 -21 56 -30', 4, dark(k, .2), 'butt'); c.restore(); } },
  dress: { sleeve: 1, draw(P, c, k) { P.p('M -29 -80 C -24 -58 -42 -32 -51 -16 C -42 -6 -34 -16 -25 -8 C -16 -2 -10 -12 0 -6 C 10 -12 16 -2 25 -8 C 34 -16 42 -6 51 -16 C 42 -32 24 -58 29 -80 Z', k, { d: 3.5 }); dots(P, [[-22, -30], [-4, -38], [14, -30], [-34, -18], [30, -18], [-10, -20], [10, -17], [-13, -50], [10, -52]], 3, 'rgba(255,255,255,.85)'); P.l('M -27 -57 Q 0 -50 27 -57', 5, light(k, .55)); P.e(-10, -73, 12, 6, '#ffffff', { rot: .25, d: 1.5 }).e(10, -73, 12, 6, '#ffffff', { rot: -.25, d: 1.5 }); } },
  bandana: { draw(P, c, k) { P.p('M -34 -80 C -12 -68 12 -68 34 -80 C 30 -62 12 -48 1 -43 C -12 -48 -30 -62 -34 -80 Z', k, { d: 3 }); dots(P, [[-16, -66], [0, -62], [16, -66], [-7, -54], [8, -54]], 2.6, 'rgba(255,255,255,.85)'); } },
  bowtie: { draw(P, c, k) { P.p('M 0 -68 C -8 -82 -25 -83 -25 -70 C -25 -55 -8 -56 0 -68 Z', k, { d: 2.4 }).p('M 0 -68 C 8 -82 25 -83 25 -70 C 25 -55 8 -56 0 -68 Z', k, { d: 2.4 }).e(0, -68, 6.5, 7, light(k, .2), { d: 1.8 }); } },
  collar: { draw(P, c, k) { P.l('M -29 -76 C -12 -64 12 -64 29 -76', 10, dark(k, .16)).l('M -29 -77 C -12 -65 12 -65 29 -77', 6.5, k); P.e(0, -58, 10, 10, '#ffcf33', { d: 2 }).l('M -8 -58 L 8 -58', 2.4, '#c98a10').fe(0, -52.5, 2.2, 2.2, '#8a5a10'); } },
  cape: { cape: 1, draw(P, c, k) { P.l('M -24 -74 C -10 -66 10 -66 24 -74', 5, '#ffcf33').e(-24, -74, 6.5, 6.5, '#ffcf33', { d: 1.6 }).e(24, -74, 6.5, 6.5, '#ffcf33', { d: 1.6 }); } },
  // the teacher's starry cloak, the inventor's tool apron, the captain's coat
  cloak: { cape: 1, gold: 1, draw(P, c, k) { const RB = k === '#rainbow' ? ['#ff5d73', '#ff9b38', '#ffd43b', '#5fce62', '#46a6f5', '#a06cf5'] : null; for (const q of [-1, 1]) { c.save(); c.scale(q, 1); const D = 'M 0 -72 C 14 -78 28 -78 34 -72 C 48 -46 54 -24 53 -8 C 44 -2 36 -4 31 -8 C 30 -34 20 -58 0 -72 Z'; if (RB) { c.save(); c.clip(svg(D)); RB.forEach((z, i) => { c.fillStyle = z; c.beginPath(); c.arc(0, -84, 92 - i * 12.5, 0, TAU); c.fill(); }); c.restore(); c.lineWidth = 2.4; c.strokeStyle = '#fff6d0'; c.stroke(svg(D)); } else P.p(D, k, { d: 3 }); P.l('M 0 -72 C 20 -58 30 -34 31 -8', 3.4, '#ffcf33'); P.s(41, -24, 6, '#ffe06a', { d: 1 }).s(37, -48, 4.5, '#ffe06a', { d: 1 }); c.restore(); } P.s(0, -69, 11, '#ffcf33', { d: 2 }); } },
  apron: { draw(P, c, k) { P.l('M -20 -64 L -29 -88', 6, dark(k, .25)).l('M 20 -64 L 29 -88', 6, dark(k, .25)); P.p('M -23 -66 C -10 -62 10 -62 23 -66 C 26 -46 38 -34 38 -14 C 20 -4 -20 -4 -38 -14 C -38 -34 -26 -46 -23 -66 Z', k, { d: 3.4 }); P.l('M 10 -50 L 14 -32', 4.5, '#46a6f5').l('M 12 -47 L 12 -52', 5, '#ffd84a').at(-10, -44, -.3, 0, q => q.l('M 0 -10 L 0 12', 5, '#cfd8ea').e(0, -11, 6, 6, '#cfd8ea', { d: 1 }).fe(0, -14, 2.6, 4, k)); P.r(-24, -38, 48, 22, 7, light(k, .16), { d: 2.4 }).l('M 0 -37 L 0 -18', 2.4, dark(k, .22)); } },
  coat: { sleeve: 1, pants: 1, draw(P, c, k) { c.save(); inBody(c); clay(c, rrPath(-54, -96, 108, 100, 4), k, [-54, -96, 108, 92], { d: 4 }); c.restore(); P.p('M -15 -80 L 0 -56 L 15 -80 Z', '#ffffff', { d: 1.5 }).p('M -5 -72 L 5 -72 L 3 -64 L 7 -48 L 0 -42 L -7 -48 L -3 -64 Z', '#ff5d73', { d: 1.4 }); P.l('M 0 -44 L 0 -8', 2.6, dark(k, .3)); for (const y of [-36, -22]) for (const x of [-10, 10]) P.e(x, y, 3.6, 3.6, '#ffd84a', { d: 1 }); } }
};
const fits = {};
// 'cloak#rainbow' takes its colours from the rainbow cape
const fitOf = f => fits[f] || (fits[f] = Object.assign({ id: f, col: f.slice(f.indexOf('#')) }, FITS[f.slice(0, f.indexOf('#'))]));
const TAILS = {
  puff: P => { for (const [x, y, r] of [[-6, 4, 11], [7, 6, 11], [9, -6, 11], [-3, -8, 11], [2, 0, 12]]) P.e(x, y, r, r * .95, P.col, { d: 2.4 }); return P; }, long: P => P.l('M 0 0 C 26 6 36 -14 26 -34 C 22 -44 30 -52 36 -48', 11, dark(P.col, .1)).l('M 0 -1 C 26 5 35 -15 25 -34', 7, P.col),
  fox: P => P.p('M -8 8 C 22 24 58 2 54 -38 C 53 -52 42 -56 34 -46 C 22 -28 4 -24 -8 -8 Z', P.col).p('M 29 -40 C 36 -58 54 -58 54 -38 C 55 -26 49 -16 44 -11 C 43 -18 40 -20 38 -18 C 39 -26 36 -30 32 -28 C 33 -33 32 -37 29 -40 Z', '#fff6ea'),
  thin: P => P.l('M 0 0 C 22 4 30 -10 34 -26', 5, dark(P.col, .15)), curl: P => P.l('M 0 0 C 14 2 20 -10 12 -14 C 4 -16 4 -2 18 -4 C 26 -6 28 -14 28 -18', 5, dark(P.col, .12)),
  tuft: P => P.l('M 0 0 C 22 4 30 -12 32 -26', 6, dark(P.col, .12)).p('M 24 -28 C 20 -42 30 -50 38 -54 C 38 -48 46 -44 44 -34 C 42 -24 28 -20 24 -28 Z', P.col2), wag: P => P.l('M 0 0 C 18 -2 26 -16 30 -34', 14, P.col), duck: P => P.p('M -8 6 C 12 6 26 -6 26 -22 C 14 -16 2 -16 -8 -10 Z', P.col),
  ring: P => { P.l('M 0 0 C 24 6 38 -14 34 -40', 22, P.col); P.l('M 14 4 L 20 -10', 7, '#4b4a66', 'butt'); P.l('M 26 -8 L 40 -16', 7, '#4b4a66', 'butt'); P.l('M 24 -28 L 46 -30', 7, '#4b4a66', 'butt'); return P; }
};

function part(kind, name, fit) {
  const sp = SPECIES[kind], id = 'cr/' + kind + '/' + name + (fit ? fit.id : ''), e = EARS[sp.ear];
  switch (name) {
    case 'head': return s => sprite(id, 220, 230, c => drawHead(c, sp), s);
    case 'ear': return s => sprite(id, e[4], e[5], c => { c.translate(-e[2], -e[3]); drawEar(pen(c), sp); }, s);
    case 'mane': return s => sprite(id, 190, 180, c => drawMane(c, sp), s);
    case 'body': return s => sprite(id, 124, 116, c => drawBody(c, sp, fit), s);
    case 'tail': return s => sprite(id, 130, 130, c => { const P = pen(c); P.col = sp.col; P.col2 = sp.mane || sp.spots || sp.stripes || dark(sp.col, .3); TAILS[sp.tail](P); }, s);
    case 'arm': return s => sprite(id, 60, 110, c => {
      const P = pen(c), k = sp.limb || sp.col;
      if (sp.wing) { P.p('M -9 -4 C 6 -10 15 8 13 27 C 12 43 2 47 -2 41 C -13 27 -16 6 -9 -4 Z', k); P.l('M 7 22 C 7 30 5 35 2 38', 2.2, dark(k, .16)).l('M 0 22 C 0 29 -1 32 -3 35', 2.2, dark(k, .16)); }
      else { P.r(-9.5, -5, 19, 45, 9.5, k); P.l('M -3.2 33 L -3.2 38.5', 2, dark(k, .2)).l('M 3.2 33 L 3.2 38.5', 2, dark(k, .2)); }
      if (fit && fit.sleeve) P.r(-12, -8, 24, 25, 10, fit.id.indexOf('shirt') === 0 ? light(fit.col, .1) : fit.col, { d: 3 });
    }, s);
    case 'fist': return s => sprite(id, 40, 40, c => { const P = pen(c), k = sp.limb || sp.col; P.e(0, 0, 11, 9.5, k, { d: 2.4 }); for (const x of [-4, 1.5]) P.l('M ' + x + ' -5 L ' + (x + .5) + ' 4', 2, dark(k, .18)); }, s);
    case 'leg': return s => sprite(id, 60, 70, c => {
      const P = pen(c), k = sp.feet || sp.limb || sp.col;
      if (sp.feet) P.l('M 0 -4 L 0 14', 7, dark(k, .1)).p('M -13 20 C -12 9 -4 9 3 10 C 12 10 19 14 19 20 C 14 25 11 21 8 23 C 4 26 0 22 -3 24 C -8 25 -12 24 -13 20 Z', k, { d: 2.2 });
      else { P.r(-11, -8, 22, 27, 10, k).e(2, 16, 14.5, 8.5, k); P.l('M 6 14 L 7.5 19', 2, dark(k, .2)).l('M 11 13 L 13 17', 2, dark(k, .2)); }
      if (fit && fit.pants) P.r(-13, -10, 26, 24, 7, fit.col, { d: 3 }).fr(-13, 8, 26, 5.5, 2.5, light(fit.col, .3));
    }, s);
    case 'sole': return s => sprite(id, 50, 50, c => { const P = pen(c), k = sp.feet || sp.limb || sp.col; P.e(0, 0, 14, 15, k); if (!sp.feet) { const q = sp.belly === sp.col ? '#ffb3cb' : light(k, .5); P.fe(0, 3, 7, 7, q); P.fe(-6.5, -6, 2.8, 3.2, q); P.fe(0, -8.4, 2.8, 3.2, q); P.fe(6.5, -6, 2.8, 3.2, q); } }, s);
    case 'beak': return s => sprite(id, 60, 40, c => { const P = pen(c); if (sp.bill) P.p('M -23 -4 C -14 -14 14 -14 23 -4 C 26 6 12 9 0 9 C -12 9 -26 6 -23 -4 Z', sp.bill); else P.p('M -14 -6 C -8 -13 8 -13 14 -6 C 10 6 4 11 0 11 C -4 11 -10 6 -14 -6 Z', sp.beak); P.fe(-5, -6, 5, 2.2, 'rgba(255,255,255,.6)', -.2); }, s);
    default: return null;
  }
}
const parts = {}, NONE = [];
const get = (kind, name, s, fit) => { const k = kind + name + (fit ? fit.id : ''); return (parts[k] || (parts[k] = part(kind, name, fit)))(s); };

// ---------------------------------------------------------------- where to look
// Everybody watches the child's finger. Without a finger the eyes wander about a little.
const chance = k => { const q = Math.sin(k * 12.9898) * 43758.5453; return q - Math.floor(q); };
export function gaze(c, t, seed) {
  if ((pointers.size || clock.t - finger.t < 1.4) && c.getTransform && c === ctx2d()) {
    const m = c.getTransform(), dx = finger.x - m.e / view.px - view.x, dy = finger.y - m.f / view.px - view.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 90) / d;
    return [m.a * m.d < 0 ? -dx * k : dx * k, dy * k];
  }
  const u = t / 2.3 + seed * 3.7, n = Math.floor(u), f = clamp((u - n) * 9, 0, 1), at = i => (chance(i + seed) < .45 ? [0, 0] : [chance(i * 1.7 + seed) * 1.6 - .8, chance(i * 2.9 + seed) * 1.2 - .6]), a = at(n - 1), b = at(n);
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
}
// How far the eyes are open just now (1 = open). Now and then somebody blinks twice.
export const blinking = (t, seed) => { const b = (t + seed * 1.7) % 3.9, q = b < .17 ? b : seed % 2 > 1 && b > .27 && b < .44 ? b - .27 : -1; return q < 0 ? 1 : Math.abs(q / .085 - 1); };
// One big shiny eye: dark on top, glowing in its own colour below, with two lights in it.
export const eyeBall = (iris, s, star) => sprite('eye' + iris + (star ? '*' : ''), 34, 40, q => {
  const p = ellPath(0, 0, 11.4, 14.4); q.fillStyle = vgrad(q, -14, 14, '#17122f', dark(iris, .74), dark(iris, .3), iris); q.fill(p); q.save(); q.clip(p);
  gleam(q, 0, 14, 15, light(iris, .5), .95); oval(q, 0, -.5, 5.6, 7.6, 'rgba(18,12,42,.92)'); q.lineWidth = 2.2; q.strokeStyle = 'rgba(18,12,42,.55)'; q.stroke(p); q.restore();
  if (star) { q.fillStyle = '#fff'; q.fill(starPath(0, -1, 9.5, 5, .5)); circ(q, 4, 8, 2, '#fff'); } else { oval(q, 3.7, -6, 4.2, 4.7, '#fff', .3); circ(q, -4.2, 5.6, 2.3, 'rgba(255,255,255,.92)'); }
}, s * 1.2);
export const blush = s => sprite('blush', 40, 28, q => { q.scale(1, .66); gleam(q, 0, 0, 19, '#ff4f7e', .8); }, s);

// ---------------------------------------------------------------- faces
export const MOODS = ['happy', 'joy', 'surprised', 'sad', 'sleepy', 'silly', 'angry', 'scared', 'yum'];
// moods: the ones above and 'star' (eyes full of stars, for the big moments)
function drawFace(c, kind, sp, o, sc, seed) {
  const m = o.mood || 'happy', t = o.t || 0, ex = sp.ex || 21, ey = sp.ey === undefined ? -5 : sp.ey, L = o.look || gaze(c, t, seed);
  const lx = L[0] * 3.2, ly = L[1] * 2.6, op = o.blink === undefined ? blinking(t, seed) : o.blink ? 0 : 1, wild = m === 'surprised' || m === 'scared';
  c.lineCap = 'round'; c.lineJoin = 'round';
  const pale = sp.pale && !sp.maneTop, line = pale ? '#fff' : INK, white = sp.patch || pale, big = (sp.big || 1) * (white ? .84 : 1), glad = m === 'joy' || m === 'yum' || m === 'star';
  if (!sp.patch && !pale) { const a = c.globalAlpha, b = blush(sc), bx = sp.ear === 'frog' ? 37 : ex + 15, by = sp.ear === 'frog' ? 3 : ey + 22; c.globalAlpha = a * (glad ? .95 : .7); put(c, b, -bx, by); put(c, b, bx, by); c.globalAlpha = a; }
  const arc = (x, y, r, up) => { c.beginPath(); if (up) c.arc(x, y + 5, r, Math.PI * 1.12, Math.PI * 1.88); else c.arc(x, y - 3, r, Math.PI * .13, Math.PI * .87); c.lineWidth = 4.6; c.strokeStyle = white ? '#fff' : INK; c.stroke(); if (!up && !white) { c.lineWidth = 3; c.beginPath(); for (const k of [-1, 1]) if (k * x > 0) { c.moveTo(x + k * r * .8, y + r * .2); c.lineTo(x + k * (r + 4), y + r * .35 + 2); } c.stroke(); } };
  const eye = x => {
    if (m === 'joy' || m === 'yum') return arc(x, ey, 10 * big, true);
    if (m === 'silly' && x > 0) return arc(x, ey, 10 * big, true);
    if (m === 'sleepy' || (!wild && op < .22)) return arc(x, ey + 2, 9.5 * big, false);
    if (wild) { circ(c, x, ey - 1, 16.5, '#fff'); c.lineWidth = 2.2; c.strokeStyle = 'rgba(43,37,80,.28)'; c.stroke(); const j = m === 'scared' ? Math.sin(t * 30) : 0; put(c, eyeBall(sp.iris, sc), x + lx + j, ey - 1 + ly, m === 'scared' ? .5 : .72); return; }
    if (white) { c.save(); c.translate(x, ey); c.scale(1, Math.max(.2, op)); oval(c, 0, 0, 13, 14.6, '#fff'); c.restore(); }
    const k = big * (m === 'star' ? 1.14 + Math.sin(t * 9 + x) * .05 : 1); put(c, eyeBall(sp.iris, sc, m === 'star'), x + lx, ey + ly, k, 0, k * op);
  };
  eye(-ex); eye(ex);
  if (sp.third) eye(0);
  // eyebrows say a lot
  const by = ey - 22 * Math.max(1, big * .94), up = wild ? -6 : glad ? -3 : 0, bl = 7.5;
  c.lineWidth = m === 'sad' || m === 'scared' || m === 'angry' ? 4.4 : 3.8; c.strokeStyle = pale ? 'rgba(255,255,255,.85)' : m === 'angry' ? INK : sp.brow || alpha(dark(sp.col, .62), .78); c.beginPath();
  for (const k of [-1, 1]) {
    if (sp.ear === 'frog' || sp.third) break; const x = k * (ex + 1);
    if (m === 'sad' || m === 'scared' || m === 'angry') { const q = m === 'angry' ? -4.5 : 4.5; c.moveTo(x + k * bl, by + 3 + q + up); c.lineTo(x - k * bl, by + 3 - q + up); }
    else { const r = m === 'silly' && k > 0 ? 4 : 0; c.moveTo(x - bl, by + 2 + up - r + (k < 0 ? 1.5 : 0)); c.quadraticCurveTo(x, by - 4.5 + up - r, x + bl, by + 2 + up - r + (k > 0 ? 1.5 : 0)); }
  }
  c.stroke();
  if (m === 'sad') { const f = (t * .8 + seed) % 1, a = c.globalAlpha; c.globalAlpha = a * (1 - f * .7); oval(c, -ex - 6, ey + 19 + f * 16, 4.4, 6.4, '#6cc4ff'); circ(c, -ex - 7, ey + 17 + f * 16, 1.5, '#fff'); c.globalAlpha = a; }
  // mouth
  const talk = o.talk || 0, open = m === 'joy' || m === 'star' || talk > .15;
  if (sp.beak || sp.bill) {
    const w = sp.bill ? 17 : 10, by2 = sp.bill ? 17 : 15;
    const gape = m === 'joy' || m === 'star' ? 11 : m === 'surprised' ? 13 : m === 'yum' ? 5 + Math.sin(t * 16) * 4 : talk * 13;
    if (gape > 1) { c.beginPath(); c.moveTo(-w, by2); c.quadraticCurveTo(0, by2 + gape * 2.2, w, by2); c.closePath(); c.fillStyle = dark(sp.beak || sp.bill, .25); c.fill(); if (gape > 6) { c.save(); c.clip(); oval(c, 0, by2 + gape * 1.05, w * .5, gape * .42, '#ff7f9f'); c.restore(); } }
    put(c, get(kind, 'beak', sc), 0, sp.bill ? 14 : 14);
    if (m === 'sad') { c.beginPath(); c.arc(0, by2 + 17, 6, Math.PI * 1.2, Math.PI * 1.8); c.lineWidth = 3; c.strokeStyle = line; c.stroke(); }
    return;
  }
  const mx = sp.trunk ? -19 : 0, my = sp.snout ? (sp.wideSnout ? 30 : 34) : sp.trunk ? 29 : sp.wide ? 15 : sp.third ? 20 : sp.mask ? 20 : sp.bigNose ? 31 : 23;
  const mw = sp.wide ? 23 : sp.wideSnout ? 14 : sp.trunk ? 8 : 11;
  c.save(); c.translate(mx, my);
  if (open) {
    const h = talk > .15 && !glad ? 5 + talk * 11 : 16;
    c.beginPath(); c.moveTo(-mw, 0); c.quadraticCurveTo(0, 3, mw, 0); c.quadraticCurveTo(mw * .9, h, 0, h); c.quadraticCurveTo(-mw * .9, h, -mw, 0); c.closePath();
    c.fillStyle = '#8a2c4b'; c.fill(); c.save(); c.clip(); oval(c, 0, h + 1, mw * .72, h * .52, '#ff7f9f'); if (h > 9) rr(c, sp.teeth ? -5 : -mw * .7, -2, sp.teeth ? 10 : mw * 1.4, sp.teeth ? 8 : 5.4, 2.4, '#fff'); c.restore();
  } else if (m === 'surprised') { oval(c, 0, 6, 6, 7.6, '#8a2c4b'); oval(c, 0, 10, 4, 3, '#ff7f9f'); }
  else if (m === 'sleepy') oval(c, 0, 4, 4 + Math.sin(t * 1.6), 4.5 + Math.sin(t * 1.6) * 1.4, '#8a2c4b');
  else if (m === 'yum') { const q = Math.sin(t * 15) * 3; oval(c, 0, 4, 8, 3.6 + q * .6, '#8a2c4b'); }
  else {
    if (sp.teeth && m === 'happy') { rr(c, -5, 1, 10, 8, 2.6, '#fff'); c.lineWidth = 1.2; c.strokeStyle = 'rgba(43,37,80,.35)'; c.beginPath(); c.moveTo(0, 2); c.lineTo(0, 8); c.stroke(); }
    c.lineWidth = 3.6; c.strokeStyle = line; c.beginPath();
    if (m === 'sad') c.arc(0, 11, 8, Math.PI * 1.2, Math.PI * 1.8);
    else if (m === 'angry') { c.moveTo(-8, 6); c.lineTo(8, 6); }
    else if (m === 'scared') { c.moveTo(-10, 5); c.quadraticCurveTo(-6, 0, -3, 5); c.quadraticCurveTo(0, 9, 3, 5); c.quadraticCurveTo(6, 0, 10, 5); }
    else if (sp.wide) c.arc(0, -11, 24, Math.PI * .2, Math.PI * .8);
    else if (sp.muz || sp.ear === 'fox') { c.moveTo(-mw, -1); c.quadraticCurveTo(-mw * .5, 7, 0, 0); c.quadraticCurveTo(mw * .5, 7, mw, -1); c.moveTo(0, 0); c.lineTo(0, -5); }
    else c.arc(0, -5, 10, Math.PI * .16, Math.PI * .84);
    c.stroke();
    if (m === 'silly') { c.beginPath(); c.moveTo(-6, 5); c.quadraticCurveTo(-7, 17, 0, 17); c.quadraticCurveTo(7, 17, 6, 5); c.closePath(); c.fillStyle = '#ff7f9f'; c.fill(); }
  }
  c.restore();
}

// Where hats and glasses sit: [size, x, y] measured from the centre of the head.
export const WEAR = {
  crown: [70, 0, -62], partyhat: [82, 0, -76], chefhat: [90, 0, -76], piratehat: [118, 0, -60], wizardhat: [120, 0, -78], beanie: [104, 0, -46], cap: [106, 6, -46],
  sunhat: [138, 0, -48], bow: [58, 28, -44], flower: [50, 30, -42], helmet: [150, 0, 0], sunglasses: [98, 0, -4], glasses: [92, 0, -4], tophat: [96, 0, -74], raincap: [108, 0, -46],
  gradcap: [124, 0, -50], goggles: [112, 0, -34], captain: [122, 0, -52], hardhat: [122, 0, -47], garland: [122, 0, -38], roundglasses: [106, 0, -4]
};
// Ears, mane, head, face and whatever is worn on it. (0, 0) is the middle of the head.
function wholeHead(c, kind, sp, o, s, seed) {
  const t = o.t || 0, m = o.mood || 'happy', e = EARS[sp.ear], glad = m === 'joy' || m === 'star' || o.pose === 'dance' || o.pose === 'cheer';
  if (sp.mane) put(c, get(kind, 'mane', s), 0, 0, 1 + Math.sin(t * 2.2 + seed) * .012, Math.sin(t * 1.3 + seed) * .03);
  if (e) {
    const f = (t * .21 + seed) % 1, tw = f < .045 ? Math.sin(f * 280) * .16 : 0, down = e[3] < -30 && (m === 'sad' || m === 'scared') ? -.3 : 0;
    for (const k of [1, -1]) { c.save(); c.scale(k, 1); c.translate(e[0], e[1]); const a = Math.sin(t * (glad ? 8 : 2.3) + seed + (k < 0 ? .5 : 0)) * e[6] * (glad ? 1.5 : 1) + (e[6] ? down + (k > 0 ? tw : 0) : 0); if (a) c.rotate(a); put(c, get(kind, 'ear', s), e[2] - e[0], e[3] - e[1]); c.restore(); }
  }
  put(c, get(kind, 'head', s), 0, 0);
  drawFace(c, kind, sp, o, s, seed);
  if (o.glasses) { const g = WEAR[o.glasses]; prop(c, o.glasses, g[1], g[2], g[0], 0, s); }
  if (o.hat) { const h = WEAR[o.hat] || [80, 0, -66]; prop(c, o.hat, h[1], h[2], h[0], 0, s); if (o.hat === 'gradcap') { c.save(); c.translate(0, -66); c.rotate(Math.sin(t * 2.6 + seed) * .1); c.strokeStyle = '#ffcf33'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(34, 2, 44, 14); c.lineTo(45, 30); c.stroke(); rr(c, 40, 28, 10, 17, 4, '#ffb52e'); c.restore(); } }
}
export function head(c, kind, x, y, s, o) {
  o = o || {};
  const sp = SPECIES[kind];
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip || 1) * s, s);
  wholeHead(c, kind, sp, o, s, o.seed || kind.length * 1.37 + kind.charCodeAt(1) * .031);
  c.restore();
}

// Whole animal. Options: t, mood, look:[x,y], flip, rot, sq (squash), pose, armL/armR (radians), talk, hat, glasses, scarf, noShadow, fit ('' = no clothes, or 'vest#46a6f5'), gear (list of presents, see gear.js)
export function critter(c, kind, x, y, s, o) {
  o = o || {};
  const sp = SPECIES[kind], t = o.t || 0, pose = o.pose || 'stand', sq = o.sq || 0, fn = o.fit === undefined ? (o.scarf ? '' : sp.fit) : o.fit, gear = o.gear || NONE, has = k => gear.indexOf(k) >= 0, fit = fn ? fitOf(has('rainbow') && fn.indexOf('cloak') === 0 ? 'cloak#rainbow' : fn) : null;
  const seed = o.seed || kind.charCodeAt(0) * .37, br = Math.sin(t * 2.2 + seed) * .012;
  let aL = .38, aR = .38, legL = 0, legR = 0, lift = 0, tiltH = Math.sin(t * 1.1 + seed) * .025, headY = Math.sin(t * 2.2 + seed - .7) * .9;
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
  const quick = pose === 'stand' ? 1 : 1.7;
  if (has('wings')) wings(c, 0, -62, .92, t, pose !== 'stand');
  if (has('jet')) jet(c, 0, -74, 1.14, t, lift > 1 || pose !== 'stand' ? .9 : .35);
  if (!sit && (has('rainbow') || has('cape') || (fit && fit.cape))) cape(c, has('rainbow') ? 'rainbow' : has('cape') ? '#ff4d5e' : fit.col, t * quick, seed, fit && fit.gold ? '#ffcf33' : '');
  const hold = gear.length && !o.noTool ? gear.find(isTool) : ''; if (hold && aR < .7 && pose !== 'walk') aR = .95 + Math.sin(t * 2.2 + seed) * .05;
  if (sp.tail) { c.save(); c.translate(sp.tail === 'puff' ? 34 : 28, sp.tail === 'puff' ? -24 : -20); c.rotate(Math.sin(t * (o.mood === 'joy' || sp.tail === 'wag' ? 10 : 3) + seed) * (sp.tail === 'fox' || sp.tail === 'wag' ? .2 : .13)); put(c, get(kind, 'tail', s), 0, 0); c.restore(); }
  if (!sit) for (const k of [-1, 1]) { c.save(); c.translate(k * 17, -19); c.rotate(k < 0 ? legL : legR); c.scale(k, 1); put(c, get(kind, 'leg', s, fit && fit.pants ? fit : null), 0, 0); c.restore(); }
  put(c, get(kind, 'body', s, fit), 0, -47);
  if (sit) for (const k of [-1, 1]) { c.save(); c.translate(k * 25, -11); c.rotate(k * .25); put(c, get(kind, 'sole', s), 0, 0); c.restore(); }
  for (const k of [-1, 1]) { c.save(); c.translate(k * 31, -68); c.scale(k, 1); c.rotate(-(k < 0 ? aL : aR)); if (k > 0 && hold) c.scale(.96, .96); put(c, get(kind, 'arm', s, fit && fit.sleeve ? fit : null), 0, 0); c.restore(); }
  if (has('cape') && !(fit && fit.cape)) for (const k of [-1, 1]) circ(c, k * 25, -74, 6, '#ffcf33');
  if (o.scarf && has('scarf')) { c.save(); c.translate(0, -74); rainbowScarf(c, s, t * quick); c.restore(); } else if (o.scarf) scarf(c, o.scarf, t, seed, s, pose === 'stand' || pose === 'sit' ? 0 : 1);
  c.save(); c.translate(0, -120 + headY); c.rotate(tiltH + (o.headRot || 0));
  wholeHead(c, kind, sp, o, s, seed);
  if (has('garland')) prop(c, 'garland', 0, -38, 122, 0, s);
  if (has('crown')) { const h = o.hat, q = h === 'gradcap' ? [0, -92, 50] : h === 'captain' ? [0, -90, 48] : h === 'hardhat' ? [0, -92, 56] : h === 'goggles' ? [0, -70, 62] : [0, -62, 72]; crown(c, q[0], q[1], q[2], t + seed); }
  c.restore();
  if (hold) { // the hand is 36 away from the shoulder; the tool always points up and a little outwards
    c.save(); c.translate(32 + Math.sin(aR) * 38, -68 + Math.cos(aR) * 38); c.rotate(.22 + (aR > 1.4 ? (aR - 2) * .9 : Math.sin(t * 2.2 + seed) * .04)); c.translate(0, 6); tool(c, hold, t, s); put(c, get(kind, 'fist', s, fit && fit.sleeve ? fit : null), 0, 0); c.restore();
  }
  c.restore();
}
// A knitted scarf with one long end that flutters.
function scarf(c, k, t, seed, s, wild) {
  const a = Math.sin(t * (wild ? 8 : 2.7) + seed) * (wild ? .34 : .13);
  c.save(); c.translate(16, -72); c.rotate(-.24 + a); put(c, sprite('scarfend' + k, 46, 74, q => { const P = pen(q); q.translate(0, -24); P.p('M -10 -4 L 10 -4 C 14 14 15 30 13 44 L -11 44 C -8 28 -8 12 -10 -4 Z', k, { d: 3 }); P.l('M -8 14 L 11 14', 5, light(k, .62), 'butt').l('M -8 28 L 12.5 28', 5, light(k, .62), 'butt'); for (let i = 0; i < 5; i++) P.l('M ' + (-9 + i * 5.2) + ' 44 L ' + (-9.5 + i * 5.4) + ' 51', 3, light(k, .3)); }, s), 0, 24); c.restore();
  put(c, sprite('scarf' + k, 100, 50, q => { const P = pen(q); P.r(-40, -12, 80, 23, 11, k, { d: 4 }); q.save(); q.clip(rrPath(-40, -12, 80, 23, 11)); for (const x of [-26, -8, 26]) P.l('M ' + x + ' -14 Q ' + (x + 4) + ' 0 ' + x + ' 14', 5, light(k, .62), 'butt'); q.restore(); P.r(8, -11, 17, 21, 7, light(k, .1), { d: 2.6 }); }, s), 0, -74);
}
// Snoring Zs for sleepers.
export function zzz(c, x, y, t, s) {
  c.save(); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) { const u = (t * .45 + i / 3) % 1, k = (s || 1) * (8 + u * 12); c.globalAlpha = Math.sin(u * Math.PI); c.lineWidth = k * .28; const px = x + u * 34 * (s || 1) + Math.sin(u * 6) * 5, py = y - u * 58 * (s || 1); c.beginPath(); c.moveTo(px - k / 2, py - k / 2); c.lineTo(px + k / 2, py - k / 2); c.lineTo(px - k / 2, py + k / 2); c.lineTo(px + k / 2, py + k / 2); c.stroke(); }
  c.restore();
}
