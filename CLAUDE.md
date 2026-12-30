# Game repo rules

This repo is one small game made from the studio web template (`MiBingy/web-game-template`). Read `GAME.md` first: it is the design and the scope.

## Scope
- One core verb: hold and sweep to dig. 50,000 barrows, 19 doors, 55 things, 11 tracks, one ending. `GAME.md` is the scope.
- It is about what you find, not about money: nothing is bought or sold (many other snow games do that).
- Cut features before cutting polish. If it is not in `GAME.md`, it is out of scope.
- `docs/ARCHITECTURE.md` is the contract between modules. Change it together with the code.

## Words (z cares about them)
- Every text has to fit `docs/STORY.md`. Every clue must be true for place and day: when a thing or a question changes, update its line in `tests/playtest.mjs`.
- Things mention each other, people have names, much stays unsaid. No joke in every line, no neat endings, no dashes as punctuation. Never tell players that a person wrote or drew it.
- The dog is a find: keep him out of the cover, the screenshots and the store text's pictures.

## Fairness
- Nothing is refused, no order gets stuck, no luck, no timers, no fast clicking. The others never dig out what is the player's to find. Flint is always right.

## Stack and layout
- Plain JavaScript ES modules, HTML and CSS. No bundler, no framework, no build step: `game/` is the web build. three.js is vendored.
- Keep the rules pure and runnable in Node (everything listed under Rules in `docs/ARCHITECTURE.md`).
- `window.__pw` exposes the game for the browser smoke test. Keep it working. Never break old saves: `Game.fromJSON` repairs missing fields. Moving a building or changing `depth` or `F` changes what a saved height means.

## Look (this game: a painted wooden toy village on a board, 3D from above, NOT pixel art)
- Everything is built in code from simple turned and sawn parts (`kit.js`). Snow cuts show nine layers. Lit windows and lamps throw warm light on the snow.
- Interface: spruce green signs with gold edges, cream paper cards. Caprasimo for headings and numbers, Bitter for text, Kalam for handwriting (subsets: after adding other characters run `tools/fonts.py`).
- Keep the top right corner and the bottom right 45 px free: itch.io puts its own buttons there. Nothing may cover the middle.
- Runs light: see "Frames" in `docs/ARCHITECTURE.md`; `node tools/cpu_check.mjs` measures the page's own work.
- Every asset not made in this repo gets a line in `CREDITS.md` with its source and license.

## Balance
- After changing a number or the map run `node tools/balance.mjs [speed] [read] [asks]`. The playtest pins the pace.

## itch.io is switched OFF
- There is no itch.io page yet (project limit), so the folder is called `itch-paused/` and builds skip the upload. Read `itch/` below as `itch-paused/`. Turn it on with `tools/itch_page.sh on` only when z says so and the page exists.
- Until then z plays the private link (a copy of `game/`): republish it after each change.

## Done means
- `tools/verify.sh` passes: syntax check, the playtest (rules, clues and bot runs), the sound check, the web build (under 10 MB) and the browser smoke test, where the bot plays a whole run by clicking the real interface with no script errors.
- Look at the screenshots in `build/screens/` before calling a visual change done.
- The playtest bot (`game/js/bot.js`) still plays the real mechanic. When the mechanic changes, update the bot and keep (or add) checks. Never delete a check to get green.
- `itch/cover.png` (630x500) is up to date: run `node tools/cover.mjs` after art changes. The studio PC uploads it to itch.io by itself within 15 minutes of the change reaching `main`, so never ask the person to upload it.
- `itch/embed.json` holds the itch.io embed size (default 1280x720). Keep it matching the game's layout; the studio PC applies it to the itch.io page automatically.
- `itch/page.json` is the itch.io store page: `tagline`, `genre` (action, adventure, puzzle, platformer, shooter, simulation, strategy, survival, rpg, other, ...), up to 10 `tags` (itch.io tag slugs people search, such as `roguelite` or `pixel-art`; not the genre or platform) and `description` (blank lines split paragraphs, `## ` starts a heading, `- ` lines make a list). Write it from `GAME.md` and keep it up to date. The studio PC applies it automatically.
- `itch/devlog/YYYY-MM-DD-short-name.md` tells players about an update. Add one in the same change whenever the game is public on itch.io and a player would notice what is new or fixed. Leave it out for internal, docs or store page work and before the game is public. The studio PC publishes it as an itch.io devlog by itself once that build is live, so never post by hand. The file starts with a `---` line, `title: ...`, `type: general` (`major` only for real new content, never for fixes) and another `---` line, then the text (same markup as the `page.json` description, plus `**bold**`). Keep it short and in plain words for players: what changed and what they had complained about. Only claim what this update contains and you have checked, and name known problems that are still open. One file per update; a posted file is never posted again.
- Work on a `claude/*` branch and push it. A green build of the branch ships it: `automerge.yml` merges its PR, or opens one itself (or merges the branch straight into main) when none is open, and `main` auto-ships to itch.io. Open a PR when your session can; it is fine if it cannot. Never ask the person to click or merge. To keep a branch from shipping, open it as a draft PR or label its PR `hold`.

## Git
- Small commits with plain messages. PR description: what changed, how it was verified (paste the playtest output).
