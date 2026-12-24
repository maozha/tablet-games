// Riddle Railway - patterns, memory, riddles and clever pictures, one station at a time.
import { TAU, INK, clamp, lerp, rnd, irnd, pick, shuffle, clay, pen, sprite, put, shade, glow, circ, oval, light, dark, text, rr, rrPath, alpha, svg, miniFace, starPath, ellPath, vgrad } from '../core/draw.js';
import { W, view, clock, tween, wait, go } from '../core/engine.js';
import { ui, fx, icon } from '../core/ui.js';
import { critter, head, gaze, blinking, eyeBall, blush } from '../core/critters.js';
import { prop } from '../core/props.js';
import { pic, shadowPic } from '../core/pics.js';
import { sfx, say, cry, music, mouth, speaking } from '../core/audio.js';
import { sky, clouds, stars, backdrop, hill, tree, sunFace, moonFace, board, bloom } from '../core/scenery.js';
import { levelMap, markDone } from '../core/levels.js';
import { gearOf, flags, goldWheel, crown } from '../core/gear.js';

export const ID = 'train';
const HOLE = 'M 786 334 L 786 224 C 786 148 898 148 898 224 L 898 334 Z'; // the mouth of the tunnel
const REG = [
  { say: 'All aboard! Welcome to the sunny meadow.', sky: ['#6fd0ff', '#c4f0ff', '#f2fdf0'], hills: ['#a9e2a0', '#8ad884', '#6cc968'], col: '#4eb85c' },
  { say: 'All aboard! Welcome to the hot desert.', sky: ['#ff9f5e', '#ffd08a', '#fff0cc'], hills: ['#f3b780', '#eda661', '#f5c67c'], col: '#e5823c' },
  { say: 'All aboard! Welcome to the snowy hills.', sky: ['#7fb8f2', '#c3e2fb', '#f3faff'], hills: ['#cfe6f8', '#e3f3fe', '#ffffff'], col: '#4f95dd' },
  { say: 'All aboard! Welcome to the starry night.', sky: ['#1d1a56', '#4a3796', '#a868c8'], hills: ['#4a4199', '#3f3887', '#342e74'], col: '#7a5be0' }
];
const ST = ['pattern0 shadow0 riddle0', 'memory0 odd0 pattern0', 'missing0 riddle0 shadow0', 'simon0 pattern1 odd0', 'tunnel0 memory0 riddle0', 'analogy0 shadow1 matrix0',
  'pattern1 riddle1 missing1', 'odd1 memory1 weigh0', 'simon1 analogy0 pattern1', 'matrix1 riddle1 tunnel1', 'grid0 shadow1 odd1', 'weigh1 memory1 analogy1',
  'pattern2 riddle1 missing2', 'grid1 analogy1 simon1', 'matrix2 odd1 memory2', 'tunnel2 weigh1 pattern2', 'shadow2 riddle1 grid1', 'missing2 analogy1 matrix2',
  'pattern3 memory2 weigh2', 'grid2 riddle1 simon2', 'matrix3 tunnel2 odd1', 'analogy1 missing3 pattern3', 'weigh2 grid3 riddle1', 'simon3 matrix3 memory3'].map(s => s.split(' ').map(k => [k.slice(0, -1), +k.slice(-1)]));
const GUESTS = [['bunny', 'bear', 'duck'], ['cow', 'pig', 'sheep'], ['frog', 'mouse', 'dog'], ['cat', 'chick', 'owl'], ['fox', 'raccoon', 'bear'], ['bunny', 'pig', 'cat'], ['lion', 'zebra', 'giraffe'], ['elephant', 'monkey', 'tiger'], ['mouse', 'lion', 'koala'], ['giraffe', 'duck', 'zebra'], ['monkey', 'frog', 'elephant'], ['tiger', 'sheep', 'fox'], ['penguin', 'panda', 'owl'], ['fox', 'penguin', 'bear'], ['bunny', 'raccoon', 'penguin'], ['dog', 'sheep', 'panda'], ['koala', 'cat', 'penguin'], ['bear', 'owl', 'mouse'], ['alien', 'owl', 'cat'], ['raccoon', 'alien', 'koala'], ['fox', 'mouse', 'alien'], ['panda', 'owl', 'bunny'], ['alien', 'tiger', 'frog'], ['alien', 'bear', 'penguin']];

