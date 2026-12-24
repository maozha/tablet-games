// The page for grown-ups: installing, sound, play time, what every game practises. A normal web page on top of the games.
import { settings, store } from './core/store.js';
import { saveAudioSettings, say } from './core/audio.js';
import { pwa, install, installed, isApple, isAndroid, saveOffline } from './pwa.js';
import { restart, leftMinutes } from './playtime.js';

const CSS = `
.page{position:fixed;inset:0;z-index:10;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;background:#fff6e6;color:#2b2550;font:400 17px/1.5 ui-rounded,"SF Pro Rounded",Nunito,"Segoe UI",Roboto,system-ui,sans-serif;padding:max(20px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));box-sizing:border-box}
.page *{box-sizing:border-box}.page .in{max-width:1080px;margin:0 auto}
.page header{display:flex;align-items:center;gap:16px;margin:4px 0 18px}.page h1{font-size:30px;line-height:1.15;margin:0;flex:1}.page h2{font-size:20px;margin:0 0 6px}.page p{margin:0 0 10px}.page small{color:#6b6590;font-size:15px}
.page .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start}.page .stack{display:grid;gap:16px}@media (max-width:760px){.page .cols{grid-template-columns:1fr}}
.page section{background:#fff;border-radius:22px;padding:18px 20px;box-shadow:0 3px 0 #eadfc8}
.page button{font:inherit;font-weight:700;border:0;border-radius:999px;padding:12px 22px;min-height:48px;background:#5a48c9;color:#fff;cursor:pointer}.page button:focus-visible{outline:4px solid #ffb52e;outline-offset:2px}.page button.soft{background:#ece8ff;color:#3b2f94}.page button.red{background:#ffe3e3;color:#a11d32}
.page .row{display:flex;align-items:center;gap:14px;padding:9px 0;border-top:1px solid #f1eadb}.page .row:first-of-type{border-top:0}.page .row>div{flex:1}.page .row b{display:block;font-weight:700}
.page .sw{flex:none;width:66px;min-height:38px;height:38px;padding:0;background:#c9c5dc;position:relative;transition:background .15s}.page .sw::after{content:"";position:absolute;left:4px;top:4px;width:30px;height:30px;border-radius:50%;background:#fff;transition:left .15s}.page .sw[aria-checked=true]{background:#2f9e5a}.page .sw[aria-checked=true]::after{left:32px}
.page .seg{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.page .seg button{padding:8px 16px;background:#ece8ff;color:#3b2f94}.page .seg button[aria-pressed=true]{background:#5a48c9;color:#fff}
.page .state{display:flex;gap:12px;align-items:center;border-radius:16px;padding:12px 14px;margin:8px 0 12px;background:#fff3d1;font-weight:700}.page .state.ok{background:#dcf5e3;color:#14592f}.page .state.bad{background:#ffe3e3;color:#8a1730}.page .dot{flex:none;width:26px;height:26px;border-radius:50%;background:#e8a80c}.page .ok .dot{background:#2f9e5a}.page .bad .dot{background:#cf3550}
.page ol{margin:6px 0 10px;padding-left:24px}.page li{margin:4px 0}
.page .bar{height:10px;border-radius:9px;background:#f4e2ae;overflow:hidden;margin-top:6px}.page .bar i{display:block;height:100%;background:#e8a80c;width:0}
.page .g{display:grid;grid-template-columns:14px 1fr auto;gap:0 12px;padding:9px 0;border-top:1px solid #f1eadb;align-items:center}.page .g:first-of-type{border-top:0}.page .g i{width:14px;height:36px;border-radius:7px;grid-row:span 2}.page .g b{line-height:1.25}.page .g span{color:#6b6590;font-size:15px;grid-column:2}.page .g em{font-style:normal;font-weight:700;color:#3b2f94;grid-row:1;grid-column:3}`;
const el = (tag, attrs, ...kids) => { const n = document.createElement(tag); for (const k in attrs || {}) { if (k === 'on') n.addEventListener('click', attrs.on); else if (attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k]); } for (const c of kids.flat ? kids.flat() : [].concat(...kids)) if (c !== null && c !== undefined) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); return n; };
export const opened = () => !!document.querySelector('.page');

