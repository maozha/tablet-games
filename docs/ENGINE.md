# How Wonder Islands is built

One web page, plain JavaScript modules, no libraries. The browser draws everything on one canvas, 60 times a second. There are no picture or sound files except the app icons and the storyteller's voice.

## Where things are

| Path | What it does |
|---|---|
| `index.html`, `js/main.js` | Start-up |
| `js/home.js` | The ten islands, and `GAMES`: name, colours, number of levels and what each game practises |
| `js/grownups.js`, `js/playtime.js`, `js/pwa.js` | Page for grown-ups, play-time limit, installing and saving for offline |
| `js/games/*.js` | One file per game: `town`, `school`, `bricks`, `penguins`, `train`, `robot`, `monster`, `roly`, `leaf`, `workshop` |
| `js/core/engine.js` | Frame loop, screen fitting, touch, tweens, timers, changing scenes |
| `js/core/draw.js` | Shapes with soft "clay" shading, sprite cache, the hand-made rounded font |
| `js/core/critters.js`, `cast.js`, `props.js`, `pics.js`, `scenery.js` | Animals, other characters, objects, pictures by name, landscapes |
| `js/core/ui.js`, `levels.js`, `store.js` | Buttons, hint hand, end-of-level card, effects; level map; saved progress |
| `js/core/audio.js` | Sound effects and music made with WebAudio, and playback of the voice pack |
| `js/core/physics.js`, `gl.js` | 2D physics for Roly and the Workshop; WebGL renderer for the bricks |
| `sw.js` | Saves all files on the tablet. **Generated**, never edit it by hand |
| `tools/` | Development server, tests, icons, voice recording |
| `js/dev.js` | Loaded only from the development server: shows errors on the page and gives tests the `WI` object |

## A scene

Everything on screen is a scene: an object with any of these functions.

```js
{
  enter() {},          // it appears
  update(dt) {},       // every frame, dt in seconds
  draw(c, t) {},       // every frame, c = canvas context
  down(p) {}, move(p) {}, up(p) {},   // a finger, p.id, p.x, p.y
  resize() {}, exit() {}
}
```

`go(() => nextScene)` changes the scene with a wipe. Tweens and timers of the old scene stop by themselves.

The stage is always 1200 × 800 units and always fully visible. `view` is the bigger area that is really on screen (`view.x`, `view.y`, `view.r`, `view.b`): backgrounds fill it, and buttons in the corners are placed from it.

Every game exports `ID`, `start(home)` and `lines()`, the list of everything the storyteller can say in it.

Keep to JavaScript that older tablets know: no `?.`, no `??`, no class fields, no `ctx.roundRect`, no `ctx.filter`.

## Changing something

1. Start the server: `python tools/devserver.py`, then open http://localhost:8377/. Add `#roly` (or another file name from `js/games`) to jump into a game.
2. Change the code and reload the page.
3. Run `python tools/build_sw.py`. It writes the checksum of every file into `sw.js`. Do this last: any later change makes it outdated. `--check` tells you whether it is current.
4. Commit and push. Tablets fetch only the files that changed, check them, and start the new version the next time the app is opened. If the connection breaks, they keep the version they have.

Text files must have plain `\n` line ends, or the checksums will not match what GitHub serves. `.gitattributes` and `build_sw.py` take care of that.

## The automatic play-test

In the browser console of the development page:

```js
const T = await import('/tools/playtest.js');
await T.run();                  // plays every level of every game; or T.run(['roly', 'leaf'])
T.summary();                    // levels that could not be finished, spoken lines missing from the voice pack
await T.mash(60);               // three fingers at random on every screen for 60 seconds of play time
await T.messy('leaf');          // a random mess first, then the level must still be possible to finish
```

It uses the same taps and drags as a child would. Scenes offer a `test` object with what the tester needs to know, such as the solution.

## The storyteller

Every sentence is recorded in advance: `assets/voice/voice.bin` holds all clips, `index.json` says where each one is. If a sentence has no clip, the tablet's own voice reads it, where there is one.

After adding or changing texts (Windows 10 or 11, Python with numpy and scipy, and ffmpeg):

1. In the browser console: `(await import('/tools/lines.js')).collect()`
2. Copy `.dev/lines.json` to `tools/voice/lines.json`.
3. `python tools/check_lines.py` lists sentences in the code that are missing from the list.
4. `python tools/voice/build_voice.py` records what is new or changed and writes the voice pack.
5. `python tools/voice/check_voice.py` lets Windows speech recognition listen to every clip and lists the ones it did not understand.

For another narrator, put your own `.wav` files into the `raw` folder of the work folder under the same names and run `build_voice.py --pack`.

## Icons

`(await import('/tools/icons.js')).make()` draws the app icons from the game's own art into `.dev/`. Copy them to `assets/icons/`.