// ---------------------------------------------------------------- what the narrator says
const NOPE = ['Hmm, look again!', 'Not that one. Try another!', 'Good try! Have another look.'];
const YEP = ['Yes!', 'You got it!', 'Clever thinking!', 'That is right!', 'Super!', 'Well done!'];
const Q = {
  pattern: ['What comes next?', 'Look at the pattern. Which one is missing?'], shadow: ['Whose shadow is this?', 'Which shadow fits the picture?'], memory: ['Find the pairs! Turn over two cards.'],
  missing: ['Look carefully! Remember everything.', 'Something is gone! What is missing?'], odd: ['One of these does not belong. Which one?'], simon: ['Listen to the animals. Then copy their song!', 'Your turn!', 'Listen again.', 'Now a longer song!'],
  tunnel: ['Watch who goes into the tunnel!', 'Who went in first? Tap them in the same order.'], analogy: [], matrix: ['Look at the rows. Which one goes in the empty box?'], weigh: ['Which box is the heaviest?', 'Which box is the lightest?'],
  grid: ['Every row and every line needs all the fruits. What goes in the shiny box?']
};
const RIDDLES = [
  ['I am yellow and long. Monkeys love to eat me. What am I?', 'banana', 'corn lemon chick', 0], ['I say moo, and I give you milk. What am I?', 'cow', 'pig sheep dog', 0],
  ['I am orange and crunchy. Bunnies love me. What am I?', 'carrot', 'orange pear broccoli', 0], ['I am round and I bounce up and down. What am I?', 'ball', 'book egg drum', 0],
  ['I have a very long neck, and I eat leaves from tall trees. What am I?', 'giraffe', 'zebra lion elephant', 0], ['I am green. I hop, and I say ribbit. What am I?', 'frog', 'bunny duck mouse', 0],
  ['I buzz from flower to flower, and I make honey. What am I?', 'bee', 'ladybug spider bird', 0], ['I am cold and white, with a carrot for a nose. What am I?', 'snowman', 'igloo penguin icecream', 0],
  ['I have a big mane and a loud roar. What am I?', 'lion', 'tiger bear cat', 0], ['Hold my string tight, or I will fly away! What am I?', 'balloon', 'ball bell kite', 0],
  ['Pull my ears over your feet and jump in the puddles. What am I?', 'boots', 'mittens sock cap', 0], ['I live in the sea, and I have eight arms. What am I?', 'octopus', 'fish crab whale', 0],
  ['I have hands, but I cannot clap. I tell you the time. What am I?', 'clock', 'bell phone mittens', 1], ['I carry my house on my back, and I am very slow. What am I?', 'turtle', 'bird mouse fish', 1],
  ['The more you lick me, the smaller I get. What am I?', 'lollipop', 'apple candle cookie', 1], ['I open up when it rains, and I keep you dry. What am I?', 'umbrella', 'tent cup flower', 1],
  ['I open doors, but I have no hands. What am I?', 'key', 'scissors bell spoon', 1], ['I was a caterpillar. Now I can fly! What am I?', 'butterfly', 'bee bird plane', 1],
  ['I come after the rain, and I have many colours. What am I?', 'rainbow', 'sun cloud kite', 1], ['I have pages, but I am not a tree with leaves. I tell you stories. What am I?', 'book', 'tree gift camera', 1],
  ['I shine at night. Sometimes I am round, and sometimes I am thin. What am I?', 'moon', 'sun lamp star', 1], ['I have four legs, but I cannot walk. You can sit on me. What am I?', 'chair', 'dog bed box', 1],
  ['I sleep all day, upside down. At night I fly. What am I?', 'bat', 'owl butterfly plane', 1], ['Blow me out on your birthday, and make a wish! What am I?', 'candle', 'balloon lamp fire', 1],
  ['I fall from the sky, but I never get hurt. I melt in your warm hand. What am I?', 'snowflake', 'feather leaf star', 1], ['I spin a web, and I have eight legs. What am I?', 'spider', 'ant bee crab', 1],
  ['I am yellow and full of holes. Mice love me! What am I?', 'cheese', 'banana bread sun', 1], ['I am a house made of snow. What am I?', 'igloo', 'tent cave house', 1],
  ['I swim under the water with people inside me, but I am not a whale. What am I?', 'submarine', 'boat fish car', 1], ['I am red with black dots, and I am a tiny, lucky bug. What am I?', 'ladybug', 'strawberry butterfly ant', 1],
  ['I have a trunk, but I am not a car. I have big ears, too. What am I?', 'elephant', 'mouse tree bag', 1], ['Ten, nine, eight... I fly to the moon! What am I?', 'rocket', 'plane ufo star', 1]
].map(([q, a, no, d]) => ({ q, a, no: no.split(' '), d }));
const ODD = [
  ['apple banana grapes', 'car', 'You cannot eat a car!', 0], ['cow pig sheep', 'penguin', 'The penguin does not live on a farm.', 0], ['car bus truck', 'boat', 'The boat goes on the water.', 0], ['drum guitar trumpet', 'spoon', 'The spoon does not make music.', 0],
  ['octopus crab whale', 'monkey', 'The monkey does not live in the sea.', 0], ['cupcake donut cookie', 'broccoli', 'Broccoli is not a sweet treat.', 0], ['bed chair lamp', 'tree', 'The tree is not in the house.', 0], ['sock boots shoe', 'cap', 'The cap goes on your head.', 0],
  ['bee butterfly bird', 'fish', 'The fish cannot fly.', 1], ['icecream snowflake snowman', 'fire', 'Fire is hot. The others are cold.', 1], ['apple strawberry tomato', 'banana', 'The banana is not red.', 1], ['sun candle lamp', 'umbrella', 'The umbrella does not give light.', 1],
  ['scarf mittens beanie', 'sunglasses', 'You wear sunglasses when it is warm.', 1], ['ball orange coin', 'book', 'The book is not round.', 1], ['milk juice mug', 'bread', 'You cannot drink bread.', 1], ['turtle snail crab', 'mouse', 'The mouse has no shell.', 1],
  ['plane rocket balloon', 'train', 'The train stays on the ground.', 1], ['spoon fork pan', 'toothbrush', 'You do not cook with a toothbrush.', 1], ['duck owl penguin', 'cat', 'The cat is not a bird.', 1], ['moon star owl', 'rainbow', 'You see those at night, but not a rainbow.', 1]
].map(([s, a, why, d]) => ({ s: s.split(' '), a, why, d }));
const ANA = [
  ['bird', 'nest', 'bee', 'hive', 'cave tent flower', 'A bird lives in a nest. A bee lives in...', 0], ['bunny', 'carrot', 'monkey', 'banana', 'cheese bone fish', 'A bunny likes carrots. A monkey likes...', 0], ['mouse', 'cheese', 'bear', 'honey', 'corn milk carrot', 'A mouse likes cheese. A bear likes...', 0],
  ['caterpillar', 'butterfly', 'egg', 'chick', 'friedegg nest fish', 'A caterpillar turns into a butterfly. An egg turns into...', 0], ['cow', 'milk', 'hen', 'egg', 'cheese feather honey', 'A cow gives us milk. A hen gives us...', 0], ['raincloud', 'umbrella', 'sun', 'sunglasses', 'scarf boots mittens', 'In the rain we use an umbrella. In the sun we use...', 0],
  ['seed', 'flower', 'acorn', 'tree', 'nut mushroom leaf', 'A seed grows into a flower. An acorn grows into...', 1], ['spider', 'web', 'dog', 'doghouse', 'nest igloo cave', 'A spider lives in a web. A dog lives in...', 1], ['egg', 'friedegg', 'corn', 'popcorn', 'soup carrot bread', 'Cook an egg, and you get a fried egg. Cook corn, and you get...', 1],
  ['dough', 'bread', 'strawberry', 'jam', 'pizza cheese juice', 'We turn dough into bread. We turn strawberries into...', 1], ['sun', 'sunflower', 'snowcloud', 'snowman', 'cactus rainbow leaf', 'Sunshine helps a flower grow. Snow helps us make...', 1], ['key', 'lock', 'toothbrush', 'tooth', 'soap brush cup', 'A key is for a lock. A toothbrush is for...', 1],
  ['feather', 'bird', 'shell', 'snail', 'fish cat butterfly', 'A feather comes from a bird. A shell comes from...', 1], ['paint', 'brush', 'soup', 'spoon', 'fork pencil cup', 'We use paint with a brush. We eat soup with...', 1]
].map(([a, b, x, y, no, q, d]) => ({ a, b, x, y, no: no.split(' '), q, d }));
export function lines() { return [].concat(NOPE, YEP, ...Object.keys(Q).map(k => Q[k]), RIDDLES.map(r => r.q), ODD.map(o => o.why), ANA.map(a => a.q), REG.map(r => r.say), ['Riddle Railway! Pick a station.', 'Toot toot! Everybody is on the train!', 'Choo choo! What great thinking!', 'You solved every puzzle here!', 'You reached the last station! You are a puzzle champion!']); }

// ---------------------------------------------------------------- shapes for patterns and boxes
const SHC = ['#ff5d73', '#ffc42e', '#46a6f5', '#4ecb71', '#a77bf3', '#ff9b38'];
const SHP = ['circle', 'square', 'triangle', 'star', 'heart', 'hexagon'];
function shape(c, kind, col, x, y, size, n) {
  const s = sprite('shp' + kind + col, 112, 112, q => { const P = pen(q); if (kind === 'circle') P.e(0, 0, 44, 44, col); else if (kind === 'square') P.r(-40, -40, 80, 80, 15, col); else if (kind === 'triangle') P.p('M 0 -44 C 5 -44 8 -41 10 -37 L 47 28 C 51 36 47 42 39 42 L -39 42 C -47 42 -51 36 -47 28 L -10 -37 C -8 -41 -5 -44 0 -44 Z', col); else if (kind === 'star') P.s(0, 3, 50, col, { inner: .52 }); else if (kind === 'heart') P.p('M 0 44 C -62 4 -48 -40 -21 -40 C -8 -40 0 -30 0 -23 C 0 -30 8 -40 21 -40 C 48 -40 62 4 0 44 Z', col); else P.p('M -22 -40 L 22 -40 L 46 0 L 22 40 L -22 40 L -46 0 Z', col); }, size / 100);
  if (!n || n === 1) { put(c, s, x, y, size / 100); return; }
  const k = size / 100 * (n > 2 ? .46 : .5), P = n === 2 ? [[-.24, 0], [.24, 0]] : n === 3 ? [[0, -.22], [-.24, .2], [.24, .2]] : [[-.23, -.23], [.23, -.23], [-.23, .23], [.23, .23]]; for (const [a, b] of P) put(c, s, x + a * size, y + b * size, k);
}
const many = (c, name, n, x, y, size) => { const G = [[], [[0, 0]], [[-1, 0], [1, 0]], [[0, -1], [-1, .8], [1, .8]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1.2, -1.2], [1.2, -1.2], [0, 0], [-1.2, 1.2], [1.2, 1.2]], [[-1.1, -1.3], [1.1, -1.3], [-1.1, 0], [1.1, 0], [-1.1, 1.3], [1.1, 1.3]]][n]; const k = n < 2 ? .7 : n < 5 ? .44 : .34; for (const [a, b] of G) pic(c, name, x + a * size * k * .52, y + b * size * k * .52, size * k); };

// ---------------------------------------------------------------- answer cards
function cardBox(c, size, col) { put(c, sprite('tcard' + size + (col || ''), size + 30, size + 36, q => { shade(q, 0, size / 2 + 4, size * .5, 10, .3); rr(q, -size / 2, -size / 2 + 6, size, size, size * .2, dark(col || '#e6efff', .2)); clay(q, rrPath(-size / 2, -size / 2, size, size, size * .2), col || '#e6efff', [-size / 2, -size / 2, size, size], { d: 3, k: .5 }); }, 1), 0, 0); }
function deck(list, y, size, gap, done, o) {
  o = o || {}; const n = list.length, x0 = o.x || W / 2, cs = list.map((q, i) => Object.assign({ x: x0 + (i - (n - 1) / 2) * (size + gap), y, sc: 0, sh: 0, off: 0, good: 0 }, q)); let over = false, miss = 0;
  cs.forEach((q, i) => tween(q, { sc: 1 }, .4, 'back', .15 + i * .08));
  return {
    cs, draw(c) { for (const q of cs) { c.save(); c.globalAlpha = q.off ? .3 : 1; c.translate(q.x + Math.sin(q.sh * 20) * q.sh * 14, q.y); c.scale(q.sc, q.sc); cardBox(c, size, q.good ? '#c9f7c0' : q.hint ? '#fff2a8' : ''); q.draw(c, size * .82); c.restore(); } },
    tap(p) {
      if (over) return false; const q = cs.find(k => !k.off && Math.abs(p.x - k.x) < size / 2 + gap / 2 && Math.abs(p.y - k.y) < size / 2 + 12); if (!q) return false;
      if (q.ok) { over = true; q.good = 1; sfx.good(); fx.stars(q.x, q.y, 10); tween(q, { sc: 1.18 }, .16).then(() => tween(q, { sc: 1 }, .4, 'elastic')); done(); }
      else { miss++; sfx.no(); q.sh = 1; tween(q, { sh: 0 }, .5, 'lin'); if (miss > 1) q.off = 1; if (miss > 2) cs.forEach(k => { if (k.ok) k.hint = 1; }); if (o.nope) o.nope(q); else say(NOPE[miss % 3]); }
      return true;
    },
    step() { const q = cs.find(k => k.ok); return over ? null : [q.x, q.y]; }
  };
}
const three = (a, no, n) => shuffle([a].concat(shuffle(no).slice(0, (n || 3) - 1)));