export function openGrownups(games, changed) {
  if (opened()) return; if (!document.getElementById('pagecss')) { const s = document.createElement('style'); s.id = 'pagecss'; s.textContent = CSS; document.head.appendChild(s); }
  const save = () => { saveAudioSettings(); if (changed) changed(); };
  const flip = (key, label, note, then) => { const b = el('button', { class: 'sw', role: 'switch', 'aria-checked': String(!!settings[key]), 'aria-label': label, on: () => { settings[key] = !settings[key]; b.setAttribute('aria-checked', String(settings[key])); save(); if (then) then(); } }); return el('div', { class: 'row' }, el('div', null, el('b', null, label), note ? el('small', null, note) : null), b); };
  const close = () => { pwa.change = pwa.change.filter(f => f !== paint); page.remove(); };

  // ---- offline
  const offline = el('section', { 'aria-live': 'polite' });
  function paint() {
    const kids = [el('h2', null, 'Play with no internet')], s = pwa.state;
    if (s === 'ready') kids.push(el('div', { class: 'state ok' }, el('span', { class: 'dot' }), el('div', null, 'Everything is saved. Ready to play offline.')));
    else if (s === 'saving') { const pc = pwa.total ? Math.round(pwa.done / pwa.total * 100) : 0, i = el('i'); i.style.width = pc + '%'; kids.push(el('div', { class: 'state' }, el('span', { class: 'dot' }), el('div', { style: 'flex:1' }, 'Saving the games on this tablet: ' + pc + '%', el('div', { class: 'bar' }, i)))); }
    else if (s === 'failed') kids.push(el('div', { class: 'state bad' }, el('span', { class: 'dot' }), el('div', null, 'Not everything is saved yet. Connect to the internet, then try again.')), el('button', { on: () => saveOffline() }, 'Try again'));
    else kids.push(el('div', { class: 'state' }, el('span', { class: 'dot' }), el('div', null, 'This browser cannot save the games. Use Safari on an iPad, or Chrome on an Android tablet.')));
    if (installed()) kids.push(el('p', null, 'You opened the installed app. ' + (s === 'ready' ? 'You can turn the internet off now.' : 'Keep it open until the line above turns green.')));
    else {
      if (pwa.prompt) kids.push(el('p', null, el('button', { on: async () => { await install(); paint(); } }, 'Install on this tablet')), el('small', null, 'Then open the new Wonder Islands icon once while the tablet is still online.'));
      else if (isApple) kids.push(el('b', null, 'Install on this iPad'), el('ol', null, el('li', null, 'Open this page in Safari.'), el('li', null, 'Tap the Share button, then “Add to Home Screen”, then “Add”.'), el('li', null, 'Open the new Wonder Islands icon once while the iPad is still online. Hold the gear again and wait for the green line.')));
      else if (isAndroid) kids.push(el('b', null, 'Install on this tablet'), el('ol', null, el('li', null, 'Open this page in Chrome.'), el('li', null, 'Tap the three dots at the top, then “Add to Home screen” or “Install app”.'), el('li', null, 'Open the new Wonder Islands icon once while the tablet is still online.')));
      else kids.push(el('p', null, 'On the tablet, open this page in Safari (iPad) or Chrome (Android) and add it to the home screen. Open the new icon once while the tablet is still online.'));
    }
    if (pwa.version) kids.push(el('small', null, 'Version ' + pwa.version + ', ' + pwa.files + ' files, ' + (pwa.bytes / 1048576).toFixed(1) + ' MB'));
    offline.replaceChildren ? offline.replaceChildren(...kids) : (offline.textContent = '', kids.forEach(k => offline.appendChild(k)));
  }
  pwa.change.push(paint); paint();

  // ---- sound
  const tablet = 'speechSynthesis' in window;
  const sound = el('section', null, el('h2', null, 'Sound and words'), flip('music', 'Music'), flip('sfx', 'Sound effects'), flip('voice', 'Storyteller', 'Reads every task aloud. Children who cannot read yet need this.'), flip('words', 'Words on the screen', 'Shows what the storyteller says.'), tablet ? flip('tablet', 'Use this tablet’s own voice', 'If you prefer it to the recorded one.', () => say('Welcome to Wonder Islands! Tap an island to play.')) : null);

  // ---- time
  const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Play time' }), left = el('small'), times = [0, 15, 20, 30, 45, 60];
  const paintTime = () => { Array.from(seg.children).forEach((b, i) => b.setAttribute('aria-pressed', String(settings.limit === times[i]))); left.textContent = settings.limit ? 'About ' + leftMinutes() + ' minutes left today. A break of 40 minutes starts the time again.' : 'No limit is set.'; };
  times.forEach(m => seg.appendChild(el('button', { on: () => { settings.limit = m; restart(); save(); paintTime(); } }, m ? m + ' min' : 'No limit'))); paintTime();
  const time = el('section', null, el('h2', null, 'Play time'), el('p', null, 'When time is up, the animals go to sleep. This waits for the end of a level, so nothing stops in the middle.'), seg, left);

  // ---- games
  const learn = el('section', null, el('h2', null, 'What each game practises'), games.map(g => { const i = el('i'); i.style.background = g.col; return el('div', { class: 'g' }, i, el('b', null, g.name), g.total ? el('em', null, g.done() + ' of ' + g.total) : null, el('span', null, g.skill)); }));

  // ---- levels
  let sure = false; const wipe = el('button', { class: 'red', on: () => { if (!sure) { sure = true; wipe.textContent = 'Tap again to erase all progress'; setTimeout(() => { sure = false; wipe.textContent = 'Start all games again'; }, 5000); return; } sure = false; store.clear(); restart(); wipe.textContent = 'Done. All games start again.'; if (changed) changed(); Array.from(learn.querySelectorAll('em')).forEach((e, i) => { const g = games.filter(q => q.total)[i]; e.textContent = g.done() + ' of ' + g.total; }); } }, 'Start all games again');
  const levels = el('section', null, el('h2', null, 'Levels'), flip('open', 'Open every level', 'Normally the next two levels are open.'), el('p', null, el('small', null, 'Erases stars, pictures and saved builds on this tablet.')), wipe);
  const lock = el('section', null, el('h2', null, 'Keep small fingers inside the game'), el('p', null, isAndroid ? 'Android can lock the screen to one app. Look for “App pinning” in the tablet’s settings.' : isApple ? 'The iPad can lock the screen to one app. Look for “Guided Access” in Settings, under Accessibility.' : 'Tablets can lock the screen to one app: “Guided Access” on an iPad, “App pinning” on Android.'), el('p', null, 'If there is no sound on an iPad, check that Silent Mode is off.'), el('small', null, 'No adverts, no purchases, no accounts. Progress is kept only on this tablet and is never sent anywhere.'));
  const back = el('button', { on: close }, 'Back to the islands');
  const page = el('div', { class: 'page', role: 'dialog', 'aria-label': 'For grown-ups' }, el('div', { class: 'in' }, el('header', null, el('h1', null, 'For grown-ups'), back), el('div', { class: 'cols' }, el('div', { class: 'stack' }, offline, time, levels), el('div', { class: 'stack' }, sound, learn, lock))));
  document.body.appendChild(page); back.focus({ preventScroll: true }); return page;
}
