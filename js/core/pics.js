// One way to draw "a picture of something", whether it is an animal or an object.
import { pen, INK } from './draw.js';
import { SPECIES, head } from './critters.js';
import { PICS, prop, shadowProp, sticker } from './props.js';

export const isBeast = n => Object.prototype.hasOwnProperty.call(SPECIES, n);
export function pic(c, name, x, y, size, o) {
  o = o || {};
  if (isBeast(name)) head(c, name, x, y + size * (name === 'bunny' || name === 'giraffe' ? .16 : .05), size / 128, o); else prop(c, name, x, y, size, o.rot || 0);
}
const art = name => q => (isBeast(name) ? head(q, name, 0, name === 'bunny' ? 14 : 5, .78, {}) : PICS[name](pen(q)));
export const shadowPic = (c, name, x, y, size, col) => shadowProp(c, art(name), name, x, y, size, col || INK);
export const stickerPic = (c, name, x, y, size, rot) => sticker(c, art(name), name, x, y, size, rot || 0);
const AN = { apple: 'an ', orange: 'an ', egg: 'an ', elephant: 'an ', owl: 'an ', octopus: 'an ', umbrella: 'an ', icecream: 'an ', igloo: 'an ', acorn: 'an ', ant: 'an ', alien: 'an ', anchor: 'an ' };
const NICE = { icecream: 'ice cream', friedegg: 'fried egg', rubberduck: 'rubber duck', tooth: 'tooth', wateringcan: 'watering can', doghouse: 'dog house', chick: 'chick', raincloud: 'rain cloud', sunhat: 'sun hat', beachball: 'beach ball', ufo: 'flying saucer' };
export const nameOf = n => NICE[n] || n;
export const aName = n => (AN[n] || 'a ') + nameOf(n);
