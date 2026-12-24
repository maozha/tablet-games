// Made by tools/build_sw.py. Do not change by hand.
// Saves every file of the games on the tablet, then serves them from there: no internet needed.
const VERSION = '920ceb7b', BYTES = 8897961;
const FILES = {
  "assets/icons/icon-180.png": ["0ee5171368c8e00e", 26689],
  "assets/icons/icon-192.png": ["35d361d9bbd2801d", 30633],
  "assets/icons/icon-512.png": ["8375acf68b0b8476", 123866],
  "assets/icons/maskable-512.png": ["9a92efb3ff1cde0f", 102496],
  "assets/voice/index.json": ["cc9228e4bc2dd66c", 43538],
  "assets/voice/voice.bin": ["d33edf8dce9761d4", 7851420],
  "index.html": ["1888313a54bc89c2", 1553],
  "js/core/audio.js": ["877ead959a663323", 26010],
  "js/core/cast.js": ["22bbde5d888149e2", 12860],
  "js/core/critters.js": ["6adaaa33ba57eafb", 21930],
  "js/core/draw.js": ["8c91b0538ca6c448", 20163],
  "js/core/engine.js": ["0efaaf6dc9cc9983", 11270],
  "js/core/gl.js": ["14dc2e4c4731cfa6", 19548],
  "js/core/levels.js": ["55cdd67352087ae3", 4101],
  "js/core/physics.js": ["654f07c3d466f59a", 14172],
  "js/core/pics.js": ["e012db7a17145376", 1436],
  "js/core/props.js": ["95174aefac59de8a", 52145],
  "js/core/scenery.js": ["c9567f966b173418", 8052],
  "js/core/store.js": ["a89c6c4ad260db21", 840],
  "js/core/ui.js": ["d003857f3f74fe43", 21302],
  "js/games/bricks.js": ["6aa3a41b58aba5ab", 54265],
  "js/games/leaf.js": ["2d3b5c54b935bd53", 34965],
  "js/games/monster.js": ["658fef2994ba2e26", 38154],
  "js/games/penguins.js": ["ab6a7d3270f1c2c1", 25753],
  "js/games/robot.js": ["414f3f280fa32ec4", 36568],
  "js/games/roly.js": ["9116dd476a856ce8", 31395],
  "js/games/school.js": ["ce91a9e501d78766", 57825],
  "js/games/town.js": ["a292b6d2550da4d9", 76581],
  "js/games/train.js": ["3a5329665a9082ae", 48470],
  "js/games/workshop.js": ["3828578b2dd170c8", 58597],
  "js/grownups.js": ["85ca6e0a2ddc459d", 11114],
  "js/home.js": ["42451a1ace91b92b", 20616],
  "js/main.js": ["abafe05f3f38c19c", 1117],
  "js/playtime.js": ["ff865fea39348f80", 4503],
  "js/pwa.js": ["3b2bb35112b1f08c", 2438],
  "manifest.webmanifest": ["03a3413e3cacaedc", 1576]
}; // name: [checksum, size]
const PRE = 'wonder-islands-', NAME = PRE + VERSION, ROOT = new URL('./', self.location).pathname, LIST = Object.keys(FILES);
const key = f => ROOT + f + '?v=' + FILES[f][0];
const ready = () => ({ t: 'ready', version: VERSION, bytes: BYTES, files: LIST.length });
async function tell(m) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(m); }

async function read(r, on) {
  if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); on(b.byteLength); return b; }
  const from = r.body.getReader(), parts = []; let n = 0, at = 0;
  for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; on(value.length); }
  const all = new Uint8Array(n); for (const p of parts) { all.set(p, at); at += p.length; } return all.buffer;
}
const sum = async b => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b))).map(x => ('0' + x.toString(16)).slice(-2)).join('').slice(0, 16);
async function saveOne(cache, f, on) {
  const old = await caches.match(key(f)); if (old) { await cache.put(key(f), old); on(FILES[f][1]); return; } // the same file from the version before
  const r = await fetch(key(f), { cache: 'reload' }); if (!r.ok) throw new Error(f + ': ' + r.status);
  const b = await read(r, on); if (await sum(b) !== FILES[f][0]) throw new Error(f + ': not the right version yet');
  await cache.put(key(f), new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
}
let busy = null;
function saveAll() {
  if (!busy) busy = (async () => {
    const cache = await caches.open(NAME), have = (await cache.keys()).map(r => { const u = new URL(r.url); return u.pathname + u.search; });
    const need = LIST.filter(f => have.indexOf(key(f)) < 0); let left = need.reduce((n, f) => n + FILES[f][1], 0), at = 0, last = 0;
    const on = n => { left -= n; const now = Date.now(); if (now - last > 120) { last = now; tell({ t: 'save', done: BYTES - Math.max(0, left), total: BYTES }); } };
    const some = async () => { while (at < need.length) await saveOne(cache, need[at++], on); };
    await Promise.all([some(), some(), some(), some(), some(), some()]);
  })().then(() => { busy = null; }, e => { busy = null; throw e; });
  return busy;
}

self.addEventListener('install', e => e.waitUntil(saveAll().catch(async err => { await tell({ t: 'failed', why: String(err) }); throw err; })));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.indexOf(PRE) === 0 && k !== NAME) await caches.delete(k);
  await self.clients.claim(); await tell(ready());
})()));
self.addEventListener('message', e => { if (e.data && e.data.t === 'check') e.waitUntil(saveAll().then(() => tell(ready()), err => tell({ t: 'failed', why: String(err) }))); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf(ROOT) !== 0) return;
  const f = u.pathname.slice(ROOT.length) || 'index.html'; if (!FILES[f]) return; // anything that is not part of the games
  e.respondWith(caches.open(NAME).then(c => c.match(key(f))).then(saved => saved || fetch(r)));
});