// ---------------------------------------------------------------- the puzzles. Each returns { say, draw, tap, step } and calls done() once solved.
const PUZ = {
  pattern(d, done) {
    const sets = [['apple', 'banana', 'orange', 'strawberry', 'grapes', 'pear'], ['star', 'heart', 'flower', 'leaf', 'balloon'], ['cat', 'bear', 'frog', 'pig', 'chick', 'penguin'], ['car', 'bus', 'plane', 'boat', 'rocket'], ['cupcake', 'donut', 'icecream', 'lollipop', 'cookie']];
    let items, ans, at, opts; const set = shuffle(pick(sets));
    const kind = d < 3 ? 'plain' : pick(['grow', 'turn', 'size']);
    if (kind === 'plain') {
      const p = pick([['AB'], ['ABC', 'AAB', 'ABB'], ['AABB', 'ABCD', 'ABAC']][d]), n = p.length > 3 ? 8 : p.length === 3 ? 6 : 6; at = d > 1 ? irnd(3, n - 2) : n - 1;
      items = Array.from({ length: n }, (_, i) => { const w = set['ABCD'.indexOf(p[i % p.length])]; return { k: w, draw: (c, s) => pic(c, w, 0, 0, s) }; }); ans = items[at];
      opts = three(ans.k, set.filter(w => w !== ans.k), d > 1 ? 4 : 3).map(w => ({ ok: w === ans.k, draw: (c, s) => pic(c, w, 0, 0, s) }));
    } else if (kind === 'grow') { const w = set[0], up = Math.random() < .6; items = [1, 2, 3, 4, 5].map(i => { const v = up ? i : 6 - i; return { k: v, draw: (c, s) => many(c, w, v, 0, 0, s) }; }); at = 4; ans = items[4]; opts = three(ans.k, [2, 3, 4, 6].filter(v => v !== ans.k), 4).map(v => ({ ok: v === ans.k, draw: (c, s) => many(c, w, v, 0, 0, s) })); }
    else if (kind === 'turn') { const w = pick(['fish', 'rocket', 'key', 'car']), dir = pick([1, -1]); items = [0, 1, 2, 3, 4, 5].map(i => ({ k: ((i * dir) % 4 + 4) % 4, draw: (c, s) => prop(c, w, 0, 0, s * .9, i * dir * Math.PI / 2) })); at = 5; ans = items[5]; opts = shuffle([0, 1, 2, 3]).map(v => ({ ok: v === ans.k, draw: (c, s) => prop(c, w, 0, 0, s * .9, v * Math.PI / 2) })); }
    else { const w = set[0], z = [.42, .68, .98]; items = [0, 1, 2, 0, 1, 2].map(i => ({ k: i, draw: (c, s) => pic(c, w, 0, 0, s * z[i]) })); at = irnd(3, 5); ans = items[at]; opts = shuffle([0, 1, 2]).map(v => ({ ok: v === ans.k, draw: (c, s) => pic(c, w, 0, 0, s * z[v]) })); }
    const n = items.length, gap = Math.min(128, 830 / n), size = gap - 14; let filled = 0; const pop = { s: 0 };
    const dk = deck(opts, 452, 118, 26, () => { filled = 1; tween(pop, { s: 1 }, .5, 'elastic'); done(); });
    const px = i => W / 2 + (i - (n - 1) / 2) * gap;
    return {
      say: d > 1 && kind === 'plain' || kind === 'size' ? Q.pattern[1] : Q.pattern[0],
      draw(c, t) {
        c.strokeStyle = '#b89b7a'; c.lineWidth = 7; c.beginPath(); c.moveTo(px(0) - gap * .6, 318); c.lineTo(px(n - 1) + gap * .6, 318); c.stroke();
        items.forEach((q, i) => {
          const x = px(i), y = 232 + Math.sin(t * 3 + i * .8) * 3, col = SHC[(i % 2) * 2];
          put(c, sprite('ptub' + Math.round(size) + col, size + 20, 80, z => { const P = pen(z); P.fr(-size / 2 - 7, 4, size + 14, 8, 4, '#5a5f8a').r(-size / 2, -30, size, 40, 12, col); for (const k of [-1, 1]) P.e(k * size * .28, 16, 13, 13, '#4a5080').fe(k * size * .28, 16, 5, 5, '#ffd23b'); }, 1), x, 296);
          if (i === at && !filled) { const k = .5 + .5 * Math.sin(t * 5); glow(c, x, y - 4, size * .8, '#ffe45c', .5 + k * .4); c.setLineDash([9, 9]); c.lineWidth = 5; c.strokeStyle = '#ffab1f'; c.stroke(rrPath(x - size / 2 + 4, y - size / 2 - 2, size - 8, size - 8, 20)); c.setLineDash([]); text(c, '?', x, y - 4, size * .5, { col: '#ff8f1f' }); }
          else { c.save(); c.translate(x, y - 4); const s = i === at ? pop.s : 1; c.scale(s, s); q.draw(c, size * .92); c.restore(); }
        });
        dk.draw(c);
      }, tap: dk.tap, step: dk.step
    };
  },
  shadow(d, done) {
    const G = [['cat', 'elephant', 'giraffe', 'duck', 'bunny'], ['car', 'plane', 'rocket', 'boat', 'train'], ['apple', 'banana', 'pear', 'carrot', 'mushroom'], ['octopus', 'fish', 'whale', 'crab', 'turtle'], ['umbrella', 'jug', 'key', 'guitar', 'spoon'], ['butterfly', 'bee', 'snail', 'spider', 'bird'], ['teddy', 'ball', 'kite', 'drum', 'robot']], H1 = [['bear', 'panda', 'koala', 'monkey'], ['cat', 'fox', 'dog', 'tiger'], ['cupcake', 'icecream', 'mushroom', 'tree'], ['orange', 'apple', 'tomato', 'cherry'], ['bus', 'truck', 'van', 'train'], ['plane', 'rocket', 'bird', 'jet'], ['bed', 'chair', 'box', 'gift'], ['cap', 'cup', 'mug', 'jug']];
    const s = shuffle(d ? pick(H1) : pick(G)), a = s[0], rev = d > 1, n = d ? 4 : 3, set = shuffle(s.slice(0, n));
    let lit = 0; const o = { u: 0 };
    const dk = deck(set.map(w => ({ ok: w === a, draw: (c, z) => (rev ? shadowPic(c, w, 0, 0, z, '#4b3f86') : pic(c, w, 0, 0, z)) })), 452, 122, 26, () => { lit = 1; tween(o, { u: 1 }, .5, 'back'); done(); });
    return { say: Q.shadow[rev ? 1 : 0], draw(c, t) { glow(c, W / 2, 232, 190, '#ffe9a8', .8); const y = 232 + Math.sin(t * 2) * 5; if (rev) pic(c, a, W / 2, y, 200); else { if (!lit) shadowPic(c, a, W / 2, y, 200, '#4b3f86'); else pic(c, a, W / 2, y, 200 * Math.max(.1, o.u)); } dk.draw(c); }, tap: dk.tap, step: dk.step };
  },
  riddle(d, done) {
    const r = pick(RIDDLES.filter(q => q.d === Math.min(1, d) && LAST.indexOf(q.a) < 0)); LAST.push(r.a); if (LAST.length > 9) LAST.shift();
    const dk = deck(three(r.a, r.no, d ? 4 : 3).map(w => ({ ok: w === r.a, draw: (c, z) => pic(c, w, 0, 0, z) })), 442, 134, 28, done); let found = 0;
    return { say: r.q, draw(c, t) { const talk = speaking() ? mouth() : 0; captain(c, 330, 350, 1.32, { t, talk, mood: found ? 'joy' : 'happy', pose: 'think' }); rr(c, 440, 156, 430, 150, 50, '#ffffff'); c.beginPath(); c.moveTo(452, 236); c.lineTo(412, 258); c.lineTo(466, 270); c.fillStyle = '#fff'; c.fill(); for (let i = 0; i < 3; i++) text(c, '?', 560 + i * 95, 230 + Math.sin(t * 4 + i) * 8, 74 + (i === 1 ? 14 : 0), { col: SHC[i * 2], wt: 20 }); dk.draw(c); }, tap(p) { if (Math.hypot(p.x - 330, p.y - 250) < 100) { say(r.q); return true; } const b = dk.tap(p); if (!dk.step()) found = 1; return b; }, step: dk.step };
  },
  odd(d, done) {
    const r = pick(ODD.filter(q => q.d === Math.min(1, d) && LAST.indexOf(q.a) < 0)); LAST.push(r.a); if (LAST.length > 9) LAST.shift(); const all = shuffle(r.s.concat(r.a));
    const dk = deck(all.map(w => ({ ok: w === r.a, draw: (c, z) => pic(c, w, 0, 0, z) })), 322, 182, 24, () => done(r.why)); return { say: Q.odd[0], draw(c) { dk.draw(c); }, tap: dk.tap, step: dk.step };
  },
  memory(d, done) {
    const n = 3 + d, set = shuffle(pick([['cat', 'bear', 'frog', 'pig', 'penguin', 'lion', 'owl'], ['apple', 'cupcake', 'banana', 'carrot', 'cheese', 'grapes'], ['car', 'rocket', 'boat', 'train', 'plane', 'bike'], ['sun', 'star', 'rainbow', 'flower', 'heart', 'cloud'], ['bee', 'fish', 'octopus', 'turtle', 'crab', 'snail']])).slice(0, n);
    const cols = n < 5 ? n : n === 5 ? 5 : 6, size = n < 5 ? 158 : 138, gx = n < 5 ? 176 : n === 5 ? 160 : 150, cs = shuffle(set.concat(set)).map((k, i) => ({ k, x: W / 2 + (i % cols - (cols - 1) / 2) * gx, y: 232 + Math.floor(i / cols) * (size + 18), f: 0, up: false, got: false, sc: 0, seen: 0 })); let open = [], lock = false, left = n;
    cs.forEach((q, i) => tween(q, { sc: 1 }, .4, 'back', i * .05));
    return {
      say: Q.memory[0],
      draw(c, t) { for (const q of cs) { const w = Math.abs(Math.cos(q.f * Math.PI)); c.save(); c.translate(q.x, q.y); c.scale(q.sc * Math.max(.02, w), q.sc); if (q.f > .5) { cardBox(c, size, q.got ? '#c9f7c0' : ''); pic(c, q.k, 0, 0, size * .74, { t }); } else { cardBox(c, size, '#7a6cf0'); icon(c, 'star', 0, 0, size * .55); } c.restore(); } },
      tap(p) {
        if (lock) return false; const q = cs.find(k => !k.up && !k.got && Math.abs(p.x - k.x) < size / 2 + 6 && Math.abs(p.y - k.y) < size / 2 + 6); if (!q) return false;
        q.up = true; q.seen = 1; sfx.flip(); tween(q, { f: 1 }, .28, 'io'); open.push(q);
        if (open.length === 2) { const [a, b] = open; lock = true; if (a.k === b.k) { wait(.34).then(() => { a.got = b.got = true; sfx.good(); fx.stars(a.x, a.y, 7); fx.stars(b.x, b.y, 7); for (const z of open) tween(z, { sc: 1.12 }, .14).then(() => tween(z, { sc: 1 }, .35, 'elastic')); open = []; lock = false; if (--left === 0) done(); }); } else wait(.95).then(() => { for (const z of open) { z.up = false; tween(z, { f: 0 }, .26, 'io'); } sfx.flip(); open = []; lock = false; }); }
        return true;
      },
      step() { if (lock) return null; if (open.length === 1) { const m = cs.find(k => k !== open[0] && k.k === open[0].k); return [m.x, m.y]; } const q = cs.find(k => !k.got && !k.up); return q ? [q.x, q.y] : null; }
    };
  },
  missing(d, done) {
    const n = 3 + d, all = shuffle(['apple', 'teddy', 'car', 'fish', 'cupcake', 'star', 'umbrella', 'ball', 'flower', 'key', 'cat', 'frog', 'penguin', 'drum', 'boat']).slice(0, n + 2), on = all.slice(0, n), gone = pick(on), cur = { u: 0 }; let phase = 0, dk = null, back = { s: 0 };
    let rest = on.slice(); const gx = Math.min(180, 830 / n);
    (async () => { await wait(2.6 + n * .55); sfx.whoosh(); await tween(cur, { u: 1 }, .5, 'io'); rest = shuffle(on.filter(k => k !== gone)); phase = 1; await wait(.35); sfx.whoosh(); await tween(cur, { u: 0 }, .5, 'io'); phase = 2; dk = deck(three(gone, all.slice(n).concat(d > 1 ? [] : []), 3).map(w => ({ ok: w === gone, draw: (c, z) => pic(c, w, 0, 0, z) })), 456, 118, 26, () => { tween(back, { s: 1 }, .5, 'elastic'); done(); }); say(Q.missing[1]); })();
    return {
      say: Q.missing[0],
      draw(c, t) {
        const list = phase ? rest : on, m = list.length + (phase && back.s ? 1 : 0); rr(c, 160, 304, 880, 20, 10, '#c98d58'); rr(c, 160, 318, 880, 9, 4, '#a56b3c');
        const wd = phase ? 830 / (list.length + 1) : gx, sp = Math.min(180, wd); list.forEach((k, i) => { const x = W / 2 + (i - (list.length - (phase ? 0 : 1)) / 2) * sp; shade(c, x, 304, 50, 8, .3); pic(c, k, x, 244 + Math.sin(t * 2 + i) * 2, 118, { t }); });
        if (phase === 2) { const x = W / 2 + (list.length - list.length / 2) * sp; if (back.s) pic(c, gone, x, 244, 118 * back.s); else { glow(c, x, 244, 80, '#ffe45c', .5 + .3 * Math.sin(t * 5)); text(c, '?', x, 244, 80, { col: '#ff8f1f' }); } }
        if (cur.u > 0) { c.save(); c.beginPath(); c.rect(138, 104, 924, 250); c.clip(); for (const k of [-1, 1]) { const w = 470 * cur.u, x = k < 0 ? 138 : 1062 - w; c.fillStyle = '#ff6f91'; c.fillRect(x, 104, w, 250); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.14)' : 'rgba(90,20,80,.12)'; c.fillRect(x + i * w / 9, 104, w / 9, 250); } } c.restore(); }
        if (dk) dk.draw(c);
      }, tap(p) { return dk ? dk.tap(p) : false; }, step: () => (dk ? dk.step() : null)
    };
  },
  simon(d, done) {
    const who = shuffle(['cow', 'cat', 'frog', 'dog', 'pig', 'owl', 'duck', 'lion', 'sheep', 'elephant']).slice(0, 4), cs = who.map((k, i) => ({ k, x: W / 2 + (i - 1.5) * 200, y: 330, a: 0 })), seq = [irnd(0, 3)]; while (seq.length < 3 + d) { const q = irnd(0, 3); if (q !== seq[seq.length - 1] || Math.random() < .2) seq.push(q); }
    let len = 2 + d, at = 0, mine = false, over = false;
    const sing = i => { const q = cs[i]; q.a = 1; tween(q, { a: 0 }, .55, 'in'); cry(q.k); sfx.note(i * 2); fx.notes(q.x, q.y - 80); };
    const show = async first => { mine = false; await wait(first ? 3 : .8); for (let i = 0; i < len; i++) { sing(seq[i]); await wait(.86 - d * .06); } at = 0; mine = true; say(Q.simon[1]); };
    show(true);
    return {
      say: Q.simon[0],
      draw(c, t) { cs.forEach((q, i) => { const col = SHC[i]; rr(c, q.x - 88, 180, 176, 246, 30, dark(col, .28)); rr(c, q.x - 88, 172, 176, 246, 30, col); c.save(); c.beginPath(); c.arc(q.x, 300, 72, 0, TAU); c.fillStyle = q.a > .05 ? '#fff8c8' : light(col, .72); c.fill(); if (q.a > .05) glow(c, q.x, 300, 150, '#fff2a0', q.a); c.clip(); head(c, q.k, q.x, 312 - q.a * 12, 1.02 + q.a * .12, { t, mood: q.a > .1 ? 'joy' : 'happy', talk: q.a }); c.restore(); c.lineWidth = 8; c.strokeStyle = '#fff'; c.beginPath(); c.arc(q.x, 300, 72, 0, TAU); c.stroke(); for (let j = 0; j < 3; j++) rr(c, q.x - 50, 388 + j * 0, 100, 10, 5, 'rgba(255,255,255,.5)'); }); for (let i = 0; i < len; i++) circ(c, W / 2 + (i - (len - 1) / 2) * 34, 480, 11, i < at ? '#4ecb71' : 'rgba(80,60,140,.22)'); icon(c, mine ? 'play' : 'music', 210, 480, 46, mine ? '#4ecb71' : '#8f6cf5'); },
      tap(p) {
        if (!mine || over) return false; const i = cs.findIndex(q => Math.abs(p.x - q.x) < 94 && p.y > 160 && p.y < 440); if (i < 0) return false; sing(i);
        if (i === seq[at]) { at++; if (at === len) { mine = false; if (len >= seq.length) { over = true; wait(.5).then(() => { sfx.good(); done(); }); } else { len++; wait(.6).then(() => { say(Q.simon[3]); show(false); }); } } } else { mine = false; wait(.5).then(() => { sfx.no(); say(Q.simon[2]); show(false); }); }
        return true;
      }, step: () => (mine && !over ? [cs[seq[at]].x, 300] : null)
    };
  },
  tunnel(d, done) {
    const n = 3 + d, set = shuffle(['bear', 'pig', 'frog', 'cat', 'chick', 'lion', 'penguin', 'mouse', 'cow']).slice(0, n), o = { x: 60 }; let at = 0, dk = null, over = false; const got = [];
    (async () => { await wait(1.4); sfx.toot(); for (let i = 0; i < 6; i++) wait(i * .6).then(() => sfx.chug(i)); await tween(o, { x: 1290 + n * 118 }, 5.2 + n * .5, 'lin'); dk = shuffle(set).map((k, i) => ({ k, x: W / 2 + (i - (n - 1) / 2) * 142, sc: 0, sh: 0, got: 0 })); dk.forEach((q, i) => tween(q, { sc: 1 }, .4, 'back', i * .07)); say(Q.tunnel[1]); })();
    return {
      say: Q.tunnel[0],
      draw(c, t) {
        c.save(); c.beginPath(); c.rect(138, 100, 924, 440); c.clip(); c.strokeStyle = '#b89b7a'; c.lineWidth = 7; c.beginPath(); c.moveTo(140, 330); c.lineTo(860, 330); c.stroke();
        put(c, sprite('tunnel', 400, 250, q => { q.translate(-900, -222); const P = pen(q); P.p('M 716 334 C 764 320 760 122 904 116 C 1010 112 1050 160 1120 190 L 1120 334 Z', '#86cf78', { k: 1.4 }).fe(978, 178, 34, 14, 'rgba(255,255,255,.22)').fe(1022, 262, 30, 13, 'rgba(40,120,60,.18)').fe(958, 296, 22, 9, 'rgba(40,120,60,.18)');
          P.fp(HOLE, '#231d42'); const stone = (x, y, r, k) => P.at(x, y, r, 0, z => z.r(-18, -16, 36, 32, 8, k % 2 ? '#c3c9de' : '#aab2cd')); [318, 285, 252].forEach((y, k) => { stone(770, y, 0, k); stone(914, y, 0, k + 1); }); for (let k = 0; k < 7; k++) { const a = Math.PI * (k + .5) / 7; stone(842 - Math.cos(a) * 73, 226 - Math.sin(a) * 74, a - Math.PI / 2, k + 1); } bloom(q, 1006, 226, 1.1, '#ff8fbe'); bloom(q, 940, 232, .9, '#ffffff'); }, 1), 900, 222);
        c.save(); const way = new Path2D(); way.rect(138, 90, 704, 300); way.addPath(svg(HOLE)); c.clip(way); engine(c, o.x, 330, .6, { t, roll: o.x / 18 }); set.forEach((k, i) => wagon(c, o.x - 108 - i * 104, 330, .72, SHC[i % 6], o.x / 14, k, { t })); c.restore();
        const g = c.createLinearGradient(806, 0, 890, 0); g.addColorStop(0, 'rgba(35,29,66,0)'); g.addColorStop(1, 'rgba(35,29,66,1)'); c.fillStyle = g; c.fill(svg(HOLE)); c.restore();
        got.forEach((k, i) => { circ(c, 236 + i * 92, 210, 40, '#c9f7c0'); pic(c, k, 236 + i * 92, 210, 62); text(c, i + 1, 268 + i * 92, 240, 22, { col: '#fff', out: '#2f9e55', ow: 9 }); });
        if (dk) for (const q of dk) { c.save(); c.globalAlpha = q.got ? .25 : 1; c.translate(q.x + Math.sin(q.sh * 20) * q.sh * 12, 452); c.scale(q.sc, q.sc); cardBox(c, 122); pic(c, q.k, 0, 0, 94, { t }); c.restore(); }
      },
      tap(p) { if (!dk || over) return false; const q = dk.find(k => !k.got && Math.abs(p.x - k.x) < 72 && Math.abs(p.y - 452) < 74); if (!q) return false; if (q.k === set[at]) { q.got = 1; got.push(q.k); at++; sfx.note(at); cry(q.k); fx.stars(q.x, 452, 6); if (at === n) { over = true; done(); } } else { q.sh = 1; tween(q, { sh: 0 }, .5, 'lin'); sfx.no(); say(NOPE[at % 3]); } return true; },
      step() { if (!dk || over) return null; const q = dk.find(k => k.k === set[at]); return [q.x, 452]; }
    };
  },
  analogy(d, done) {
    const r = pick(ANA.filter(q => q.d === Math.min(1, d) && LAST.indexOf(q.y) < 0)); LAST.push(r.y); if (LAST.length > 9) LAST.shift(); const o = { s: 0 };
    const dk = deck(three(r.y, r.no, 3).map(w => ({ ok: w === r.y, draw: (c, z) => pic(c, w, 0, 0, z) })), 456, 122, 28, () => { tween(o, { s: 1 }, .5, 'elastic'); done(); });
    const pair = (c, t, x, a, b, q) => { rr(c, x - 200, 136, 400, 208, 44, 'rgba(143,108,245,.14)'); pic(c, a, x - 112, 238, 132, { t }); icon(c, 'next', x, 240, 62, '#8f6cf5'); if (b) pic(c, b, x + 112, 238, 132 * q, { t }); if (!b || q < .5) { glow(c, x + 112, 238, 84, '#ffe45c', .5 + .3 * Math.sin(t * 5)); if (!b || !q) text(c, '?', x + 112, 238, 86, { col: '#ff8f1f' }); } };
    return { say: r.q, draw(c, t) { pair(c, t, 385, r.a, r.b, 1); pair(c, t, 815, r.x, o.s ? r.y : '', o.s); dk.draw(c); }, tap: dk.tap, step: dk.step };
  },
  matrix(d, done) {
    const n = d < 2 ? 2 : 3, sh = shuffle(SHP).slice(0, 3), co = shuffle(SHC).slice(0, 3), cnt = d === 3 || d === 1, K = (r, q) => ({ s: sh[r % 3], c: co[q % 3], n: cnt ? (d === 3 ? (r + q) % 3 + 1 : r + 1) : 1 }), eq = (a, b) => a.s === b.s && a.c === b.c && a.n === b.n, a = K(n - 1, n - 1), o = { s: 0 };
    const no = [Object.assign({}, a, { c: co[(n - 2 + 3) % 3] }), Object.assign({}, a, { s: sh[(n - 2 + 3) % 3] }), cnt ? Object.assign({}, a, { n: a.n % 3 + 1 }) : { s: sh[0], c: co[0], n: 1 }], dk = deck(shuffle([a].concat(no)).map(v => ({ ok: eq(v, a), draw: (c, z) => shape(c, v.s, v.c, 0, 0, z, v.n) })), 0, 122, 20, () => { tween(o, { s: 1 }, .5, 'elastic'); done(); });
    dk.cs.forEach((q, i) => { q.x = 752 + (i % 2) * 148; q.y = 252 + Math.floor(i / 2) * 150; }); const z = n === 2 ? 168 : 124;
    return { say: Q.matrix[0], draw(c, t) { for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) { const x = 400 + (q - (n - 1) / 2) * z, y = 326 + (r - (n - 1) / 2) * z, last = r === n - 1 && q === n - 1; rr(c, x - z / 2 + 5, y - z / 2 + 5, z - 10, z - 10, 22, last ? '#fff3b8' : '#ffffff'); if (!last) { const v = K(r, q); shape(c, v.s, v.c, x, y, z * .72, v.n); } else if (o.s) { c.save(); c.translate(x, y); c.scale(o.s, o.s); shape(c, a.s, a.c, 0, 0, z * .72, a.n); c.restore(); } else { c.setLineDash([9, 9]); c.lineWidth = 5; c.strokeStyle = '#ffab1f'; c.stroke(rrPath(x - z / 2 + 8, y - z / 2 + 8, z - 16, z - 16, 20)); c.setLineDash([]); text(c, '?', x, y + Math.sin(t * 4) * 4, z * .42, { col: '#ff8f1f' }); } } icon(c, 'next', 622, 326, 60, '#8f6cf5'); dk.draw(c); }, tap: dk.tap, step: dk.step };
  },
  weigh(d, done) {
    const cols = shuffle(['#ff5d73', '#46a6f5', '#ffc42e', '#4ecb71']).slice(0, d === 2 ? 4 : d === 1 ? 3 : 2), light1 = d > 0 && Math.random() < .5, a = light1 ? cols[cols.length - 1] : cols[0], pairs = cols.slice(1).map((q, i) => (Math.random() < .5 ? [cols[i], q, 1] : [q, cols[i], -1])), o = { u: 0 }; tween(o, { u: 1 }, 1, 'elastic', .5);
    const show = shuffle(pairs), gift = (c, col, z) => put(c, sprite('gbox' + col, 100, 100, q => { const P = pen(q); P.r(-38, -26, 76, 66, 10, col).r(-43, -36, 86, 20, 7, light(col, .12)).fr(-9, -36, 18, 76, 0, light(col, .6)); P.p('M 0 -36 C -34 -62 -40 -30 0 -36 Z', light(col, .5)).p('M 0 -36 C 34 -62 40 -30 0 -36 Z', light(col, .5)); }, z / 100), 0, 0, z / 100);
    const dk = deck(shuffle(cols).map(q => ({ ok: q === a, draw: (c, z) => gift(c, q, z) })), 456, 122, 28, done), m = show.length, gx = 860 / m;
    return { say: Q.weigh[light1 ? 1 : 0], draw(c, t) { show.forEach(([l, r, k], i) => { const x = W / 2 + (i - (m - 1) / 2) * gx, s = m > 2 ? .82 : 1, an = -k * .2 * o.u + Math.sin(t * 2 + i) * .012; c.save(); c.translate(x, 336); c.scale(s, s); put(c, sprite('swb', 90, 90, q => pen(q).p('M 0 -36 L 34 36 L -34 36 Z', '#8f6cf5')), 0, -36); c.translate(0, -72); c.rotate(an); rr(c, -134, -9, 268, 18, 9, '#c98d58'); for (const [q, sx] of [[l, -94], [r, 94]]) { c.save(); c.translate(sx, -48); gift(c, q, 94); c.restore(); } c.restore(); }); dk.draw(c); }, tap: dk.tap, step: dk.step };
  },
  grid(d, done) {
    const n = d < 3 ? 3 : 4, fr = shuffle(['apple', 'banana', 'grapes', 'strawberry', 'pear', 'orange']).slice(0, n); let g;
    if (n === 3) { const s = irnd(1, 2); g = Array.from({ length: 9 }, (_, i) => (Math.floor(i / 3) * s + i % 3) % 3); } else { const B = [[0, 1, 2, 3], [2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]]; g = [].concat(...(Math.random() < .5 ? B : [B[1], B[0], B[3], B[2]])); }
    const blanks = [2, 3, 4, 5][d], hid = []; const known = i => hid.indexOf(i) < 0;
    const cand = i => { const r = Math.floor(i / n), q = i % n, no = new Set(); for (let k = 0; k < n; k++) { if (known(r * n + k)) no.add(g[r * n + k]); if (known(k * n + q)) no.add(g[k * n + q]); } if (n === 4) for (let a = 0; a < 4; a++) { const z = (Math.floor(r / 2) * 2 + Math.floor(a / 2)) * 4 + Math.floor(q / 2) * 2 + a % 2; if (known(z)) no.add(g[z]); } return n - no.size; };
    // take fruits away one at a time, always leaving a next step with exactly one answer
    for (const i of shuffle(g.map((_, k) => k))) { if (hid.length >= blanks) break; hid.push(i); if (cand(i) !== 1) hid.pop(); }
    const order = hid.slice().reverse(), z = n === 3 ? 134 : 104, got = {}; let at = 0, over = false; const pop = {}; const XY = i => [420 + (i % n - (n - 1) / 2) * z, 326 + (Math.floor(i / n) - (n - 1) / 2) * z];
    const cs = fr.map((k, i) => ({ k, i, x: 800 + (i % 2 - .5) * 150, y: (n === 4 ? 252 : 240) + Math.floor(i / 2) * 150, sc: 0, sh: 0 })); if (n === 3) { cs[2].x = 800; } cs.forEach((q, i) => tween(q, { sc: 1 }, .4, 'back', .2 + i * .08)); let bad = null;
    return {
      say: Q.grid[0],
      draw(c, t) { rr(c, 420 - n * z / 2 - 10, 326 - n * z / 2 - 10, n * z + 20, n * z + 20, 26, '#b79bff'); for (let i = 0; i < n * n; i++) { const [x, y] = XY(i), cur = !over && order[at] === i, k = .5 + .5 * Math.sin(t * 5), odd2 = n === 4 && (Math.floor(Math.floor(i / 4) / 2) + Math.floor(i % 4 / 2)) % 2; rr(c, x - z / 2 + 4, y - z / 2 + 4, z - 8, z - 8, 16, cur ? '#fff3a8' : bad && bad.i === i ? '#ffc2cc' : odd2 ? '#eee6ff' : '#fff'); if (known(i) || got[i]) pic(c, fr[g[i]], x, y, z * .74 * (pop[i] ? pop[i].s : 1)); else text(c, '?', x, y, z * .4, { col: cur ? '#ff8f1f' : '#d5c9f5' }); if (cur) { c.lineWidth = 5 + k * 3; c.strokeStyle = '#ffab1f'; c.stroke(rrPath(x - z / 2 + 4, y - z / 2 + 4, z - 8, z - 8, 16)); } } for (const q of cs) { c.save(); c.translate(q.x + Math.sin(q.sh * 20) * q.sh * 12, q.y); c.scale(q.sc, q.sc); cardBox(c, 126); pic(c, q.k, 0, 0, 98); c.restore(); } },
      tap(p) {
        if (over) return false; const q = cs.find(k => Math.abs(p.x - k.x) < 74 && Math.abs(p.y - k.y) < 74); if (!q) return false; const i = order[at];
        if (g[i] === q.i) { got[i] = 1; pop[i] = { s: .2 }; tween(pop[i], { s: 1 }, .5, 'elastic'); const [x, y] = XY(i); sfx.good(); fx.stars(x, y, 8); if (++at === order.length) { over = true; done(); } }
        else { q.sh = 1; tween(q, { sh: 0 }, .5, 'lin'); sfx.no(); say(NOPE[irnd(0, 2)]); const r = Math.floor(i / n), l = i % n; for (let k = 0; k < n; k++) for (const v of [r * n + k, k * n + l]) if (v !== i && (known(v) || got[v]) && g[v] === q.i) bad = { i: v }; wait(1.2).then(() => { bad = null; }); }
        return true;
      }, step() { if (over) return null; const q = cs.find(k => k.i === g[order[at]]); return [q.x, q.y]; }
    };
  }
};
const LAST = [];

