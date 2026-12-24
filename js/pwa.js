// Installing on the tablet, and saving every file so the games work with no internet at all.
export const pwa = { state: 'none', done: 0, total: 0, version: '', bytes: 0, files: 0, prompt: null, change: [] };
// state: none (this browser cannot save web apps), saving, ready, failed
const said = () => { for (const f of pwa.change) f(pwa); };
const set = o => { Object.assign(pwa, o); said(); };
const ua = navigator.userAgent || '';
export const isApple = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/i.test(ua);
export const installed = () => navigator.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => window.matchMedia && matchMedia('(display-mode: ' + m + ')').matches);
let reg = null;
function watch(w) { if (w) w.addEventListener('statechange', () => { if (w.state === 'redundant' && !(reg && reg.active)) set({ state: 'failed' }); }); }
export async function saveOffline() {
  if (!('serviceWorker' in navigator) || !window.caches) return;
  if (pwa.state !== 'ready') set({ state: 'saving' });
  try {
    if (!reg) navigator.serviceWorker.addEventListener('message', e => { const m = e.data || {}; if (m.t === 'save' && pwa.state !== 'ready') set({ state: 'saving', done: m.done, total: m.total }); if (m.t === 'ready') set({ state: 'ready', version: m.version, bytes: m.bytes, files: m.files }); if (m.t === 'failed' && pwa.state !== 'ready') set({ state: 'failed' }); });
    reg = await navigator.serviceWorker.register('sw.js'); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
    const ok = await navigator.serviceWorker.ready; if (ok.active) ok.active.postMessage({ t: 'check' });
  } catch (e) { if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ t: 'check' }); else set({ state: 'failed' }); }
  // Ask the browser never to clear our files to make room for others.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); set({ prompt: e }); });
window.addEventListener('appinstalled', () => set({ prompt: null }));
export async function install() { const p = pwa.prompt; if (!p) return false; set({ prompt: null }); p.prompt(); try { return (await p.userChoice).outcome === 'accepted'; } catch (e) { return false; } }
