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
| `js/core/ui.js`, `levels.js`, `store.js` | Buttons, hint hand, effects; level map; saved progress |
| `js/core/party.js`, `gear.js` | The party after every level; the presents the heroes get and wear |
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

## Heroes, presents and parties

While a child is thinking, the screen stays calm. The big moments come at fixed points, never by chance:

- **After every level**: `party()` in `js/core/party.js`. The hero dances on a stage, fireworks go up behind, and there are balloons to pop. Then the child decides: next, again, or the map.
- **Presents**: after the third level, half-way, and after the last level the hero unwraps something to wear for good. `GIFTS` in `js/core/gear.js` says who gets what. `gearOf(id)` lists what the hero of a game owns, and every hero painter takes that list as the option `gear`.
- **The map**: the hero walks to the next station and the finished part of the path turns golden.
- **The islands**: `grown()` in `js/home.js` adds flowers, a tree, a flag, lights, balloons and at last a rainbow, the further a game is played.

How many presents a hero has is saved as `gifts` (0 to 3) in the progress of the game.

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

The voices do not belong to anybody. They were made up with [Ming-3.0-tts](https://github.com/inclusionAI/Ming-3.0-tts), an open speech model with the MIT licence, from a description in words: "a woman of about forty, warm, like a mother telling her child a story". One sample recording of each voice is in `tools/voice/voices`, and every line is spoken in the voice of its sample. The model copies the pace of the sample as well, so the storyteller has two: `storyteller.flac` gives the voice, `storyteller-calm.flac` the calm pace. Another open model, [Whisper](https://github.com/openai/whisper), listens to every recording. What it does not understand is recorded again.

After adding or changing texts:

1. In the browser console: `(await import('/tools/lines.js')).collect()`
2. `python tools/check_lines.py` lists sentences in the code that are missing from the list.
3. Copy `.dev/lines.json` to `tools/voice/lines.json`.
4. `python tools/voice/build_voice.py` records what is new or changed, listens to it, and writes the voice pack. At the end it lists the lines to check by ear.

| File in `tools/voice` | What it does |
|---|---|
| `build_voice.py` | The whole chain: record, listen, choose the best take, pack |
| `speak_ming.py` | Speaks a list of texts, twelve at a time |
| `listen.py` | Writes down what it hears. For single words it must pick the right one out of all words in the games |
| `letters.py` | The sounds of the letters, cut out of the words in `voices/letters`, which the storyteller really said |
| `voices/voices.json` | The speakers, who says which line, which lines sound happy, and how to write words the model says wrong |

### What it needs

A Windows computer with an NVIDIA card with 6 GB, Python with numpy and scipy, and ffmpeg. The downloads are about 7 GB and are not part of this repository. Put them into `.dev/tts`:

| Folder | What | From |
|---|---|---|
| `ming-model` | the voice model, 0.5B version | huggingface.co/inclusionAI/Ming-3.0-tts-0.5B |
| `ming-code/<any name>` | its program | github.com/inclusionAI/Ming-3.0-tts |
| `whisper` | the speech recogniser | huggingface.co/openai/whisper-small.en |
| `python/tools` | Python 3.11 with torch and torchaudio 2.6, transformers 4.46.3, accelerate, diffusers, onnxruntime, soundfile, scipy, inflect, loguru, einx, x_transformers | nuget.org, pytorch.org, pypi.org |

For another narrator, put a clean recording of 8 to 15 seconds into `tools/voice/voices`, spoken as calmly as the games should sound and ending right after the last word. Name it in `voices.json` together with the exact words in it, take out the line `print`, and build again. Only use a voice you are allowed to use.

## Icons

`(await import('/tools/icons.js')).make()` draws the app icons from the game's own art into `.dev/`. Copy them to `assets/icons/`.
