// Progress and settings, kept on the tablet only (never sent anywhere).
const KEY = 'wonder-islands-1';
let data = { games: {}, set: {} };
try { const raw = localStorage.getItem(KEY); if (raw) data = Object.assign(data, JSON.parse(raw)); } catch (e) { /* private mode: play without saving */ }
const defaults = { music: true, sfx: true, voice: true, words: true, tablet: false, open: false, limit: 0 };
export const settings = Object.assign({}, defaults, data.set);
function write() { data.set = settings; try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; } }
export const store = {
  get(id, fallback) { return data.games[id] === undefined ? fallback : data.games[id]; },
  set(id, v) { data.games[id] = v; return write(); },
  saveSettings: write,
  clear() { data.games = {}; write(); }
};
