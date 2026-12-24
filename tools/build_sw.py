"""Writes sw.js, the part that saves every file on the tablet so the games work with no internet.

  python tools/build_sw.py           after ANY change to the games, before publishing
  python tools/build_sw.py --check   only tells whether sw.js is up to date

Each file is saved together with its checksum. A tablet that already has the games downloads only the files that
changed, checks them, and starts the new version the next time the app is opened. If something goes wrong on the way
(no internet, a file that is not published yet) it simply keeps playing the version it has.
"""
import glob, hashlib, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
names = ['index.html', 'manifest.webmanifest']
for pat in ('assets/icons/*.png', 'assets/voice/*', 'js/**/*.js'):
    names += [os.path.relpath(p, ROOT).replace('\\', '/') for p in glob.glob(os.path.join(ROOT, pat), recursive=True)]
names = sorted(n for n in set(names) if n != 'js/dev.js')

files = {}
for n in names:
    b = open(os.path.join(ROOT, n), 'rb').read()
    if not n.endswith(('.png', '.bin')) and b'\r\n' in b: raise SystemExit(n + ' has Windows line ends; save it with plain \\n ones, or its checksum will not match on GitHub')
    files[n] = [hashlib.sha256(b).hexdigest()[:16], len(b)]

CODE = r"""// Made by tools/build_sw.py. Do not change by hand.
// Saves every file of the games on the tablet, then serves them from there: no internet needed.
const VERSION = '@VERSION@', BYTES = @BYTES@;
const FILES = @FILES@; // name: [checksum, size]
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
"""
version = hashlib.sha256((CODE + json.dumps(files, sort_keys=True)).encode()).hexdigest()[:8]; total = sum(v[1] for v in files.values())
table = '{\n' + ',\n'.join('  %s: %s' % (json.dumps(n), json.dumps(files[n])) for n in names) + '\n}'
out = CODE.replace('@VERSION@', version).replace('@BYTES@', str(total)).replace('@FILES@', table); path = os.path.join(ROOT, 'sw.js')
now = open(path, encoding='utf-8', newline='').read() if os.path.exists(path) else ''
if '--check' in sys.argv:
    print('sw.js is up to date' if now == out else 'sw.js is OLD: run python tools/build_sw.py'); sys.exit(0 if now == out else 1)
open(path, 'w', encoding='utf-8', newline='\n').write(out); print('version %s, %d files, %.2f MB' % (version, len(names), total / 1048576))
