// Collects every line the storyteller can say, for recording the voice pack again after texts were added or changed.
// With the development server running, in the browser console of http://localhost:8377/ :
//   (await import('/tools/lines.js')).collect()     -> .dev/lines.json, then copy it to tools/voice/lines.json
import * as home from '../js/home.js';
import * as time from '../js/playtime.js';
import * as gear from '../js/core/gear.js';
import { phonemes } from '../js/games/monster.js';

export async function collect(name) {
  const lines = [], seen = {}, add = (list, id) => { for (const s of list || []) if (s && !seen[s]) { seen[s] = 1; lines.push([s, id]); } };
  for (const g of home.GAMES) add(g.m.lines(), g.id);
  add(gear.lines(), 'home'); add(home.lines(), 'home'); add(time.lines(), 'home');
  await fetch('/__save?name=' + (name || 'lines.json'), { method: 'POST', body: JSON.stringify({ lines, phonemes: phonemes() }) });
  return lines.length + ' lines and ' + phonemes().length + ' letter sounds saved in .dev/' + (name || 'lines.json');
}
