// Only loaded from the development server: shows errors on the page and lets the automated play-tests drive the games (window.WI).
import * as engine from './core/engine.js';
import { fx, ui } from './core/ui.js';
import * as audio from './core/audio.js';
import * as draw from './core/draw.js';
import * as critters from './core/critters.js';
import * as props from './core/props.js';
import * as scenery from './core/scenery.js';
import { store, settings } from './core/store.js';
import * as homes from './home.js';
import * as time from './playtime.js';
import { pwa } from './pwa.js';

const oops = s => { const o = document.getElementById('oops'); o.style.display = 'block'; o.textContent += s + '\n'; };
window.addEventListener('error', e => oops(e.message + '\n' + (e.filename || '') + ':' + e.lineno));
window.addEventListener('unhandledrejection', e => oops('Promise: ' + (e.reason && e.reason.stack || e.reason)));
window.WI = Object.assign({ engine, fx, ui, draw, critters, props, scenery, audio, store, settings, homes, time, pwa, async open(id) { const m = await import('./games/' + id + '.js'); engine.setScene(m.start(homes.goHome), id); return m; } }, engine.drive);
const h = location.hash.slice(1); if (h) window.WI.open(h);
