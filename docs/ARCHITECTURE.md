# Modules

Plain JavaScript modules, no build step. `game/` is the web build. three.js r187 is vendored in `game/vendor/three`.

## Rules (run in Node, no DOM, no Math.random)
- `village.js` the map in metres (x east, z south): buildings, doorsteps, roofs, trees, `depth(x, z)`, and `F`, the share of the snow that lay after each day.
- `story.js` all words, plus where and in which day each thing lies. The playtest checks every clue; the truth behind them is in `docs/STORY.md`.
- `snow.js` `Snow`: one height for every 25 cm (480 x 320). `guard` is the lowest the player may dig before the thing there is found, `heap` where the others stop. `dirty` is the box that changed. `PER` turns volume into barrows (50,000 in all).
- `logic.js` `Game`: `stroke(x, z, dt)`, `lift()`, `ring()`, `drive()`, `plant()`, `tick(dt)`, `absent(sec)`, `finish()`, `asks`, `rest()`, `toJSON`, `fromJSON` (repairs missing or odd fields). Events wait in a queue: `drain()`.
- `bot.js` the player for the tests. It only knows what the page shows.

## Page
- `scene.js` camera, light, people, picking, small pictures for cards. `snowmat.js` the snow: a flat grid whose height comes from a float texture; changed rows are written with `texSubImage2D` directly, because three's own partial update assumes four channels. `kit.js` wooden parts glued into one mesh, `houses.js`, `objects.js`, `ground.js` what is built with it.
- `ui.js` all HTML. `main.js` wiring, pointer, frames, ending. `audio.js` synthesized sound; the music box knows one more note for every lit home. `save.js` localStorage and IndexedDB, save codes.
- What follows the pointer must not jump with single cells of snow. The circle is flat (`scene.flat`), a roof is solid as a whole until its snow has slid off (`scene.solid`), and the pole shows an average that glides (`ui.mark`).
- Digging makes one looping sound whose loudness follows the hand (`audio.dig`, `audio.hush`). No repeated effects for a held button: z found the first version annoying.
- The interface is laid out for 1280x720 and scaled. itch.io covers the top right corner and the bottom right 45 px: nothing to click there.

## Frames
Drawn only when something changed: every screen frame while the player digs or moves the view (every second one above 110 Hz), about 30 a second while only the others dig, none at rest (the smoke test checks it). Shares of the screen's own frames, never by the clock. Pixels are capped at 2560x1440.

## Hooks for tests
`window.__pw`: `app`, `game`, `use(game)`, `step(dt)`, `advance(sec)`, `paint()`, `scene`, `ui`, `acts`, `saver`, `audio`. `?new` ignores the save, `?manual` stops the clock, `?px=0.3` draws small, `?shadows=0`. Buttons carry `data-act`.