// Captain Mouse drives the train and asks the riddles.
const captain = (c, x, y, s, o) => critter(c, 'mouse', x, y, s, Object.assign({ fit: 'coat#3f68d8', hat: 'captain', gear: gearOf(ID) }, o));
// ---------------------------------------------------------------- the train
function wheel(c, x, y, r, rot, gold) { if (gold) { c.save(); c.translate(x, y); c.rotate(rot); goldWheel(c, 0, 0, r); c.restore(); return; } put(c, sprite('whl' + r, r * 2 + 8, r * 2 + 8, q => { const P = pen(q); P.e(0, 0, r, r, '#4a5080').e(0, 0, r * .74, r * .74, '#ff7a8c', { k: .6 }); q.strokeStyle = '#ffe6ea'; q.lineWidth = r * .13; for (let i = 0; i < 3; i++) { q.rotate(Math.PI / 3); q.beginPath(); q.moveTo(-r * .66, 0); q.lineTo(r * .66, 0); q.stroke(); } P.e(0, 0, r * .26, r * .26, '#ffd23b', { d: 1.4 }); }, 1.2), x, y, 1, rot); }
const loco = q => {
  q.translate(0, 95); const P = pen(q);
  P.p('M 38 -112 L 45 -160 L 83 -160 L 88 -112 Z', '#4a5080').r(35, -174, 58, 20, 9, '#ffc42e'); // chimney
  P.r(-26, -120, 130, 78, 32, '#ff5d73').fr(-10, -112, 92, 11, 5, 'rgba(255,255,255,.32)').r(3, -120, 12, 78, 3, '#ffc42e').r(70, -120, 10, 78, 3, '#ffc42e'); // boiler
  P.p('M -10 -119 C -12 -148 28 -148 26 -119 Z', '#ffc42e').e(8, -145, 5, 5, '#ffe27a', { d: 1.4 }); // bell
  P.s(42, -80, 19, '#ffd23b', { d: 2.4 });
  P.r(-98, -164, 86, 122, 15, '#3f8fe0').r(-104, -182, 106, 24, 12, '#ffc42e').fr(-90, -178, 70, 6, 3, 'rgba(255,255,255,.5)'); // cab
  P.r(-86, -148, 62, 54, 14, '#ffffff', { d: 2 }); q.fillStyle = vgrad(q, -142, -98, '#8fd8ff', '#d8f4ff'); q.fill(rrPath(-80, -142, 50, 42, 9)); P.r(-88, -86, 66, 34, 9, '#2f7ccb', { d: 3 }).s(-55, -69, 11, '#ffd23b', { d: 1.6 });
  P.r(-104, -52, 212, 21, 9, '#4a5080').fr(-98, -48, 200, 5, 2.5, 'rgba(255,255,255,.25)');
  P.p('M 98 -42 L 138 -4 L 82 -4 Z', '#ffc42e'); for (const [x, y, w] of [[94, -14, 36], [97, -26, 20]]) P.fr(x, y, w, 5, 2.5, '#ff7a5c'); // bumper
  P.r(84, -134, 26, 20, 7, '#4a5080', { d: 2.4 }).e(111, -124, 9, 11, '#fff3a0', { d: 1.6 }); // lamp
  P.e(100, -82, 38, 40, '#ffe7cc'); // face
};
export function engine(c, x, y, s, o) {
  o = o || {}; const t = o.t || 0, r = o.roll || 0, bob = Math.sin(r * 2) * 1.5, G = o.gear || gearOf(ID), has = k => G.indexOf(k) >= 0, joy = o.mood === 'joy' || o.mood === 'star'; shade(c, x, y + 2, 130 * s, 12 * s, .3);
  c.save(); c.translate(x, y); c.scale(s, s); c.save(); c.translate(0, bob);
  glow(c, 122, -124, 62 + Math.sin(t * 3) * 5, '#fff3a0', .75); put(c, sprite('loco', 300, 230, loco, s), 0, -95);
  c.save(); c.beginPath(); c.rect(-92, -210, 72, 108); c.clip(); head(c, 'mouse', -55, -110, .47, { t, hat: 'captain', mood: 'joy' }); c.restore();
  // his friendly face
  const L = gaze(c, t, 5), op = blinking(t, 1.3); for (const k of [-1, 1]) { const ex = 101 + k * 15; if (op < .2 || (joy && o.mood !== 'star')) { c.strokeStyle = INK; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); if (joy) c.arc(ex, -86, 8, Math.PI * 1.12, Math.PI * 1.88); else c.arc(ex, -94, 8, .3, Math.PI - .3); c.stroke(); } else { oval(c, ex, -91, 12, 14 * op, '#fff'); put(c, eyeBall('#3f8fe0', s, o.mood === 'star'), ex + L[0] * 2.4, -90 + L[1] * 2, .74, 0, .74 * op); } put(c, blush(s), 101 + k * 27, -68, .62); }
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); if (joy || o.talk > .15) { c.moveTo(90, -72); c.quadraticCurveTo(101, -69, 112, -72); c.quadraticCurveTo(111, -55, 101, -55); c.quadraticCurveTo(91, -55, 90, -72); c.closePath(); c.fillStyle = '#b8324f'; c.fill(); c.stroke(); oval(c, 101, -59, 6, 3.4, '#ff8fa8'); } else { c.arc(101, -75, 10, .35, Math.PI - .35); c.stroke(); }
  if (has('flags')) flags(c, 40, -178, -106, -184, 8, t, 19); if (has('crown')) crown(c, 64, -192, 58, t);
  c.restore();
  wheel(c, -58, -30, 30, r * .7, has('wheels')); wheel(c, 14, -21, 21, r, has('wheels')); wheel(c, 66, -21, 21, r, has('wheels')); c.strokeStyle = '#cfd8ec'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(-58 + Math.cos(r) * 10, -30 + Math.sin(r) * 10); c.lineTo(66 + Math.cos(r) * 10, -21 + Math.sin(r) * 10); c.stroke(); c.restore();
}
export function wagon(c, x, y, s, col, rot, who, o) {
  o = o || {}; shade(c, x, y + 2, 70 * s, 10 * s, .3); c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = '#4a5080'; c.lineWidth = 8; c.beginPath(); c.moveTo(60, -34); c.lineTo(94, -34); c.stroke();
  if (who) critter(c, who, 0, -26, .78, { t: o.t, mood: o.mood || 'joy', pose: o.pose || 'stand', noShadow: true, seed: x * .01 + 1 });
  put(c, sprite('wgn' + col, 150, 90, q => { const P = pen(q); P.r(-62, -34, 124, 56, 16, col).r(-67, -40, 134, 14, 7, light(col, .3)).r(-54, 18, 108, 12, 6, '#4a5080'); P.s(0, -3, 15, '#fff6d0'); }, s), 0, -48); const G = gearOf(ID), g = G.indexOf('wheels') >= 0; if (G.indexOf('flags') >= 0) flags(c, -64, -82, 64, -82, 7, o.t || 0, 15); wheel(c, -34, -18, 18, rot, g); wheel(c, 34, -18, 18, rot, g); c.restore();
}
const TY = 744;
function land(c, r, t, sx) {
  const R = REG[r];
  backdrop(c, 'rail' + r, q => {
    sky(q, ...R.sky);
    if (r === 1) for (const [x, y, w, h] of [[120, 430, 210, 150], [930, 440, 260, 190], [560, 440, 150, 96]]) { const P = pen(q); P.at(x, y, 0, 0, z => { z.r(-w / 2, -h, w, h + 40, 22, '#e58d5c').fr(-w / 2, -h * .62, w, 12, 0, 'rgba(255,255,255,.22)').fr(-w / 2, -h * .36, w, 9, 0, 'rgba(160,70,40,.2)'); }); }
    if (r === 2) for (const [x, y, k] of [[180, 440, 1.5], [640, 440, 1.05], [1050, 440, 1.7]]) { q.save(); q.translate(x, y); q.scale(k, k); pen(q).p('M -130 0 L -30 -150 L 10 -112 L 50 -168 L 150 0 Z', '#a9cdee', { k: .8 }).fp('M -30 -150 L 10 -112 L 50 -168 L 84 -112 L 58 -122 L 40 -98 L 14 -86 L -8 -104 L -34 -92 L -58 -108 Z', '#ffffff'); q.restore(); }
  });
  if (r === 3) { stars(c, t, 60, 430, 4); moonFace(c, view.r - 196, view.y + 108, 40); } else { sunFace(c, view.r - 190, view.y + 100, 38, t); clouds(c, t, 4, 50, 190, .85, 8); }
  hill(c, 462, 34, 240, R.hills[0], 1 + sx * .12 / 240); hill(c, 540, 24, 180, R.hills[1], 2 + sx * .28 / 180);
  const sp = view.w + 420; for (let i = 0; i < 9; i++) { const k = i % 2 ? .5 : .62, x = view.r + 200 - ((i * 331 + sx * .55) % sp + sp) % sp, y = 640 + (i * 37) % 34; if (r === 0) tree(c, x, y, k, i % 2, i % 3 ? '#5cc262' : '#7fcf5a'); else if (r === 1) prop(c, i % 3 ? 'cactus' : 'rock', x, y - 40, 118 * k + 20); else if (r === 2) tree(c, x, y, k, 1, '#bfe0f2'); else { glow(c, x, y - 60, 60, ['#ff9fd8', '#8fe8ff', '#b79bff'][i % 3], .35); prop(c, i % 3 === 0 ? 'mushroom' : 'gem', x, y - 34, 92 * k + 20); } }
  hill(c, 664, 9, 150, R.hills[2], 3 + sx * .6 / 150);
  // track
  c.fillStyle = r === 3 ? '#574c93' : r === 2 ? '#c9d9e8' : '#cdaa7c'; c.fillRect(view.x - 5, TY - 2, view.w + 10, 30); const o = ((sx % 46) + 46) % 46; for (let x = view.x - 60 - o; x < view.r + 60; x += 46) rr(c, x, TY + 3, 30, 12, 5, '#8a5a3c'); c.fillStyle = '#dfe6f5'; c.fillRect(view.x - 5, TY - 1, view.w + 10, 6); c.fillStyle = '#8f98b8'; c.fillRect(view.x - 5, TY + 5, view.w + 10, 3);
  c.fillStyle = dark(R.hills[2], .1); c.fillRect(view.x - 5, TY + 28, view.w + 10, view.b - TY);
}

