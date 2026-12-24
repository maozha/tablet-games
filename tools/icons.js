// Draws the app icons from the game's own art.
// With the development server running, in the browser console of http://localhost:8377/ :
//   (await import('/tools/icons.js')).make()      -> .dev/icon-*.png, then copy them to assets/icons/
import { TAU, pen, clay, starPath, circ, vgrad, setPx, pxScale } from '../js/core/draw.js';
import { head } from '../js/core/critters.js';
import { tree, bloom } from '../js/core/scenery.js';
import { clock } from '../js/core/engine.js';

// The picture is made for a 512 x 512 square with its middle at 0, 0. k makes everything smaller for icons that get cropped to a circle.
export function picture(c, k) {
  c.fillStyle = vgrad(c, -256, 256, '#2f9ff0', '#6fd0ff', '#d3f5ff'); c.fillRect(-256, -256, 512, 512);
  c.save(); c.scale(k, k); c.translate(0, -18);
  ['#ff5d73', '#ff9b38', '#ffe45c', '#5fce62', '#46a6f5', '#8f6cf5'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 22; c.beginPath(); c.arc(0, 128, 266 - i * 20, Math.PI, TAU); c.stroke(); });
  for (const s of [-1, 1]) for (const [x, y, r] of [[262, 132, 40], [216, 112, 58], [160, 134, 46]]) circ(c, x * s, y, r, '#ffffff');
  const P = pen(c);
  P.p('M -190 126 C -180 196 -108 220 -66 254 C -36 280 34 282 62 254 C 104 216 180 196 190 126 Z', '#e6ad6c', { k: 1.4 });
  P.fe(-84, 192, 22, 10, 'rgba(150,80,30,.25)').fe(72, 208, 28, 11, 'rgba(150,80,30,.25)').fe(2, 242, 20, 8, 'rgba(150,80,30,.25)');
  P.p('M -210 128 C -206 88 -120 70 0 70 C 120 70 206 88 210 128 Z', '#8be57a', { k: 1.2 });
  tree(c, -156, 108, .52, 0, '#3fb56a'); bloom(c, 166, 92, 1.7, '#ff8fbe'); bloom(c, 196, 110, 1.3, '#ffffff'); bloom(c, 134, 108, 1.2, '#ffd23b');
  head(c, 'bear', 0, 46, 2.06, { t: 0, mood: 'joy' });
  P.p('M -210 122 C -150 108 -100 118 -60 114 C -20 110 20 110 60 114 C 100 118 150 108 210 122 C 212 148 186 158 164 148 C 146 172 116 172 100 152 C 80 176 46 176 30 154 C 10 178 -28 176 -42 154 C -60 174 -92 172 -108 152 C -126 170 -156 168 -166 148 C -188 158 -212 148 -210 122 Z', '#6fd35f', { k: 1.4 });
  for (const x of [-82, 82]) { P.e(x, 118, 30, 23, '#b0703f', { k: 1.2 }); for (const d of [-13, 0, 13]) P.fe(x + d, 129, 3.4, 7, 'rgba(70,30,10,.28)'); }
  c.save(); c.translate(150, -150); c.rotate(.22); clay(c, starPath(0, 0, 56, 5, .56), '#ffd43b', [-56, -56, 112, 112], { d: 5 }); c.restore();
  c.restore();
}
function icon(px, k, round) {
  const old = pxScale(); setPx(Math.max(1, px / 512 * 2)); const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d'); c.scale(px / 512, px / 512); c.translate(256, 256);
  if (round) { const r = 112; c.beginPath(); c.moveTo(-256 + r, -256); c.arcTo(256, -256, 256, 256, r); c.arcTo(256, 256, -256, 256, r); c.arcTo(-256, 256, -256, -256, r); c.arcTo(-256, -256, 256, -256, r); c.closePath(); c.clip(); }
  picture(c, k); setPx(old); return cv;
}
export const LIST = [['icon-180', 180, .9, 0], ['icon-192', 192, .9, 1], ['icon-512', 512, .9, 1], ['maskable-512', 512, .74, 0]];
export async function make() {
  clock.t = .5; const out = [];
  for (const [name, px, k, round] of LIST) { const b = await new Promise(r => icon(px, k, round).toBlob(r, 'image/png')); await fetch('/__save?name=' + name + '.png', { method: 'POST', body: b }); out.push(name + ' ' + Math.round(b.size / 1024) + ' KB'); }
  return out;
}
