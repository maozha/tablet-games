// Wonder Islands: start here.
import * as engine from './core/engine.js';
import { unlock, loadVoice } from './core/audio.js';
import { home, goHome } from './home.js';
import { watchTime } from './playtime.js';
import { saveOffline, isAndroid } from './pwa.js';
import './core/ui.js';
import './core/party.js';

const DEV = location.port === '8377'; // the development server (tools/devserver.py)
engine.onFirstTouch(unlock);
engine.start(document.getElementById('stage'));
loadVoice();
watchTime(home);
engine.setScene(home(), 'home');

// If something ever goes wrong inside a game, take the child back to the islands instead of freezing.
if (!DEV) engine.hooks.crash = (e, n) => { console.error(e); if (n === 3) engine.setScene(home(), 'home'); };
// Android's back button: from a game to the islands, not out of the app.
if (isAndroid) {
  let on = false; engine.onFirstTouch(() => { if (!on) { on = true; history.pushState({ play: 1 }, ''); } });
  window.addEventListener('popstate', () => { on = false; if (engine.stage.name !== 'home' && engine.stage.name !== 'rest') goHome(); });
}
if (DEV) import('./dev.js'); else saveOffline();
