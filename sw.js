// Made by tools/build_sw.py. Do not change by hand.
// Saves every file of the games on the tablet, then serves them from there: no internet needed.
const VERSION = '9f81ebec', BYTES = 8970375;
const FILES = {
  "assets/icons/icon-180.png": ["0ee5171368c8e00e", 26689],
  "assets/icons/icon-192.png": ["35d361d9bbd2801d", 30633],
  "assets/icons/icon-512.png": ["8375acf68b0b8476", 123866],
  "assets/icons/maskable-512.png": ["9a92efb3ff1cde0f", 102496],
  "assets/voice/index.json": ["814d69c1ba7db010", 44154],
  "assets/voice/voice.bin": ["616627ddd3b8fd5c", 7848960],
  "index.html": ["1888313a54bc89c2", 1553],
  "js/core/audio.js": ["321bfcd3d280d845", 26229],
  "js/core/cast.js": ["6d8c078ab8ec8328", 24492],
  "js/core/critters.js": ["8703c2c079d4f38c", 40051],
  "js/core/draw.js": ["cfdd7dbad7abc94a", 20595],
  "js/core/engine.js": ["54c67d2e7886fec4", 11466],
  "js/core/gear.js": ["644442869607bed4", 10999],
  "js/core/gl.js": ["09189f22df5cc3be", 19879],
  "js/core/levels.js": ["3b509e65658725ce", 8247],
  "js/core/party.js": ["546bebaf42ed6260", 10732],
  "js/core/physics.js": ["654f07c3d466f59a", 14172],
  "js/core/pics.js": ["e012db7a17145376", 1436],
  "js/core/props.js": ["73abfc7410716166", 54123],
  "js/core/scenery.js": ["c9567f966b173418", 8052],
  "js/core/store.js": ["a89c6c4ad260db21", 840],
  "js/core/ui.js": ["fdac1434a65569a9", 22884],
  "js/games/bricks.js": ["255b205202ca4ed6", 56052],
  "js/games/leaf.js": ["30c47cc97217f464", 38710],
  "js/games/monster.js": ["504c2306e5a3f2a9", 38196],
  "js/games/penguins.js": ["5c84942fb403d4c3", 26451],
  "js/games/robot.js": ["610568264c7f7119", 36829],
  "js/games/roly.js": ["84b6ab77d74ba748", 33027],
  "js/games/school.js": ["0a675b95550217e6", 59283],
  "js/games/town.js": ["a292b6d2550da4d9", 76581],
  "js/games/train.js": ["3e7f67c8d71a3f72", 50898],
  "js/games/workshop.js": ["668addf8cf2ebd24", 58786],
  "js/grownups.js": ["a60121cd9497ab2f", 11137],
  "js/home.js": ["cd74eac081f7269b", 22217],
  "js/main.js": ["65211b963a03c440", 1143],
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