// ---------------------------------------------------------------- one station
function station(home, idx) {
  const reg = Math.floor(idx / 6), jobs = ST[idx], who = GUESTS[idx], wag = [738, 588, 438], cols = ['#4ecb71', '#ffb52e', '#a77bf3'];
  const guest = who.map((k, i) => ({ k, x: view.x + 74 + i * 96, y: TY - 34, s: .84, in: false, h: 0, pose: 'stand', mood: 'happy' })), cam = { sx: idx * 900, v: 0 }, bd = { y: -640, a: 1 }; let n = 0, cur = null, busy = true, gone = false, puff = 0, lastSay = '';
  const LAST2 = LAST;
  function next() { const [k, d] = jobs[n]; cur = PUZ[k](d, solved); lastSay = cur.say; busy = false; tween(bd, { y: 0 }, .6, 'back').then(() => sfx.land()); wait(.35).then(() => say(cur.say)); }
  async function solved(line) {
    busy = true; await wait(.25); await say(line || YEP[(idx + n) % YEP.length]); await wait(.25); sfx.whoosh(); await tween(bd, { y: -640 }, .4, 'in'); cur = null;
    const g = guest[n], x1 = wag[n], o = { u: 0 }, x0 = g.x, y0 = g.y; g.pose = 'cheer'; g.mood = 'joy'; cry(g.k); sfx.jump(); tween(o, { u: 1 }, .75, 'lin'); g.fly = o; g.a = [x0, y0]; g.b = [x1, TY - 22]; await wait(.76); g.in = true; sfx.land(); fx.stars(x1, TY - 110, 8); n++;
    if (n < jobs.length) { await wait(.35); next(); return; }
    await say('Toot toot! Everybody is on the train!', { once: true }); sfx.toot(); gone = true; markDone(ID, idx); tween(cam, { v: 620 }, 1.4, 'in'); await wait(3.4);
    const last = idx === ST.length - 1; tween(cam, { v: 260 }, 1.2);
    ui.party({ title: 'Choo choo!', say: last ? 'You reached the last station! You are a puzzle champion!' : idx % 2 ? 'You solved every puzzle here!' : 'Choo choo! What great thinking!', draw(c, t, mood) { who.forEach((k, i) => critter(c, k, [-222, 222, 116][i], [146, 146, 132][i], [1.05, 1.05, .95][i], { t: t + i * .3, mood: 'joy', pose: 'dance' })); captain(c, -46, 146, 1.42, { t, mood, pose: 'dance' }); }, next: last ? null : () => go(() => station(home, idx + 1), { col: REG[Math.floor((idx + 1) / 6)].col, name: ID }), again: () => go(() => station(home, idx), { col: REG[reg].col, name: ID }), map: () => openMap(home) });
  }
  return {
    enter() { music('train'); ui.corner(() => openMap(home), { icon: 'back', repeat: () => { if (cur) say(cur.say); } }); (async () => { sfx.toot(); await wait(.3); if (idx % 6 === 0) await say(REG[reg].say); next(); })(); },
    update(dt) {
      cam.sx += cam.v * dt; for (const g of guest) if (g.fly && !g.in) { const u = g.fly.u; g.x = lerp(g.a[0], g.b[0], u); g.y = lerp(g.a[1], g.b[1], u) - Math.sin(u * Math.PI) * 190; }
      puff += dt * (cam.v > 20 ? 7 : 1.2); if (puff > 1) { puff = 0; fx.add({ x: 905 + 55, y: TY - 172 * .92, vx: -cam.v * .5 - 20, vy: -70, life: 1.5, size: 20, end: 2.3, kind: 'puff', col: '#ffffff', a: .75, drag: .6 }); if (cam.v > 100) sfx.chug(Math.floor(cam.sx / 90)); }
    },
    draw(c) {
      const t = clock.t, sx = cam.sx, off = sx - idx * 900; land(c, reg, t, sx);
      const px = view.x + 330 - off; if (px > view.x - 60) { put(c, sprite('plat' + reg, 420, 80, q => { const P = pen(q); P.r(-205, -24, 410, 56, 12, '#f0dcb8').r(-208, -32, 416, 18, 8, '#ff8a6a'); for (let i = 0; i < 9; i++) P.fr(-196 + i * 46, -8, 40, 32, 5, 'rgba(160,110,70,.16)'); }, 1), px - 205, TY); }
      const jig = cam.v > 20 ? Math.sin(t * 22) * 1.4 : 0, roll = sx / 20; wag.forEach((x, i) => { const g = guest[i]; wagon(c, x, TY + 2 + (cam.v > 20 ? Math.sin(t * 22 + i) * 1.4 : 0), .92, cols[i], roll, g.in ? g.k : '', { t, mood: 'joy', pose: gone ? 'cheer' : 'wave' }); }); engine(c, 905, TY + 2 + jig, .94, { t, roll, mood: gone ? 'joy' : 'happy' });
      guest.forEach((g, i) => { if (!g.in) critter(c, g.k, g.x, g.y - (busy || n !== i ? 0 : Math.abs(Math.sin(t * 5)) * 6), g.s, { t: t + i, mood: g.mood, pose: g.pose === 'cheer' ? 'cheer' : i === n ? 'wave' : 'stand' }); });
      if (cur) { c.save(); c.translate(0, bd.y); board(c, W / 2, 322, 944, 470, '#fff8ea', 44); c.strokeStyle = alpha(REG[reg].col, .35); c.lineWidth = 6; c.stroke(rrPath(W / 2 - 456, 104, 912, 436, 34)); cur.draw(c, t); c.restore(); for (let i = 0; i < 3; i++) { const x = W / 2 + (i - 1) * 46, y = 566 + bd.y; circ(c, x, y + 3, 17, 'rgba(40,20,90,.25)'); circ(c, x, y, 17, '#fff'); circ(c, x, y, 12, i < n ? '#4ecb71' : i === n ? '#ffc42e' : '#d9d3ec'); } }
    },
    down(p) { if (cur && !busy && Math.abs(bd.y) < 30) { if (cur.tap(p)) return; } guest.forEach(g => { if (Math.hypot(p.x - g.x, p.y - g.y + 60) < 60) cry(g.k); }); if (Math.hypot(p.x - 905, p.y - TY + 70) < 100) sfx.toot(); },
    test: { step: () => (cur && !busy && Math.abs(bd.y) < 30 ? cur.step() : null), get n() { return n; }, get done() { return gone; }, LAST2 }
  };
}
const openMap = home => go(() => map(home), { col: '#e5823c', name: ID });
export function map(home) {
  return levelMap({
    id: ID, title: 'Riddle Railway', n: ST.length, per: 6, col: '#3f8fe0', song: 'train', home, hello: 'Riddle Railway! Pick a station.', gap: 126, dy: -28,
    back(c, t) { land(c, 0, t, t * 14); engine(c, view.x + 560 + Math.sin(t * .3) * 60, TY + 2, .62, { t, roll: t * 2 }); ['bear', 'frog', 'chick'].forEach((k, i) => wagon(c, view.x + 560 + Math.sin(t * .3) * 60 - 116 - i * 96, TY + 2, .62, ['#4ecb71', '#ffb52e', '#a77bf3'][i], t * 2, k, { t, pose: 'wave' })); },
    play: i => station(home, i), hero: (c, x, y, k, o) => captain(c, x, y, .37 * k, o),
    art(c, i, x, y, ok) { const r = Math.floor(i / 6); c.save(); c.beginPath(); c.arc(x, y - 1, 35, 0, TAU); c.fillStyle = light(REG[r].hills[0], .3); c.fill(); c.clip(); head(c, GUESTS[i][0], x, y + 8, .62, { t: clock.t, mood: ok ? 'joy' : 'happy' }); c.restore(); text(c, i + 1, x - 30, y + 32, 22, { col: '#fff', out: dark(ok ? '#ffb52e' : '#3f8fe0', .45), ow: 9 }); }
  });
}
export const start = home => map(home);
export { station };
export function badge(c, t) { const x = Math.sin(t * .8) * 14; c.strokeStyle = '#8f98b8'; c.lineWidth = 5; c.beginPath(); c.moveTo(-100, 44); c.lineTo(100, 44); c.stroke(); wagon(c, x - 62, 42, .5, '#4ecb71', t * 3, 'bunny', { t, pose: 'wave' }); engine(c, x + 34, 42, .52, { t, roll: t * 3, mood: 'joy' }); }
export { INK, svg, starPath, ellPath, vgrad, clamp, oval, rnd };
